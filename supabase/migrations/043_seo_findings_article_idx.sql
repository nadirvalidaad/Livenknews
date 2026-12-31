-- Covering index for the foreign key, from the performance advisor.
create index seo_findings_article_idx on public.seo_findings (article_id);
