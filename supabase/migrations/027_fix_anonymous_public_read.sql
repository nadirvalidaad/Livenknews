-- Applied 2026-12-27. Public pages got 401/42501: anon cannot execute private.* helpers used by the read policies.
alter policy "Public can read active categories" on public.categories to authenticated;
create policy "Visitors read active categories" on public.categories for select to anon using (is_active = true);

alter policy "Public can read active locations" on public.locations to authenticated;
create policy "Visitors read active locations" on public.locations for select to anon using (is_active = true);

alter policy "Public published or authorized newsroom article read" on public.articles to authenticated;
create policy "Visitors read published articles" on public.articles for select to anon using (status = 'published' and deleted_at is null);
