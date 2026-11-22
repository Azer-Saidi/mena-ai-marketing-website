alter table public.posts
  add column if not exists campaign_id uuid references public.campaigns(id) on delete set null;

create index if not exists posts_user_campaign_created_idx
  on public.posts(user_id, campaign_id, created_at desc)
  where campaign_id is not null;
