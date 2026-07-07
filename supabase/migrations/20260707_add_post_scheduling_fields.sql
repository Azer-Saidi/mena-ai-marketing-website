alter table public.posts
  add column if not exists scheduled_for timestamptz;

alter table public.posts
  add column if not exists publish_method text not null default 'manual';

alter table public.posts
  add column if not exists platform_post_id text;

update public.posts
set status = 'draft'
where status = 'saved';

do $$
begin
  alter table public.posts
    drop constraint if exists posts_status_check;
exception
  when undefined_object then
    null;
end $$;

alter table public.posts
  add constraint posts_status_check
  check (status in ('draft', 'scheduled', 'published', 'failed'));

alter table public.posts enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'posts'
      and policyname = 'posts_select_own'
  ) then
    create policy "posts_select_own"
      on public.posts for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'posts'
      and policyname = 'posts_update_own'
  ) then
    create policy "posts_update_own"
      on public.posts for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;
