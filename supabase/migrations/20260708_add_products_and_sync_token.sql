-- Products inventory + per-user n8n sync token

alter table public.profiles
  add column if not exists products_sync_token text;

create unique index if not exists profiles_products_sync_token_key
  on public.profiles (products_sync_token)
  where products_sync_token is not null;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  price numeric,
  currency text,
  stock_count integer,
  category text,
  sku text,
  is_active boolean not null default true,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists products_user_id_sku_key
  on public.products (user_id, sku)
  where sku is not null and btrim(sku) <> '';

create unique index if not exists products_user_id_name_no_sku_key
  on public.products (user_id, lower(btrim(name)))
  where sku is null or btrim(sku) = '';

alter table public.products enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'products' and policyname = 'products_select_own'
  ) then
    create policy "products_select_own"
      on public.products for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'products' and policyname = 'products_insert_own'
  ) then
    create policy "products_insert_own"
      on public.products for insert
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'products' and policyname = 'products_update_own'
  ) then
    create policy "products_update_own"
      on public.products for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'products' and policyname = 'products_delete_own'
  ) then
    create policy "products_delete_own"
      on public.products for delete
      using (auth.uid() = user_id);
  end if;
end $$;
