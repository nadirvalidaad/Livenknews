-- Applied 2026-12-30. Public team list; staff titles; admin role codes hidden.
drop function public.verify_member(uuid);
create function public.verify_member(p_id uuid)
returns table (name text, role_code text, designation text)
language sql stable security definer set search_path = ''
as $$
  select coalesce(nullif(p.display_name, ''), p.full_name)::text,
         case when r.code in ('super_admin','admin') then null else r.code::text end,
         nullif(p.designation, '')::text
  from public.profiles p
  join public.user_roles ur on ur.user_id = p.id
  join public.roles r on r.id = ur.role_id
  where p.id = p_id and p.is_active
$$;
revoke all on function public.verify_member(uuid) from public;
grant execute on function public.verify_member(uuid) to anon, authenticated;

create function public.team_members()
returns table (id uuid, name text, role_code text, designation text, avatar_path text)
language sql stable security definer set search_path = ''
as $$
  select p.id, coalesce(nullif(p.display_name, ''), p.full_name)::text,
         case when r.code in ('super_admin','admin') then null else r.code::text end,
         nullif(p.designation, '')::text, p.avatar_path::text
  from public.profiles p
  join public.user_roles ur on ur.user_id = p.id
  join public.roles r on r.id = ur.role_id
  where p.is_active and coalesce(nullif(p.display_name, ''), p.full_name) is not null
  order by array_position(array['super_admin','admin','chief_editor','section_editor','reporter'], r.code::text), p.created_at
$$;
revoke all on function public.team_members() from public;
grant execute on function public.team_members() to anon, authenticated;
