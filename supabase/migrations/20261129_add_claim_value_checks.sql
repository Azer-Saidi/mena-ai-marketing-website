-- Store asserted values and deterministic checks for structured Reply Bot claims.
alter table public.draft_claims
  add column if not exists asserted_value text,
  add column if not exists value_check_status text not null default 'pending';

alter table public.draft_claims
  drop constraint if exists draft_claims_value_check_status_check;

alter table public.draft_claims
  add constraint draft_claims_value_check_status_check
  check (value_check_status in ('verified', 'mismatch', 'manual_review', 'not_applicable', 'pending'));
