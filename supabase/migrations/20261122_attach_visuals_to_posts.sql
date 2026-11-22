-- Keep Visual AI Studio images attached to their generated post drafts.
alter table public.posts
  add column if not exists image_data text,
  add column if not exists image_alt text;

alter table public.posts drop constraint if exists posts_image_data_size_check;

alter table public.posts
  add constraint posts_image_data_size_check
  check (image_data is null or length(image_data) <= 8000000) not valid;

alter table public.posts
  validate constraint posts_image_data_size_check;
