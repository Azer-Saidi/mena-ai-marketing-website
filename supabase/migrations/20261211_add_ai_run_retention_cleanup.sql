-- Provide an explicit, bounded cleanup operation for AI run metadata.
-- This is intentionally not scheduled. Operators must preview and invoke it.
create index if not exists ai_runs_completed_at_idx
  on public.ai_runs(completed_at)
  where status in ('completed', 'failed');

create or replace function public.delete_old_ai_runs(p_keep_days integer)
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_deleted bigint := 0;
  v_batch_count integer;
begin
  if p_keep_days is null or p_keep_days < 30 or p_keep_days > 3650 then
    raise exception 'p_keep_days must be between 30 and 3650';
  end if;

  loop
    with victims as (
      select id
      from public.ai_runs
      where status in ('completed', 'failed')
        and completed_at < pg_catalog.now() - pg_catalog.make_interval(days => p_keep_days)
      order by completed_at
      limit 1000
    )
    delete from public.ai_runs as runs
    using victims
    where runs.id = victims.id;

    get diagnostics v_batch_count = row_count;
    v_deleted := v_deleted + v_batch_count;
    exit when v_batch_count = 0;
  end loop;

  return v_deleted;
end;
$$;

revoke all on function public.delete_old_ai_runs(integer) from public, anon, authenticated;
grant execute on function public.delete_old_ai_runs(integer) to service_role;
