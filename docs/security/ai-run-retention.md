# AI Run Metadata Retention

`ai_runs` stores operational metadata (workflow, provider/model, timestamps, validation categories, and available token counts). It does not store prompts or customer text. The table has no automatic expiry configured.

## Cleanup policy in code

Migration `20261211_add_ai_run_retention_cleanup.sql` adds `public.delete_old_ai_runs(p_keep_days)`. It is deliberately manual and accepts 30–3650 days. It deletes only `completed` or `failed` rows whose `completed_at` is older than the chosen cutoff, in batches of up to 1,000. Rows still marked `running` are never deleted. Linked posts, conversations, and usage logs remain; their `ai_run_id` is set to null by the existing foreign keys.

The function is executable only by `service_role` (and database administrators). Do not expose a service-role key to browsers or invoke this RPC from a client-facing route. No cron job or automatic schedule is installed by this migration.

## Operator procedure

1. Choose and document the retention period for operational metadata. The migration does not decide that policy for the business.
2. In the Supabase SQL Editor, preview the number of eligible rows, replacing `90` with the chosen number of days:

   ```sql
   select status, count(*) as eligible_rows,
          min(completed_at) as oldest_completed_at,
          max(completed_at) as newest_completed_at
   from public.ai_runs
   where status in ('completed', 'failed')
     and completed_at < now() - make_interval(days => 90)
   group by status;
   ```

3. After reviewing the preview and applying the migration, run the deletion explicitly:

   ```sql
   select public.delete_old_ai_runs(90) as deleted_rows;
   ```

4. Record the selected retention period and review it periodically. Do not schedule the call until the owner has approved the duration and operational process.

This is an engineering mechanism, not legal advice or a complete data-retention policy. It applies only to `ai_runs`; customer-message retention is controlled separately.
