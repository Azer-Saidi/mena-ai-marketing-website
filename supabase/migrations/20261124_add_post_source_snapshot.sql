-- Keep exact source record references with generated post drafts.
-- Freshness is recorded as not_evaluated until the product freshness policy is approved.
alter table public.posts
  add column if not exists source_snapshot jsonb not null default '[]'::jsonb;

alter table public.posts
  drop constraint if exists posts_source_snapshot_is_array;

alter table public.posts
  add constraint posts_source_snapshot_is_array
  check (jsonb_typeof(source_snapshot) = 'array') not valid;

alter table public.posts
  validate constraint posts_source_snapshot_is_array;
