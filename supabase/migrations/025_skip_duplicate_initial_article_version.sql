-- Applied 2026-12-27. Insert already stores revision 1, so the first update must not store it again.
do $do$
declare d text; n text;
begin
  select pg_get_functiondef('private.guard_article_update()'::regprocedure) into d;
  n := regexp_replace(d, '\)\s*;(\s*new\.revision := old\.revision \+ 1;)', ') on conflict (article_id, revision) do nothing;\1');
  if n = d then raise exception 'guard_article_update did not match expected body'; end if;
  execute n;
end
$do$;
