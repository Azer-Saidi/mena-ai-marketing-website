alter table public.business_profiles
  add column if not exists customer_message_retention_days integer not null default 30
  check (customer_message_retention_days between 1 and 365);

alter table public.conversations
  add column if not exists reply_status text not null default 'generated',
  add column if not exists reply_tone text,
  add column if not exists reply_language text,
  add column if not exists reply_sources jsonb not null default '[]'::jsonb,
  add column if not exists reply_warnings jsonb not null default '{}'::jsonb,
  add column if not exists customer_message_hash text,
  add column if not exists privacy_mode boolean not null default false,
  add column if not exists generated_by uuid references auth.users(id) on delete set null,
  add column if not exists claims_confirmed boolean not null default false,
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid references auth.users(id) on delete set null,
  add column if not exists sent_at timestamptz,
  add column if not exists sent_by uuid references auth.users(id) on delete set null;

alter table public.conversations drop constraint if exists conversations_reply_status_check;
alter table public.conversations add constraint conversations_reply_status_check
  check (reply_status in ('generated', 'approved', 'sent', 'needs_review'));

create table if not exists public.approved_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  discount text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.reply_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  event_type text not null check (event_type in ('approved', 'edited', 'sent', 'deleted')),
  actor_id uuid not null references auth.users(id) on delete cascade,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.approved_offers enable row level security;
alter table public.reply_audit_events enable row level security;

drop policy if exists "approved_offers_select_own" on public.approved_offers;
create policy "approved_offers_select_own" on public.approved_offers for select using (auth.uid() = user_id);
drop policy if exists "approved_offers_insert_own" on public.approved_offers;
create policy "approved_offers_insert_own" on public.approved_offers for insert with check (auth.uid() = user_id);
drop policy if exists "approved_offers_update_own" on public.approved_offers;
create policy "approved_offers_update_own" on public.approved_offers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "approved_offers_delete_own" on public.approved_offers;
create policy "approved_offers_delete_own" on public.approved_offers for delete using (auth.uid() = user_id);
drop policy if exists "reply_audit_events_select_own" on public.reply_audit_events;
create policy "reply_audit_events_select_own" on public.reply_audit_events for select using (auth.uid() = user_id);
drop policy if exists "reply_audit_events_insert_own" on public.reply_audit_events;
create policy "reply_audit_events_insert_own" on public.reply_audit_events for insert with check (auth.uid() = user_id and auth.uid() = actor_id);
