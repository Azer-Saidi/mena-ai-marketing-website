alter table public.conversations
  add column if not exists customer_handle text,
  add column if not exists source text not null default 'manual',
  add column if not exists channel_sent_via text,
  add column if not exists claims_confirmed_at timestamptz,
  add column if not exists claims_confirmed_by uuid references auth.users(id) on delete set null;

alter table public.conversations drop constraint if exists conversations_source_check;
alter table public.conversations add constraint conversations_source_check
  check (source in ('live', 'test', 'manual'));

alter table public.conversations drop constraint if exists conversations_channel_sent_via_check;
alter table public.conversations add constraint conversations_channel_sent_via_check
  check (channel_sent_via is null or channel_sent_via in ('whatsapp', 'instagram', 'facebook', 'messenger', 'email', 'manual'));

alter table public.reply_audit_events drop constraint if exists reply_audit_events_event_type_check;
alter table public.reply_audit_events add constraint reply_audit_events_event_type_check
  check (event_type in ('approved', 'edited', 'sent', 'deleted', 'claims_confirmed', 'bulk_deleted_test_data'));
