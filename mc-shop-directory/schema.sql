-- ============================================================
-- MINECRAFT SHOP DIRECTORY — SUPABASE DATABASE SCHEMA
-- Paste this entire file into Supabase -> SQL Editor -> Run
-- ============================================================

-- 1. Create the SHOPS table (1 shop profile per Discord user)
create table if not exists public.shops (
  id uuid primary key references auth.users(id) on delete cascade,
  owner_discord text not null,
  owner_avatar text,
  mc_username text not null,
  shop_name text not null,
  dimension text not null default 'Overworld',
  coordinates text not null,
  description text default '',
  is_open boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Create the ITEMS table (stock listings linked to a shop)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  item_name text not null,
  category text not null default 'Other',
  quantity integer not null default 1 check (quantity > 0),
  price numeric not null check (price >= 0),
  currency text not null default 'Diamonds',
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Add helpful indexes for faster searching and sorting
create index if not exists idx_items_shop_id on public.items(shop_id);
create index if not exists idx_items_category on public.items(category);
create index if not exists idx_items_stock_status on public.items(stock_status);

-- 4. Enable Row Level Security (RLS) so players can only edit their OWN shop & items
alter table public.shops enable row level security;
alter table public.items enable row level security;

-- 5. Security Policies for SHOPS
create policy "Anyone can view shops"
  on public.shops for select
  using (true);

create policy "Users can create their own shop"
  on public.shops for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own shop"
  on public.shops for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own shop"
  on public.shops for delete
  to authenticated
  using (auth.uid() = id);

-- 6. Security Policies for ITEMS
create policy "Anyone can view items"
  on public.items for select
  using (true);

create policy "Shop owners can add items to their own shop"
  on public.items for insert
  to authenticated
  with check (auth.uid() = shop_id);

create policy "Shop owners can update their own items"
  on public.items for update
  to authenticated
  using (auth.uid() = shop_id)
  with check (auth.uid() = shop_id);

create policy "Shop owners can delete their own items"
  on public.items for delete
  to authenticated
  using (auth.uid() = shop_id);
