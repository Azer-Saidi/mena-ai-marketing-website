-- Run daily retention cleanup using each owner's configured message-retention period.
-- Deleting a conversation also deletes its draft_claims through the existing FK cascade.
create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create index if not exists conversations_retention_idx
  on public.conversations(created_at, user_id);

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

-- Re-running this migration replaces only the job managed by this project.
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
