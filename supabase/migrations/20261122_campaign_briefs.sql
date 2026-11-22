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
alter table public.campaigns enable row level security;
drop policy if exists "campaigns_select_own" on public.campaigns;
create policy "campaigns_select_own" on public.campaigns for select using (auth.uid() = user_id);
drop policy if exists "campaigns_insert_own" on public.campaigns;
create policy "campaigns_insert_own" on public.campaigns for insert with check (auth.uid() = user_id);
drop policy if exists "campaigns_update_own" on public.campaigns;
create policy "campaigns_update_own" on public.campaigns for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "campaigns_delete_own" on public.campaigns;
create policy "campaigns_delete_own" on public.campaigns for delete using (auth.uid() = user_id);
