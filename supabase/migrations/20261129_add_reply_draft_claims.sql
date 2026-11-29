-- Persist structured claim-check results with the owning account and reply draft.
-- No freshness window is inferred here; stale/expired remain reserved statuses until rules are approved.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'conversations_user_id_id_key'
      and conrelid = 'public.conversations'::regclass
  ) then
    alter table public.conversations
      add constraint conversations_user_id_id_key unique (user_id, id);
  end if;
end
$$;

create table if not exists public.draft_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null,
  claim_index integer not null check (claim_index >= 0),
  claim_text text not null check (char_length(btrim(claim_text)) between 1 and 500),
  claim_type text not null check (claim_type in ('price', 'date', 'stock', 'delivery', 'discount', 'guarantee', 'other')),
  source_table text not null check (source_table in ('products', 'approved_offers', 'business_profiles', 'none')),
  source_id text not null,
  claim_status text not null check (claim_status in ('sourced', 'unsourced', 'stale', 'expired')),
  checker_version text not null,
  checked_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (conversation_id, claim_index),
  foreign key (user_id, conversation_id)
    references public.conversations(user_id, id) on delete cascade,
  check ((confirmed_at is null) = (confirmed_by is null))
);

create index draft_claims_owner_conversation_idx
  on public.draft_claims(user_id, conversation_id);

alter table public.draft_claims enable row level security;

create policy "draft_claims_select_own"
  on public.draft_claims for select
  using (auth.uid() = user_id);

create policy "draft_claims_insert_own"
  on public.draft_claims for insert
  with check (auth.uid() = user_id);
