-- Keep a revision timestamp for approved offers so drafts can detect changes
-- made after generation and require owner review before approval.
alter table public.approved_offers
  add column if not exists updated_at timestamptz not null default now();
