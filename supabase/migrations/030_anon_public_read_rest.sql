-- Same fix as 027 for the remaining public tables: visitors must not evaluate private.* functions.
alter policy "Article tags visible with readable article" on public.article_tags to authenticated;
alter policy "Public read active or admin manages advertisements" on public.advertisements to authenticated;
alter policy "Public read active or admin manages ad placements" on public.ad_placements to authenticated;
alter policy "Public read or admin manages site settings" on public.site_settings to authenticated;

create policy "Visitors read tags of published articles" on public.article_tags for select to anon using (
  exists (select 1 from public.articles a where a.id = article_id and a.status = 'published' and a.deleted_at is null));
create policy "Visitors read active advertisements" on public.advertisements for select to anon using (
  status = 'active' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy "Visitors read active ad placements" on public.ad_placements for select to anon using (
  is_enabled and exists (select 1 from public.advertisements a where a.id = advertisement_id and a.status = 'active'
    and (a.starts_at is null or a.starts_at <= now()) and (a.ends_at is null or a.ends_at > now())));
create policy "Visitors read public site settings" on public.site_settings for select to anon using (is_public);
