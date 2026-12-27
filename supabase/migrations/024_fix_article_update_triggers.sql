-- Applied 2026-12-27 with owner approval. Publish flow still needs a test with a real account.
-- Problem: articles_guard_update and articles_guard_write both write article_versions
-- with the same (article_id, revision) on UPDATE, so every update violates the unique
-- constraint. Publishing is an update, so nothing can be published.
-- Fix: guard_write handles INSERT only; its two extra UPDATE rules move to guard_update.
begin;

create or replace function private.guard_article_scope()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not (private.is_super_admin() or private.has_newsroom_role('chief_editor'))
     and (new.category_id <> old.category_id
       or new.location_id <> old.location_id
       or new.reporter_edit_lock is distinct from old.reporter_edit_lock
       or new.reporter_edit_locked_by is distinct from old.reporter_edit_locked_by
       or new.reporter_edit_locked_at is distinct from old.reporter_edit_locked_at) then
    raise exception 'Editorial classification requires editor permission' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger articles_guard_write on public.articles;
create trigger articles_guard_write before insert on public.articles
  for each row execute function private.guard_article_write();
create trigger articles_guard_scope before update on public.articles
  for each row execute function private.guard_article_scope();

commit;
