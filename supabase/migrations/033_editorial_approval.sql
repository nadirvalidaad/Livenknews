-- Reporters submit for review; only editors publish. Additive, no data changes.
alter table public.articles add column if not exists review_note text;
alter table public.articles drop constraint if exists articles_status_check;
alter table public.articles add constraint articles_status_check
  check (status in ('draft','submitted','published','unpublished','archived'));

-- The older reporter guard must accept the new status.
do $do$
begin
  execute replace(pg_get_functiondef('private.guard_article_update()'::regprocedure),
    $a$('draft','published','unpublished')$a$, $b$('draft','submitted','published','unpublished')$b$);
end $do$;

create or replace function private.guard_article_approval()
returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if private.can_manage_article(old.id) or private.is_super_admin() or private.has_newsroom_role('chief_editor') then
    if new.status in ('published','submitted') then new.review_note := null; end if;
    return new;
  end if;
  if old.status = 'published' then
    raise exception 'Published stories can only be changed by an editor' using errcode = '42501';
  end if;
  if new.status not in ('draft','submitted') then
    raise exception 'An editor must approve this story before it is published' using errcode = '42501';
  end if;
  new.review_note := case when new.status = 'submitted' then null else old.review_note end;
  return new;
end $f$;

drop trigger if exists articles_guard_approval on public.articles;
create trigger articles_guard_approval before update on public.articles
  for each row execute function private.guard_article_approval();

-- Photos of a published story are part of the story.
create or replace function private.guard_media_approval()
returns trigger language plpgsql security definer set search_path to '' as $f$
declare
  v_article uuid := case when tg_op = 'DELETE' then old.article_id else new.article_id end;
  a record;
begin
  if (select auth.uid()) is null or private.is_super_admin() or private.has_newsroom_role('chief_editor')
     or private.can_manage_article(v_article) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  select author_id, status into a from public.articles where id = v_article;
  if found and (a.author_id <> (select auth.uid()) or a.status = 'published') then
    raise exception 'Only an editor can change this photo' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $f$;

drop trigger if exists article_media_guard_approval on public.article_media;
create trigger article_media_guard_approval before insert or update or delete on public.article_media
  for each row execute function private.guard_media_approval();
