-- push-send reads the featured photo with the article; without this grant the whole read failed (403).
grant select on public.article_media to service_role;
