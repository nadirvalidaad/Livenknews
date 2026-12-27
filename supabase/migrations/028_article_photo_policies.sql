-- Applied 2026-12-27.
create policy "Visitors read media of published articles" on public.article_media for select to anon
using (bucket_id = 'article-media-public' and exists (
  select 1 from public.articles a where a.id = article_id and a.status = 'published' and a.deleted_at is null));

create policy "Newsroom uploads own article photos" on storage.objects for insert to authenticated
with check (bucket_id = 'article-media-public'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (private.is_super_admin() or private.has_newsroom_role('chief_editor') or private.has_newsroom_role('reporter')));
