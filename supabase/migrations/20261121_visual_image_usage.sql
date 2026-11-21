-- Run this once on existing Supabase projects to enable tracked image quotas.
alter table public.usage_logs drop constraint if exists usage_logs_feature_check;
alter table public.usage_logs add constraint usage_logs_feature_check
  check (feature in ('generate_post', 'generate_reply', 'generate_image'));
