-- Expand business_profiles with branding, pricing, channels, and inventory fields.

alter table public.business_profiles
  add column if not exists logo_url text;

alter table public.business_profiles
  add column if not exists currency text;

alter table public.business_profiles
  add column if not exists price_range text
  check (price_range is null or price_range in ('budget', 'mid_range', 'premium'));

alter table public.business_profiles
  add column if not exists posting_frequency text
  check (
    posting_frequency is null
    or posting_frequency in ('daily', 'few_times_week', 'weekly')
  );

alter table public.business_profiles
  add column if not exists tiktok_handle text;

alter table public.business_profiles
  add column if not exists operating_hours text;

alter table public.business_profiles
  add column if not exists avoid_mentioning text;

alter table public.business_profiles
  add column if not exists sheet_url text;

alter table public.business_profiles
  add column if not exists last_synced_at timestamptz;

alter table public.business_profiles enable row level security;

-- RLS policies are row-level (auth.uid() = user_id) and automatically cover new columns.
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'business_profiles'
      and policyname = 'business_profiles_select_own'
  ) then
    create policy "business_profiles_select_own"
      on public.business_profiles for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'business_profiles'
      and policyname = 'business_profiles_insert_own'
  ) then
    create policy "business_profiles_insert_own"
      on public.business_profiles for insert
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'business_profiles'
      and policyname = 'business_profiles_update_own'
  ) then
    create policy "business_profiles_update_own"
      on public.business_profiles for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'business_profiles'
      and policyname = 'business_profiles_delete_own'
  ) then
    create policy "business_profiles_delete_own"
      on public.business_profiles for delete
      using (auth.uid() = user_id);
  end if;
end $$;

-- Logo uploads (Supabase Storage)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-logos',
  'business-logos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'business_logos_select_public'
  ) then
    create policy "business_logos_select_public"
      on storage.objects for select
      using (bucket_id = 'business-logos');
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'business_logos_insert_own'
  ) then
    create policy "business_logos_insert_own"
      on storage.objects for insert
      with check (
        bucket_id = 'business-logos'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'business_logos_update_own'
  ) then
    create policy "business_logos_update_own"
      on storage.objects for update
      using (
        bucket_id = 'business-logos'
        and auth.uid()::text = (storage.foldername(name))[1]
      )
      with check (
        bucket_id = 'business-logos'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'business_logos_delete_own'
  ) then
    create policy "business_logos_delete_own"
      on storage.objects for delete
      using (
        bucket_id = 'business-logos'
        and auth.uid()::text = (storage.foldername(name))[1]
      );
  end if;
end $$;
