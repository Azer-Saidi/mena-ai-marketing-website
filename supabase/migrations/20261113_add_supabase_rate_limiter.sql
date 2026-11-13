-- Shared fixed-window rate limiting backed by Supabase Postgres.
-- Only the server's service-role client can execute the RPC; counters are not
-- exposed to authenticated or anonymous clients.
create table if not exists public.rate_limit_counters (
  identifier text not null,
  window_seconds integer not null check (window_seconds > 0),
  window_start bigint not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (identifier, window_seconds, window_start)
);

alter table public.rate_limit_counters enable row level security;

create or replace function public.consume_rate_limit(
  p_identifier text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, reset_at bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now bigint;
  v_window_start bigint;
  v_count integer;
begin
  if p_identifier is null or length(p_identifier) = 0
     or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit arguments';
  end if;

  v_now := floor(extract(epoch from pg_catalog.clock_timestamp()))::bigint;
  v_window_start := (v_now / p_window_seconds) * p_window_seconds;

  insert into public.rate_limit_counters as counters
    (identifier, window_seconds, window_start, request_count)
  values (p_identifier, p_window_seconds, v_window_start, 1)
  on conflict (identifier, window_seconds, window_start)
  do update set request_count = counters.request_count + 1
  returning request_count into v_count;

  delete from public.rate_limit_counters
  where identifier = p_identifier
    and window_seconds = p_window_seconds
    and window_start < v_window_start;

  return query select
    v_count <= p_limit,
    greatest(0, p_limit - v_count),
    v_window_start + p_window_seconds;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
