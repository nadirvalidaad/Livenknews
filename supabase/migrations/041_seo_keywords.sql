-- Target keywords chosen by the Super Admin. No volume or ranking numbers are stored.
create table public.seo_keywords (
  id bigint generated always as identity primary key,
  keyword text not null check (char_length(trim(keyword)) between 2 and 80),
  language_code text not null check (language_code in ('hi','en')),
  created_at timestamptz not null default now()
);
create unique index seo_keywords_unique on public.seo_keywords (language_code, lower(trim(keyword)));
alter table public.seo_keywords enable row level security;
create policy "Super Admin manages" on public.seo_keywords for all to authenticated using (private.is_super_admin()) with check (private.is_super_admin());
revoke all on public.seo_keywords from anon, authenticated;
grant select, insert, delete on public.seo_keywords to authenticated;
