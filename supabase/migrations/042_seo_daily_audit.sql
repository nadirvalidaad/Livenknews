-- Daily SEO audit without any outside call. run_by is null for the automatic run.
alter table public.seo_audit_runs alter column run_by drop not null;

create or replace function private.seo_audit(p_by uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare run bigint;
begin
  insert into public.seo_audit_runs (run_by, articles)
    select p_by, count(*) from public.articles where status = 'published' and deleted_at is null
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
revoke all on function private.seo_audit(uuid) from public, anon, authenticated;

create or replace function public.seo_run_audit() returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(private.is_super_admin(), false) then raise exception 'Super Admin only' using errcode = '42501'; end if;
  return private.seo_audit(auth.uid());
end $$;

-- 00:30 UTC = 06:00 IST
select cron.schedule('seo-audit', '30 0 * * *', 'select private.seo_audit(null)');
