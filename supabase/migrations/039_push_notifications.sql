-- Web push (OneSignal). Preferences live here; OneSignal only delivers.
create table public.push_settings (
  id boolean primary key default true check (id),
  app_id uuid,
  auto_send boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.push_settings default values;

-- Readers are anonymous: only the server (service role) reads or writes this table.
create table public.push_subscribers (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  ip_hash text,
  subscription_id uuid unique,
  source text not null default 'website' check (source in ('website','installed-pwa')),
  platform text, browser text,
  active boolean not null default false,
  all_news boolean not null default true,
  breaking boolean not null default true,
  categories uuid[] not null default '{}',
  locations uuid[] not null default '{}',
  quiet_from smallint check (quiet_from between 0 and 23),
  quiet_to smallint check (quiet_to between 0 and 23),
  consent_at timestamptz, revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_subscribers_ip_idx on public.push_subscribers (ip_hash, created_at);

-- Outbox and delivery log in one table.
create table public.push_campaigns (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article','custom','test')),
  article_id uuid references public.articles(id) on delete cascade,
  title text check (char_length(title) <= 120),
  message text check (char_length(message) <= 240),
  url text, image_url text,
  audience text not null default 'article' check (audience in ('article','all','breaking','category','location','test')),
  target_id uuid,
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','cancelled','skipped')),
  scheduled_at timestamptz not null default now(),
  claimed_at timestamptz, sent_at timestamptz,
  attempts int not null default 0,
  recipients int, delivered int, failed int, clicked int, stats_at timestamptz,
  provider_ids text[] not null default '{}',
  error text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create unique index push_campaigns_one_per_article on public.push_campaigns (article_id) where kind = 'article';
create index push_campaigns_queue_idx on public.push_campaigns (status, scheduled_at);

alter table public.push_settings enable row level security;
alter table public.push_subscribers enable row level security;
alter table public.push_campaigns enable row level security;
revoke all on public.push_settings, public.push_subscribers, public.push_campaigns from anon, authenticated;
grant select on public.push_settings, public.push_campaigns to authenticated;
grant update (app_id, auto_send, updated_at) on public.push_settings to authenticated;
grant select, insert, update, delete on public.push_settings, public.push_subscribers, public.push_campaigns to service_role;
create policy "Editors read push settings" on public.push_settings for select to authenticated using (private.has_newsroom_role('chief_editor') or private.is_super_admin());
create policy "Super Admin changes push settings" on public.push_settings for update to authenticated using (private.is_super_admin()) with check (private.is_super_admin());
create policy "Editors read campaigns" on public.push_campaigns for select to authenticated using (private.has_newsroom_role('chief_editor') or private.is_super_admin());

-- Who gets a message. Parent category / state count as a match.
create or replace function private.push_recipients(p_audience text, p_article uuid, p_target uuid)
returns setof public.push_subscribers language sql stable security definer set search_path = '' as $$
  with a as (
    select x.is_breaking, array_remove(array[x.category_id, c.parent_id], null) cats, array_remove(array[x.location_id, l.parent_id], null) locs
    from public.articles x
    left join public.categories c on c.id = x.category_id
    left join public.locations l on l.id = x.location_id
    where x.id = p_article
  ), now_h as (select extract(hour from now() at time zone 'Asia/Kolkata')::int h)
  select s.* from public.push_subscribers s cross join now_h
  where s.active and s.subscription_id is not null
    and (s.quiet_from is null or s.quiet_to is null or s.quiet_from = s.quiet_to
      or not case when s.quiet_from < s.quiet_to then h >= s.quiet_from and h < s.quiet_to else h >= s.quiet_from or h < s.quiet_to end)
    and case p_audience
      when 'article' then exists (select 1 from a where s.all_news or (a.is_breaking and s.breaking) or s.categories && a.cats or s.locations && a.locs)
      when 'all' then true
      when 'breaking' then s.all_news or s.breaking
      when 'category' then s.all_news or p_target = any (s.categories)
      when 'location' then s.all_news or p_target = any (s.locations)
      else false end
$$;

create or replace function public.push_recipient_ids(p_audience text, p_article uuid, p_target uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select subscription_id from private.push_recipients(p_audience, p_article, p_target)
$$;
revoke all on function public.push_recipient_ids(text, uuid, uuid), private.push_recipients(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.push_recipient_ids(text, uuid, uuid) to service_role;

create or replace function private.require_push_editor() returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(private.is_super_admin() or private.has_newsroom_role('chief_editor'), false) then
    raise exception 'Editor access required' using errcode = '42501';
  end if;
end $$;
revoke all on function private.require_push_editor() from public, anon;

create or replace function public.push_audience(p_audience text, p_target uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_push_editor();
  return (select count(*) from private.push_recipients(p_audience, null, p_target));
end $$;

create or replace function public.push_create(p_title text, p_message text, p_audience text, p_target uuid, p_url text, p_image text, p_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform private.require_push_editor();
  if coalesce(trim(p_title), '') = '' or coalesce(trim(p_message), '') = '' then raise exception 'Title और message दोनों लिखें'; end if;
  if p_audience not in ('all','breaking','category','location','test') then raise exception 'Audience गलत है'; end if;
  if p_audience in ('category','location','test') and p_target is null then raise exception 'Target चुनें'; end if;
  if (select count(*) from public.push_campaigns where kind <> 'article' and created_by = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'एक घंटे की सीमा पूरी हो गई';
  end if;
  insert into public.push_campaigns (kind, title, message, audience, target_id, url, image_url, scheduled_at, created_by)
  values (case when p_audience = 'test' then 'test' else 'custom' end, trim(p_title), trim(p_message), p_audience, p_target,
          nullif(trim(p_url), ''), nullif(trim(p_image), ''), coalesce(p_at, now()), auth.uid())
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.push_cancel(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_push_editor();
  update public.push_campaigns set status = 'cancelled' where id = p_id and status = 'queued';
end $$;

-- Counts only; no subscriber details leave the database.
create or replace function public.push_stats() returns json language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_push_editor();
  return (select json_build_object(
    'total', count(*),
    'active', count(*) filter (where active),
    'website', count(*) filter (where active and source = 'website'),
    'pwa', count(*) filter (where active and source = 'installed-pwa'),
    'all_news', count(*) filter (where active and all_news),
    'breaking', count(*) filter (where active and breaking),
    'categories', (select json_agg(t) from (select c.name_hi name, count(*) n from public.push_subscribers s join public.categories c on c.id = any (s.categories) where s.active group by 1 order by 2 desc) t),
    'locations', (select json_agg(t) from (select l.name_en name, count(*) n from public.push_subscribers s join public.locations l on l.id = any (s.locations) where s.active group by 1 order by 2 desc limit 20) t)
  ) from public.push_subscribers);
end $$;
revoke all on function public.push_audience(text, uuid), public.push_create(text, text, text, uuid, text, text, timestamptz), public.push_cancel(uuid), public.push_stats() from public, anon;
grant execute on function public.push_audience(text, uuid), public.push_create(text, text, text, uuid, text, text, timestamptz), public.push_cancel(uuid), public.push_stats() to authenticated;

-- First publication only queues a row; nothing external is called and publishing never fails.
create or replace function private.queue_article_push() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and new.deleted_at is null
     and (tg_op = 'INSERT' or (old.status <> 'published' and old.published_at is null))
     and exists (select 1 from public.push_settings where app_id is not null and auto_send) then
    insert into public.push_campaigns (kind, article_id, created_by) values ('article', new.id, auth.uid())
    on conflict do nothing;
  end if;
  return new;
exception when others then
  raise warning 'push queue failed: %', sqlerrm;
  return new;
end $$;
create trigger articles_queue_push after insert or update of status on public.articles for each row execute function private.queue_article_push();

select cron.schedule('push-send', '* * * * *',
  $$select net.http_post(url := 'https://cnxmruouchztsbtopxld.supabase.co/functions/v1/push-send', timeout_milliseconds := 50000)
    where exists (select 1 from public.push_campaigns where (status in ('queued','sending') and scheduled_at <= now()) or (status = 'sent' and sent_at > now() - interval '1 day' and coalesce(stats_at, sent_at) < now() - interval '30 minutes'))$$);
