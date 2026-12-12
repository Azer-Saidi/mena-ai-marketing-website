-- MVP schema for the AI-powered smart assistant.
-- Apply in Supabase SQL editor after creating the project.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  business_name text,
  locale text not null default 'en',
  plan text not null default 'free' check (plan in ('free', 'pro', 'agency')),
  onboarding_dismissed boolean not null default false,
  extension_connected_at timestamptz,
  products_sync_token text,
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
  source_snapshot jsonb not null default '[]'::jsonb,
  image_data text constraint posts_image_data_size_check check (image_data is null or length(image_data) <= 8000000),
  image_alt text,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'failed', 'approved', 'handed_off')),
  posted_at timestamptz,
  posted_by uuid references auth.users(id) on delete set null,
  scheduled_for timestamptz,
  publish_method text not null default 'manual',
  platform_post_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.posts
  add column if not exists source_snapshot jsonb not null default '[]'::jsonb;

alter table public.posts drop constraint if exists posts_source_snapshot_is_array;
alter table public.posts add constraint posts_source_snapshot_is_array
  check (jsonb_typeof(source_snapshot) = 'array');

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  unique (user_id, id),
  customer_name text not null,
  customer_message text not null,
  customer_handle text,
  source text not null default 'manual' check (source in ('live', 'test', 'manual')),
  ai_reply text,
  channel text not null default 'manual',
  channel_sent_via text check (channel_sent_via is null or channel_sent_via in ('whatsapp', 'instagram', 'facebook', 'messenger', 'email', 'manual')),
  tags text[] not null default '{}',
  reply_status text not null default 'generated' check (reply_status in ('generated', 'approved', 'sent', 'needs_review')),
  reply_tone text,
  reply_language text,
  reply_sources jsonb not null default '[]'::jsonb,
  reply_warnings jsonb not null default '{}'::jsonb,
  customer_message_hash text,
  privacy_mode boolean not null default false,
  generated_by uuid references auth.users(id) on delete set null,
  claims_confirmed boolean not null default false,
  claims_confirmed_at timestamptz,
  claims_confirmed_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  sent_at timestamptz,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.draft_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null,
  claim_index integer not null check (claim_index >= 0),
  claim_text text not null check (char_length(btrim(claim_text)) between 1 and 500),
  claim_type text not null check (claim_type in ('price', 'date', 'stock', 'delivery', 'discount', 'guarantee', 'other')),
  asserted_value text,
  value_check_status text not null default 'pending' check (value_check_status in ('verified', 'mismatch', 'manual_review', 'not_applicable', 'pending')),
  source_table text not null check (source_table in ('products', 'approved_offers', 'business_profiles', 'none')),
  source_id text not null,
  claim_status text not null check (claim_status in ('sourced', 'unsourced', 'stale', 'expired')),
  checker_version text not null,
  checked_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (conversation_id, claim_index),
  foreign key (user_id, conversation_id) references public.conversations(user_id, id) on delete cascade,
  check ((confirmed_at is null) = (confirmed_by is null))
);

alter table public.conversations
  add column if not exists customer_handle text,
  add column if not exists source text not null default 'manual',
  add column if not exists channel_sent_via text,
  add column if not exists claims_confirmed_at timestamptz,
  add column if not exists claims_confirmed_by uuid references auth.users(id) on delete set null;
alter table public.conversations drop constraint if exists conversations_source_check;
alter table public.conversations add constraint conversations_source_check
  check (source in ('live', 'test', 'manual'));
alter table public.conversations drop constraint if exists conversations_channel_sent_via_check;
alter table public.conversations add constraint conversations_channel_sent_via_check
  check (channel_sent_via is null or channel_sent_via in ('whatsapp', 'instagram', 'facebook', 'messenger', 'email', 'manual'));

create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text,
  industry text,
  country text,
  first_day_of_week smallint not null default 1 check (first_day_of_week in (0, 1)),
  customer_message_retention_days integer not null default 30 check (customer_message_retention_days between 1 and 365),
  city text,
  target_customers text,
  brand_tone text,
  primary_language text not null default 'ar' check (primary_language in ('ar', 'en', 'fr')),
  arabic_dialect text,
  whatsapp_number text,
  instagram_handle text,
  facebook_page text,
  tiktok_handle text,
  logo_url text,
  currency text,
  price_range text check (price_range is null or price_range in ('budget', 'mid_range', 'premium')),
  posting_frequency text check (
    posting_frequency is null
    or posting_frequency in ('daily', 'few_times_week', 'weekly')
  ),
  operating_hours text,
  avoid_mentioning text,
  sheet_url text,
  last_synced_at timestamptz,
  business_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.approved_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  discount text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

alter table public.approved_offers
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.reply_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  event_type text not null check (event_type in ('approved', 'edited', 'sent', 'deleted', 'claims_confirmed', 'bulk_deleted_test_data')),
  actor_id uuid not null references auth.users(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.reply_audit_events drop constraint if exists reply_audit_events_event_type_check;
alter table public.reply_audit_events add constraint reply_audit_events_event_type_check
  check (event_type in ('approved', 'edited', 'sent', 'deleted', 'claims_confirmed', 'bulk_deleted_test_data'));

create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('generate_post', 'generate_reply', 'generate_image')),
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workflow text not null check (workflow in ('generate_post', 'generate_reply', 'generate_image')),
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  provider text not null,
  model_version text,
  prompt_version text not null,
  schema_version text not null,
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  output_count integer not null default 0 check (output_count >= 0),
  validation_codes jsonb not null default '[]'::jsonb check (jsonb_typeof(validation_codes) = 'array'),
  error_code text,
  result_saved boolean not null default false,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.posts add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;
alter table public.conversations add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;
alter table public.usage_logs add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;

alter table public.ai_runs enable row level security;
drop policy if exists "ai_runs_select_own" on public.ai_runs;
create policy "ai_runs_select_own" on public.ai_runs for select using (auth.uid() = owner_id);
drop policy if exists "ai_runs_insert_own" on public.ai_runs;
create policy "ai_runs_insert_own" on public.ai_runs for insert with check (auth.uid() = owner_id);
drop policy if exists "ai_runs_update_own" on public.ai_runs;
create policy "ai_runs_update_own" on public.ai_runs for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create index if not exists ai_runs_owner_started_idx on public.ai_runs(owner_id, started_at desc);
create index if not exists ai_runs_completed_at_idx on public.ai_runs(completed_at)
  where status in ('completed', 'failed');
create index if not exists posts_ai_run_idx on public.posts(ai_run_id) where ai_run_id is not null;
create index if not exists conversations_ai_run_idx on public.conversations(ai_run_id) where ai_run_id is not null;
create index if not exists usage_logs_ai_run_idx on public.usage_logs(ai_run_id) where ai_run_id is not null;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create index if not exists conversations_retention_idx on public.conversations(created_at, user_id);

create or replace function public.cleanup_expired_customer_conversations()
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_deleted bigint := 0;
  v_batch_count integer;
begin
  loop
    with victims as (
      select conversations.id
      from public.conversations as conversations
      left join public.business_profiles as business_profiles
        on business_profiles.user_id = conversations.user_id
      where conversations.created_at < pg_catalog.now() - pg_catalog.make_interval(
        days => coalesce(business_profiles.customer_message_retention_days, 30)
      )
      order by conversations.created_at
      limit 1000
    )
    delete from public.conversations as conversations
    using victims
    where conversations.id = victims.id;

    get diagnostics v_batch_count = row_count;
    v_deleted := v_deleted + v_batch_count;
    exit when v_batch_count = 0;
  end loop;

  return v_deleted;
end;
$$;

revoke all on function public.cleanup_expired_customer_conversations() from public, anon, authenticated;
grant execute on function public.cleanup_expired_customer_conversations() to service_role;

do $$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'mena-ai-customer-message-retention-daily';

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;

  perform cron.schedule(
    'mena-ai-customer-message-retention-daily',
    '17 2 * * *',
    'select public.cleanup_expired_customer_conversations();'
  );
end;
$$;

-- Manual-only cleanup. Review the matching row count before invoking this function.
create or replace function public.delete_old_ai_runs(p_keep_days integer)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_deleted bigint := 0;
  v_batch_count integer;
begin
  if p_keep_days is null or p_keep_days < 30 or p_keep_days > 3650 then
    raise exception 'p_keep_days must be between 30 and 3650';
  end if;

  loop
    with victims as (
      select id
      from public.ai_runs
      where status in ('completed', 'failed')
        and completed_at < pg_catalog.now() - pg_catalog.make_interval(days => p_keep_days)
      order by completed_at
      limit 1000
    )
    delete from public.ai_runs as runs
    using victims
    where runs.id = victims.id;

    get diagnostics v_batch_count = row_count;
    v_deleted := v_deleted + v_batch_count;
    exit when v_batch_count = 0;
  end loop;

  return v_deleted;
end;
$$;

revoke all on function public.delete_old_ai_runs(integer) from public, anon, authenticated;
grant execute on function public.delete_old_ai_runs(integer) to service_role;

-- Keep existing installations able to record and enforce image-generation quotas.
alter table public.usage_logs drop constraint if exists usage_logs_feature_check;
alter table public.usage_logs add constraint usage_logs_feature_check
  check (feature in ('generate_post', 'generate_reply', 'generate_image'));

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  price numeric,
  currency text,
  stock_count integer,
  category text,
  sku text,
  is_active boolean not null default true,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  goal text not null check (char_length(goal) between 3 and 1000),
  audience text not null check (char_length(audience) between 2 and 500),
  product_id uuid references public.products(id) on delete set null,
  offer_id uuid references public.approved_offers(id) on delete set null,
  market text not null check (char_length(market) between 2 and 120),
  channels text[] not null check (cardinality(channels) > 0 and channels <@ array['instagram', 'facebook', 'whatsapp_status', 'whatsapp', 'email']::text[]),
  language text not null check (language in ('ar', 'en', 'fr')),
  tone text not null check (tone in ('friendly', 'professional', 'persuasive', 'luxury')),
  start_date date,
  end_date date,
  budget numeric check (budget is null or budget >= 0),
  budget_currency text check (budget_currency is null or budget_currency ~ '^[A-Z]{3}$'),
  success_measure text check (success_measure is null or char_length(success_measure) <= 240),
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date >= start_date)
);

create index if not exists campaigns_user_updated_idx on public.campaigns(user_id, updated_at desc);

alter table public.posts
  add column if not exists campaign_id uuid references public.campaigns(id) on delete set null;

create index if not exists posts_user_campaign_created_idx
  on public.posts(user_id, campaign_id, created_at desc)
  where campaign_id is not null;

create unique index if not exists profiles_products_sync_token_key
  on public.profiles (products_sync_token)
  where products_sync_token is not null;

create unique index if not exists products_user_id_sku_key
  on public.products (user_id, sku)
  where sku is not null and btrim(sku) <> '';

create unique index if not exists products_user_id_name_no_sku_key
  on public.products (user_id, lower(btrim(name)))
  where sku is null or btrim(sku) = '';

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.conversations enable row level security;
alter table public.draft_claims enable row level security;
alter table public.approved_offers enable row level security;
alter table public.reply_audit_events enable row level security;
alter table public.business_profiles enable row level security;
alter table public.usage_logs enable row level security;
alter table public.campaigns enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "posts_select_own"
  on public.posts for select
  using (auth.uid() = user_id);

create policy "posts_insert_own"
  on public.posts for insert
  with check (auth.uid() = user_id);

create policy "posts_update_own"
  on public.posts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "posts_delete_own"
  on public.posts for delete
  using (auth.uid() = user_id);

create policy "conversations_select_own"
  on public.conversations for select
  using (auth.uid() = user_id);

create policy "conversations_insert_own"
  on public.conversations for insert
  with check (auth.uid() = user_id);

create policy "conversations_update_own"
  on public.conversations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "conversations_delete_own"
  on public.conversations for delete
  using (auth.uid() = user_id);

create policy "draft_claims_select_own"
  on public.draft_claims for select
  using (auth.uid() = user_id);

create policy "draft_claims_insert_own"
  on public.draft_claims for insert
  with check (auth.uid() = user_id);

create policy "draft_claims_delete_own"
  on public.draft_claims for delete
  using (auth.uid() = user_id);

create policy "approved_offers_select_own" on public.approved_offers for select using (auth.uid() = user_id);
create policy "approved_offers_insert_own" on public.approved_offers for insert with check (auth.uid() = user_id);
create policy "approved_offers_update_own" on public.approved_offers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "approved_offers_delete_own" on public.approved_offers for delete using (auth.uid() = user_id);
create policy "reply_audit_events_select_own" on public.reply_audit_events for select using (auth.uid() = user_id);
create policy "reply_audit_events_insert_own" on public.reply_audit_events for insert with check (auth.uid() = user_id and auth.uid() = actor_id);

create policy "business_profiles_select_own"
  on public.business_profiles for select
  using (auth.uid() = user_id);

create policy "business_profiles_insert_own"
  on public.business_profiles for insert
  with check (auth.uid() = user_id);

create policy "business_profiles_update_own"
  on public.business_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "business_profiles_delete_own"
  on public.business_profiles for delete
  using (auth.uid() = user_id);

create policy "usage_logs_select_own"
  on public.usage_logs for select
  using (auth.uid() = user_id);

create policy "usage_logs_insert_own"
  on public.usage_logs for insert
  with check (auth.uid() = user_id);

alter table public.products enable row level security;

create policy "products_select_own"
  on public.products for select
  using (auth.uid() = user_id);

create policy "products_insert_own"
  on public.products for insert
  with check (auth.uid() = user_id);

create policy "products_update_own"
  on public.products for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "products_delete_own"
  on public.products for delete
  using (auth.uid() = user_id);

create policy "campaigns_select_own" on public.campaigns for select using (auth.uid() = user_id);
create policy "campaigns_insert_own" on public.campaigns for insert with check (auth.uid() = user_id);
create policy "campaigns_update_own" on public.campaigns for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "campaigns_delete_own" on public.campaigns for delete using (auth.uid() = user_id);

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
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── Content Calendar ───
create table if not exists public.content_calendar_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text,
  platform text not null check (platform in ('instagram', 'facebook', 'whatsapp_status')),
  scheduled_date date,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.content_calendar_items enable row level security;

create policy "calendar_select_own"
  on public.content_calendar_items for select
  using (auth.uid() = user_id);

create policy "calendar_insert_own"
  on public.content_calendar_items for insert
  with check (auth.uid() = user_id);

create policy "calendar_update_own"
  on public.content_calendar_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "calendar_delete_own"
  on public.content_calendar_items for delete
  using (auth.uid() = user_id);

-- Shared short-window API rate limits. Only the server service-role client
-- can execute the RPC; counters are not exposed to client sessions.
create table if not exists public.rate_limit_counters (
  identifier text not null,
  window_seconds integer not null check (window_seconds > 0),
  window_start bigint not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (identifier, window_seconds, window_start)
);

alter table public.rate_limit_counters enable row level security;

create or replace function public.consume_rate_limit(
  p_identifier text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_at bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now bigint;
  v_window_start bigint;
  v_count integer;
begin
  if p_identifier is null or length(p_identifier) = 0
     or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit arguments';
  end if;

  v_now := floor(extract(epoch from pg_catalog.clock_timestamp()))::bigint;
  v_window_start := (v_now / p_window_seconds) * p_window_seconds;

  insert into public.rate_limit_counters as counters
    (identifier, window_seconds, window_start, request_count)
  values (p_identifier, p_window_seconds, v_window_start, 1)
  on conflict (identifier, window_seconds, window_start)
  do update set request_count = counters.request_count + 1
  returning request_count into v_count;

  delete from public.rate_limit_counters
  where identifier = p_identifier
    and window_seconds = p_window_seconds
    and window_start < v_window_start;

  return query select v_count <= p_limit,
    greatest(0, p_limit - v_count),
    v_window_start + p_window_seconds;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
