-- Calendar owner-entered approval, handoff, and posted attribution states.
alter table public.posts add column if not exists posted_at timestamptz;
alter table public.posts add column if not exists posted_by uuid references auth.users(id) on delete set null;
alter table public.business_profiles add column if not exists first_day_of_week smallint not null default 1 check (first_day_of_week in (0, 1));

update public.business_profiles
set first_day_of_week = 0
where upper(coalesce(country, '')) ~ 'SAUDI|BAHRAIN|QATAR';

alter table public.posts drop constraint if exists posts_status_check;
alter table public.posts add constraint posts_status_check
  check (status in ('draft', 'scheduled', 'published', 'failed', 'approved', 'handed_off'));
