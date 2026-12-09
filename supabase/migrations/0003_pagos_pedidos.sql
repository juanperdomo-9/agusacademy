-- Agus Martín Academy · precios, pedidos (Mercado Pago) y arrepentimientos.
-- Se corre después de 0001 y 0002.

-- Precios: la única fuente. La web los muestra y el cobro los toma de acá (nunca del navegador).
create table if not exists public.catalog (
  id text primary key,
  kind text not null check (kind in ('curso', 'producto')),
  name text not null,
  price numeric(12, 2) not null default 0,          -- en pesos; 0 = todavía sin precio (no se puede comprar)
  price_before numeric(12, 2),                      -- precio tachado, opcional
  active boolean not null default true,             -- false = pausado (sin stock)
  updated_at timestamptz not null default now()
);
insert into public.catalog (id, kind, name, price, price_before) values
  ('curso', 'curso', 'Curso online Agus Martín Academy', 40000, 80000),
  ('polvo-texturizador', 'producto', 'Polvo texturizador', 0, null),
  ('agua-marina', 'producto', 'Agua Marina', 0, null),
  ('cera-mate', 'producto', 'Cera mate', 0, null),
  ('crema-rizos', 'producto', 'Crema de peinar rizos', 0, null)
on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  email text not null,
  kind text not null check (kind in ('curso', 'tienda')),
  items jsonb not null,                              -- [{ id, title, quantity, unit_price }]
  total numeric(12, 2) not null,
  delivery jsonb,                                    -- tienda: { type: 'retiro'|'envio', name, phone, address, city, zip }
  status text not null default 'pendiente'
    check (status in ('pendiente', 'pagado', 'rechazado', 'cancelado', 'reembolsado', 'revisar')),
  shipping text check (shipping in ('preparando', 'enviado', 'listo_retiro', 'entregado')),
  mp_preference_id text,
  mp_payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.revocations (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  email text not null,
  dni text not null,
  item text not null,
  purchase_date date,
  note text,
  status text not null default 'nuevo' check (status in ('nuevo', 'resuelto')),
  created_at timestamptz not null default now()
);

alter table public.catalog enable row level security;
alter table public.orders enable row level security;
alter table public.revocations enable row level security;

-- Precios: cualquiera los ve; solo el admin los cambia.
drop policy if exists "precios publicos" on public.catalog;
create policy "precios publicos" on public.catalog for select to anon, authenticated using (true);
drop policy if exists "admin edita precios" on public.catalog;
create policy "admin edita precios" on public.catalog for update to authenticated using (is_admin()) with check (is_admin());

-- Pedidos: el alumno ve los suyos; el admin, todos (y actualiza el envío). Los crea la función de pago.
drop policy if exists "mis pedidos" on public.orders;
create policy "mis pedidos" on public.orders for select to authenticated using (user_id = auth.uid() or is_admin());
drop policy if exists "admin actualiza pedidos" on public.orders;
create policy "admin actualiza pedidos" on public.orders for update to authenticated using (is_admin()) with check (is_admin());

-- Arrepentimientos: cualquiera puede pedirlo (sin cuenta, como manda la ley); solo el admin los lee.
drop policy if exists "pedir arrepentimiento" on public.revocations;
create policy "pedir arrepentimiento" on public.revocations for insert to anon, authenticated with check (status = 'nuevo');
drop policy if exists "admin arrepentimientos" on public.revocations;
create policy "admin arrepentimientos" on public.revocations for select to authenticated using (is_admin());
drop policy if exists "admin resuelve" on public.revocations;
create policy "admin resuelve" on public.revocations for update to authenticated using (is_admin()) with check (is_admin());

grant select on public.catalog to anon, authenticated;
grant update (price, price_before, active, updated_at) on public.catalog to authenticated;
grant select on public.orders to authenticated;
grant update (shipping) on public.orders to authenticated;
grant insert on public.revocations to anon, authenticated;
grant select, update (status) on public.revocations to authenticated;
