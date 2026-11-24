-- Record bounded generation metadata without storing prompts or customer text.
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
  output_count integer not null default 0 check (output_count >= 0),
  validation_codes jsonb not null default '[]'::jsonb check (jsonb_typeof(validation_codes) = 'array'),
  error_code text,
  result_saved boolean not null default false,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.ai_runs drop constraint if exists ai_runs_workflow_check;
alter table public.ai_runs add constraint ai_runs_workflow_check
  check (workflow in ('generate_post', 'generate_reply', 'generate_image'));

alter table public.ai_runs enable row level security;
drop policy if exists "ai_runs_select_own" on public.ai_runs;
create policy "ai_runs_select_own" on public.ai_runs for select using (auth.uid() = owner_id);
drop policy if exists "ai_runs_insert_own" on public.ai_runs;
create policy "ai_runs_insert_own" on public.ai_runs for insert with check (auth.uid() = owner_id);
drop policy if exists "ai_runs_update_own" on public.ai_runs;
create policy "ai_runs_update_own" on public.ai_runs for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create index if not exists ai_runs_owner_started_idx on public.ai_runs(owner_id, started_at desc);

alter table public.posts add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;
alter table public.conversations add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;
alter table public.usage_logs add column if not exists ai_run_id uuid references public.ai_runs(id) on delete set null;

create index if not exists posts_ai_run_idx on public.posts(ai_run_id) where ai_run_id is not null;
create index if not exists conversations_ai_run_idx on public.conversations(ai_run_id) where ai_run_id is not null;
create index if not exists usage_logs_ai_run_idx on public.usage_logs(ai_run_id) where ai_run_id is not null;
