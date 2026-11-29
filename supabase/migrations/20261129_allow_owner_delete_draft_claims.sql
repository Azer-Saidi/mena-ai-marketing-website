-- Editing a generated reply invalidates its structured claim checks.
drop policy if exists "draft_claims_delete_own" on public.draft_claims;
create policy "draft_claims_delete_own"
  on public.draft_claims for delete
  using (auth.uid() = user_id);
