-- SEO Command Center: Super Admin reads; only the server writes.
create table public.seo_gsc_daily (
  dimension text not null check (dimension in ('date','query','page')),
  key text not null,
  clicks int not null,
  impressions int not null,
  ctr real not null,
  position real not null,
  fetched_at timestamptz not null default now(),
  primary key (dimension, key)
);
create table public.seo_state (id boolean primary key default true check (id), last_sync timestamptz, message text);
insert into public.seo_state default values;
create table public.seo_audit_runs (
  id bigint generated always as identity primary key,
  run_at timestamptz not null default now(),
  run_by uuid not null,
  articles int not null
);
create table public.seo_findings (
  run_id bigint not null references public.seo_audit_runs(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  code text not null,
  primary key (run_id, article_id, code)
);

do $$ declare t text; begin
  foreach t in array array['seo_gsc_daily','seo_state','seo_audit_runs','seo_findings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Super Admin reads" on public.%I for select to authenticated using (private.is_super_admin())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- Checks published stories only, from our own data. Keeps the last 10 runs.
create or replace function public.seo_run_audit() returns bigint
language plpgsql security definer set search_path = '' as $$
declare run bigint;
begin
  if not coalesce(private.is_super_admin(), false) then raise exception 'Super Admin only' using errcode = '42501'; end if;
  insert into public.seo_audit_runs (run_by, articles)
    select auth.uid(), count(*) from public.articles where status = 'published' and deleted_at is null
    returning id into run;
  insert into public.seo_findings (run_id, article_id, code)
  select run, a.id, c.code
  from public.articles a
  left join lateral (select m.alt_text from public.article_media m where m.article_id = a.id and m.is_featured limit 1) img on true
  left join lateral (select true as has from public.article_media m where m.article_id = a.id and m.is_featured limit 1) f on true
  cross join lateral (values
    ('no_seo_title', coalesce(trim(a.seo_title), '') = ''),
    ('long_title', char_length(coalesce(nullif(trim(a.seo_title), ''), a.headline)) > 70),
    ('no_description', coalesce(trim(a.seo_description), '') = ''),
    ('long_description', char_length(a.seo_description) > 170),
    ('no_keywords', coalesce(a.seo_keywords::text, '') in ('', '{}', '[]')),
    ('no_image', f.has is null),
    ('no_alt', f.has and coalesce(trim(img.alt_text), '') = ''),
    ('short_text', char_length(coalesce(a.content_text, '')) < 600),
    ('no_other_language', not exists (select 1 from public.articles o where o.story_id = a.story_id and o.id <> a.id and o.status = 'published' and o.deleted_at is null))
  ) c(code, bad)
  where a.status = 'published' and a.deleted_at is null and c.bad;
  delete from public.seo_audit_runs where id not in (select id from public.seo_audit_runs order by id desc limit 10);
  return run;
end $$;
revoke all on function public.seo_run_audit() from public, anon;
grant execute on function public.seo_run_audit() to authenticated;
