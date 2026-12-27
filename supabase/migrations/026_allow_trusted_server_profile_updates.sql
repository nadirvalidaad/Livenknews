-- Applied 2026-12-27. Creating the primary admin failed: the auth bootstrap trigger's profile
-- update was rejected by guard_profile_update because there is no auth.uid() during signup.
create or replace function private.guard_profile_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if (select auth.uid()) is distinct from old.id then
    if not private.is_super_admin() then
      raise exception 'Only profile owner or Super Admin can update profile' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.id <> old.id
     or new.designation is distinct from old.designation
     or new.is_active is distinct from old.is_active
     or new.created_at is distinct from old.created_at then
    raise exception 'Profile role/status fields are admin-controlled' using errcode = '42501';
  end if;
  return new;
end;
$$;
