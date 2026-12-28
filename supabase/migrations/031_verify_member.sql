-- Public ID check for the QR on staff cards. Returns name and role only, and only for an active
-- profile that holds a newsroom role. SECURITY DEFINER is intentional: visitors cannot read user_roles.
create function public.verify_member(p_id uuid)
returns table (name text, role_code text)
language sql stable security definer set search_path = ''
as $$
  select coalesce(nullif(p.display_name, ''), p.full_name)::text, r.code::text
  from public.profiles p
  join public.user_roles ur on ur.user_id = p.id
  join public.roles r on r.id = ur.role_id
  where p.id = p_id and p.is_active
$$;
revoke all on function public.verify_member(uuid) from public;
grant execute on function public.verify_member(uuid) to anon, authenticated;
