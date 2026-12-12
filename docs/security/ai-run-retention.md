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

## Reply Bot customer-message retention

Migration `20261212_schedule_customer_message_retention.sql` enables Supabase Cron and installs a daily job at 02:17 UTC. It deletes conversations older than each business profile's `customer_message_retention_days` setting; accounts without a profile use the existing 30-day default. Deletion runs in batches of up to 1,000. The existing Reply route cleanup remains as a fallback when an owner generates a reply. Applying this migration activates the recurring deletion job.

`draft_claims` rows are linked to conversations with `ON DELETE CASCADE`, so the cleanup removes their claim text and source snapshots along with the conversation. `reply_audit_events` are retained separately; deleting a conversation nulls its event reference while retaining event type, actor, and timestamp. The current audit metadata for these actions is empty. Supabase Cron must be available for the migration to install the scheduled job. Supabase's documented setup is under Integrations → Cron; its jobs and run history appear in `cron.job` and `cron.job_run_details` respectively ([Cron overview](https://supabase.com/docs/guides/cron), [install](https://supabase.com/docs/guides/cron/install)).

Before applying, preview the rows that will be eligible at the next run:

```sql
select conversations.user_id,
       coalesce(business_profiles.customer_message_retention_days, 30) as keep_days,
       count(*) as eligible_conversations
from public.conversations as conversations
left join public.business_profiles as business_profiles
  on business_profiles.user_id = conversations.user_id
where conversations.created_at < now() - make_interval(
  days => coalesce(business_profiles.customer_message_retention_days, 30)
)
group by conversations.user_id, business_profiles.customer_message_retention_days
order by eligible_conversations desc;
```

After applying, verify the scheduled job:

```sql
select jobname, schedule, command, active
from cron.job
where jobname = 'mena-ai-customer-message-retention-daily';
```

Then check `cron.job_run_details` after 02:17 UTC for a successful run. Do not manually invoke the cleanup function until the previewed deletion scope is understood.

The schedule is automatic only after the migration is applied successfully. Check the eligible row count first, then monitor the first scheduled run in the Supabase Cron dashboard. This engineering mechanism does not replace owner or legal review of retention policy.
