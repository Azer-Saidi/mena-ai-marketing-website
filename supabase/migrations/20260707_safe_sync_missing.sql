-- Safe incremental sync: run this if schema.sql failed partway through.
-- Skips objects that already exist (tables, columns, policies, trigger).

-- ─── Tables ───
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  business_name text,
  locale text not null default 'en',
  plan text not null default 'free' check (plan in ('free', 'pro', 'agency')),
  onboarding_dismissed boolean not null default false,
  extension_connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('instagram', 'facebook', 'whatsapp_status')),
  topic text not null,
  audience text,
  tone text not null,
  language text not null check (language in ('ar', 'en', 'fr')),
  length text not null check (length in ('short', 'medium', 'long')),
  generated_text text not null,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'failed')),
  scheduled_for timestamptz,
  publish_method text not null default 'manual',
  platform_post_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  customer_message text not null,
  ai_reply text,
  channel text not null default 'manual',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text,
  industry text,
  country text,
  city text,
  target_customers text,
  brand_tone text,
  primary_language text not null default 'ar' check (primary_language in ('ar', 'en', 'fr')),
  arabic_dialect text,
  whatsapp_number text,
  instagram_handle text,
  facebook_page text,
  business_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('generate_post', 'generate_reply')),
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

-- ─── Profile columns (older installs) ───
alter table public.profiles
  add column if not exists onboarding_dismissed boolean not null default false;

alter table public.profiles
  add column if not exists extension_connected_at timestamptz;

-- ─── Post scheduling columns (older installs) ───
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
  alter table public.posts drop constraint if exists posts_status_check;
exception
  when undefined_object then null;
end $$;

alter table public.posts
  drop constraint if exists posts_status_check;

alter table public.posts
  add constraint posts_status_check
  check (status in ('draft', 'scheduled', 'published', 'failed'));

-- ─── RLS ───
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.conversations enable row level security;
alter table public.business_profiles enable row level security;
alter table public.usage_logs enable row level security;

-- ─── Policies (only if missing) ───
do $$
declare
  p record;
begin
  for p in
    select * from (values
      ('profiles', 'profiles_select_own', 'create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id)'),
      ('profiles', 'profiles_update_own', 'create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id)'),
      ('posts', 'posts_select_own', 'create policy "posts_select_own" on public.posts for select using (auth.uid() = user_id)'),
      ('posts', 'posts_insert_own', 'create policy "posts_insert_own" on public.posts for insert with check (auth.uid() = user_id)'),
      ('posts', 'posts_update_own', 'create policy "posts_update_own" on public.posts for update using (auth.uid() = user_id) with check (auth.uid() = user_id)'),
      ('posts', 'posts_delete_own', 'create policy "posts_delete_own" on public.posts for delete using (auth.uid() = user_id)'),
      ('conversations', 'conversations_select_own', 'create policy "conversations_select_own" on public.conversations for select using (auth.uid() = user_id)'),
      ('conversations', 'conversations_insert_own', 'create policy "conversations_insert_own" on public.conversations for insert with check (auth.uid() = user_id)'),
      ('conversations', 'conversations_update_own', 'create policy "conversations_update_own" on public.conversations for update using (auth.uid() = user_id) with check (auth.uid() = user_id)'),
      ('conversations', 'conversations_delete_own', 'create policy "conversations_delete_own" on public.conversations for delete using (auth.uid() = user_id)'),
      ('business_profiles', 'business_profiles_select_own', 'create policy "business_profiles_select_own" on public.business_profiles for select using (auth.uid() = user_id)'),
      ('business_profiles', 'business_profiles_insert_own', 'create policy "business_profiles_insert_own" on public.business_profiles for insert with check (auth.uid() = user_id)'),
      ('business_profiles', 'business_profiles_update_own', 'create policy "business_profiles_update_own" on public.business_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id)'),
      ('business_profiles', 'business_profiles_delete_own', 'create policy "business_profiles_delete_own" on public.business_profiles for delete using (auth.uid() = user_id)'),
      ('usage_logs', 'usage_logs_select_own', 'create policy "usage_logs_select_own" on public.usage_logs for select using (auth.uid() = user_id)'),
      ('usage_logs', 'usage_logs_insert_own', 'create policy "usage_logs_insert_own" on public.usage_logs for insert with check (auth.uid() = user_id)')
    ) as t(tablename, policyname, ddl)
  loop
    if not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = p.tablename
        and policyname = p.policyname
    ) then
      execute p.ddl;
    end if;
  end loop;
end $$;

-- ─── Auto-create profile on signup ───
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, business_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'business_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill profile rows for users created before the trigger existed
insert into public.profiles (id, full_name, business_name)
select
  u.id,
  u.raw_user_meta_data ->> 'full_name',
  u.raw_user_meta_data ->> 'business_name'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
