-- Headline cache for the Super Admin radar. Titles and links only; kept for 7 days.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.radar_items (
  link text primary key,
  section text not null,
  source text not null,
  title text not null,
  published_at timestamptz,
  seen_at timestamptz not null default now()
);
create index if not exists radar_items_seen_idx on public.radar_items (seen_at desc);
alter table public.radar_items enable row level security;
create policy "Super Admin reads radar items" on public.radar_items for select to authenticated using (private.is_super_admin());
revoke all on public.radar_items from anon, authenticated;
grant select on public.radar_items to authenticated;
grant select, insert, delete on public.radar_items to service_role;

-- One row; stops the public endpoint from collecting more than once in 20 minutes.
create table if not exists public.radar_state (id boolean primary key default true check (id), last_run timestamptz not null);
alter table public.radar_state enable row level security;
revoke all on public.radar_state from anon, authenticated;
grant select, update on public.radar_state to service_role;
insert into public.radar_state (last_run) values ('2000-01-01') on conflict do nothing;

select cron.schedule('radar-collect', '*/30 * * * *',
  $$select net.http_post(url := 'https://cnxmruouchztsbtopxld.supabase.co/functions/v1/radar-collect', timeout_milliseconds := 20000)$$);
