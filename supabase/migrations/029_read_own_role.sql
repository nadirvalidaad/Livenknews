-- Lets the newsroom learn the signed-in user's own role, so Chief Editor controls can be shown.
create policy "Users read their own role" on public.roles for select to authenticated
  using (exists (select 1 from public.user_roles ur where ur.role_id = roles.id and ur.user_id = (select auth.uid())));
