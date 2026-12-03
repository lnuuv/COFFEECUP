-- COFFEECUP database schema (Supabase, PostgreSQL 15+)
-- Run this first, then 002_seed.sql.
-- Money is numeric(10,3) because the Jordanian dinar has 3 decimals (fils).
-- Secrets (payment keys, service role key) never go in this database. Use environment variables.

-- ============ Types ============
create type public.app_role        as enum ('admin', 'staff');
create type public.order_status    as enum ('new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled');
create type public.order_type      as enum ('pickup', 'delivery');
create type public.payment_method  as enum ('cash', 'online');
create type public.payment_status  as enum ('pending', 'paid', 'failed', 'refunded');
create type public.selection_type  as enum ('single', 'multiple');
create type public.discount_type   as enum ('percent', 'fixed');

-- ============ Accounts and roles ============
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  full_name          text,
  phone              text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ar')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- A user with any row here is staff. Only 'admin' can manage products, settings, discounts and roles.
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role    public.app_role not null,
  primary key (user_id, role)
);

-- ============ Catalog ============
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name_en    text not null,
  name_ar    text not null,
  sort_order int  not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid not null references public.categories (id) on delete restrict,
  slug           text not null unique,
  name_en        text not null,
  name_ar        text not null,
  description_en text not null default '',
  description_ar text not null default '',
  image_path     text,                       -- path inside the product-images storage bucket
  base_price     numeric(10,3) not null check (base_price >= 0),
  is_available   boolean not null default true,
  sort_order     int  not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Sizes. At most one default per product.
create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  name_en     text not null,
  name_ar     text not null,
  price_delta numeric(10,3) not null default 0 check (price_delta >= 0),
  is_default  boolean not null default false,
  sort_order  int not null default 0
);
create unique index one_default_variant on public.product_variants (product_id) where is_default;

-- Option groups such as milk, extra shots, sweetness, toppings.
create table public.option_groups (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  key         text not null,
  name_en     text not null,
  name_ar     text not null,
  selection   public.selection_type not null default 'single',
  is_required boolean not null default false,
  sort_order  int not null default 0,
  unique (product_id, key)
);

create table public.product_options (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.option_groups (id) on delete cascade,
  name_en      text not null,
  name_ar      text not null,
  price_delta  numeric(10,3) not null default 0 check (price_delta >= 0),
  is_default   boolean not null default false,
  is_available boolean not null default true,
  sort_order   int not null default 0
);
create unique index one_default_option on public.product_options (group_id) where is_default;

create table public.inventory (
  product_id          uuid primary key references public.products (id) on delete cascade,
  track_stock         boolean not null default false,
  quantity            int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
  updated_at          timestamptz not null default now()
);

-- ============ Customers ============
-- A customer is identified by phone, so guests can order without an account.
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete set null,
  full_name  text not null,
  phone      text not null unique,
  email      text,
  is_demo    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  label        text,
  line1        text not null,
  area         text,
  instructions text,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ============ Promotions ============
create table public.discount_codes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code = upper(code) and length(code) between 3 and 32),
  type       public.discount_type not null,
  value      numeric(10,3) not null check (value > 0),
  min_order  numeric(10,3) not null default 0 check (min_order >= 0),
  starts_at  timestamptz,
  expires_at timestamptz,
  max_uses   int check (max_uses > 0),
  used_count int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  check (type <> 'percent' or value <= 100),
  check (starts_at is null or expires_at is null or expires_at > starts_at)
);

-- ============ Orders ============
create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique default 'CC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  user_id          uuid references auth.users (id) on delete set null,
  customer_id      uuid not null references public.customers (id) on delete restrict,
  customer_name    text not null,
  customer_phone   text not null,
  order_type       public.order_type not null,
  status           public.order_status not null default 'new',
  delivery_address text,
  notes            text,
  subtotal         numeric(10,3) not null default 0 check (subtotal >= 0),
  discount_total   numeric(10,3) not null default 0 check (discount_total >= 0),
  delivery_fee     numeric(10,3) not null default 0 check (delivery_fee >= 0),
  tax_total        numeric(10,3) not null default 0 check (tax_total >= 0),
  total            numeric(10,3) not null default 0 check (total >= 0),
  currency         char(3) not null default 'JOD',
  discount_code_id uuid references public.discount_codes (id) on delete set null,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (order_type = 'pickup' or delivery_address is not null)
);

-- Names and prices are copied into the order, so later menu edits never change old orders.
create table public.order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete cascade,
  product_id      uuid references public.products (id) on delete set null,
  product_name_en text not null,
  product_name_ar text not null,
  variant_name_en text,
  variant_name_ar text,
  unit_price      numeric(10,3) not null check (unit_price >= 0),
  quantity        int not null check (quantity > 0),
  line_total      numeric(10,3) generated always as (unit_price * quantity) stored
);

create table public.order_item_options (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  option_id     uuid references public.product_options (id) on delete set null,
  group_name_en text not null,
  group_name_ar text not null,
  name_en       text not null,
  name_ar       text not null,
  price_delta   numeric(10,3) not null default 0
);

-- Never store card numbers here. Online payments keep only the provider's reference.
create table public.payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  method           public.payment_method not null,
  provider         text,
  status           public.payment_status not null default 'pending',
  amount           numeric(10,3) not null check (amount >= 0),
  currency         char(3) not null default 'JOD',
  transaction_ref  text,
  failure_reason   text,
  provider_payload jsonb,
  paid_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create unique index payments_provider_ref on public.payments (provider, transaction_ref) where transaction_ref is not null;

-- Internal notes live in their own table because customers can read their own orders.
create table public.order_notes (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  author_id  uuid default auth.uid() references auth.users (id) on delete set null,
  body       text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.order_status_history (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  status     public.order_status not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);

-- Settings the storefront may read have is_public = true. Never put secrets in here.
create table public.store_settings (
  key        text primary key,
  value      jsonb not null,
  is_public  boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ============ Indexes (foreign keys and common lookups) ============
create index on public.products (category_id);
create index on public.product_variants (product_id);
create index on public.option_groups (product_id);
create index on public.product_options (group_id);
create index on public.customers (user_id);
create index on public.addresses (customer_id);
create index on public.orders (user_id);
create index on public.orders (customer_id);
create index on public.orders (status, created_at desc);
create index on public.orders (created_at desc);
create index on public.order_items (order_id);
create index on public.order_item_options (order_item_id);
create index on public.payments (order_id);
create index on public.order_notes (order_id);
create index on public.order_status_history (order_id);

-- ============ Helper functions ============
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()))
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin')
$$;

-- ============ Triggers ============
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

do $$ declare t text; begin
  foreach t in array array['profiles', 'products', 'customers', 'orders', 'payments', 'inventory', 'store_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Every product gets an inventory row (stock tracking is off until an admin turns it on).
create function public.add_inventory_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin insert into public.inventory (product_id) values (new.id) on conflict do nothing; return null; end $$;
create trigger products_inventory after insert on public.products for each row execute function public.add_inventory_row();

-- When tracked stock hits zero the product becomes unavailable. Restocking does not turn it back on.
create function public.inventory_autoavail() returns trigger
language plpgsql security definer set search_path = '' as $$
begin update public.products set is_available = false where id = new.product_id; return null; end $$;
create trigger inventory_soldout after update of quantity on public.inventory
  for each row when (new.track_stock and new.quantity = 0) execute function public.inventory_autoavail();

-- Order status history, a lock on closed orders, and stock return on cancellation.
create function public.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.order_status_history (order_id, status, changed_by) values (new.id, new.status, (select auth.uid()));
  return null;
end $$;
create trigger orders_log_insert after insert on public.orders for each row execute function public.log_order_status();
create trigger orders_log_update after update of status on public.orders
  for each row when (old.status is distinct from new.status) execute function public.log_order_status();

create function public.guard_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'order_closed'; end $$;
create trigger orders_guard before update of status on public.orders
  for each row when (old.status in ('completed', 'cancelled') and new.status is distinct from old.status)
  execute function public.guard_order_status();

create function public.restock_on_cancel() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.inventory i set quantity = i.quantity + q.n
  from (select product_id, sum(quantity)::int as n from public.order_items
        where order_id = new.id and product_id is not null group by product_id) q
  where i.product_id = q.product_id and i.track_stock;
  return null;
end $$;
create trigger orders_restock after update of status on public.orders
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled') execute function public.restock_on_cancel();

create function public.set_paid_at() returns trigger
language plpgsql set search_path = '' as $$
begin if new.status = 'paid' and old.status <> 'paid' then new.paid_at := now(); end if; return new; end $$;
create trigger payments_paid_at before update of status on public.payments for each row execute function public.set_paid_at();

-- ============ Public functions (the only way customers create or look up orders) ============
-- Checks a discount code. Raises invalid_discount or discount_min_order.
create function public.discount_for(p_code text, p_subtotal numeric)
returns table (discount_id uuid, amount numeric)
language plpgsql security definer set search_path = '' as $$
declare d public.discount_codes;
begin
  select * into d from public.discount_codes where code = upper(btrim(p_code)) and is_active;
  if not found
     or (d.starts_at is not null and d.starts_at > now())
     or (d.expires_at is not null and d.expires_at <= now())
     or (d.max_uses is not null and d.used_count >= d.max_uses) then
    raise exception 'invalid_discount';
  end if;
  if p_subtotal < d.min_order then raise exception 'discount_min_order'; end if;
  discount_id := d.id;
  amount := least(p_subtotal, case d.type when 'percent' then round(p_subtotal * d.value / 100, 3) else d.value end);
  return next;
end $$;

-- Creates an order in one transaction. The client sends ids and quantities only.
-- Every price, discount, fee and total is calculated here from the database.
-- payload: { customer: {name, phone, email?}, order_type, address?, notes?, payment_method?, discount_code?,
--            items: [ {product_id, variant_id?, quantity, option_ids?: [uuid]} ] }
create function public.place_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := (select auth.uid());
  v_name  text := btrim(coalesce(payload #>> '{customer,name}', ''));
  v_phone text := regexp_replace(btrim(coalesce(payload #>> '{customer,phone}', '')), '[ ()-]', '', 'g');
  v_addr  text := nullif(btrim(coalesce(payload ->> 'address', '')), '');
  v_type  public.order_type;
  v_method public.payment_method;
  v_cust uuid; v_order uuid; v_ref text; v_item uuid; v_did uuid;
  v_set jsonb; s jsonb;
  it jsonb; pr public.products; vr public.product_variants;
  v_ids uuid[]; v_qty int; v_unit numeric;
  v_sub numeric := 0; v_disc numeric := 0; v_fee numeric := 0; v_base numeric;
  v_tax numeric; v_total numeric; v_rate numeric; v_incl boolean;
begin
  if v_name = '' or length(v_name) > 100 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^\+?[0-9]{8,15}$' then raise exception 'invalid_phone'; end if;
  if coalesce(payload ->> 'order_type', '') not in ('pickup', 'delivery') then raise exception 'invalid_order_type'; end if;
  if coalesce(payload ->> 'payment_method', 'cash') not in ('cash', 'online') then raise exception 'invalid_payment_method'; end if;
  if jsonb_typeof(payload -> 'items') is distinct from 'array'
     or jsonb_array_length(payload -> 'items') not between 1 and 50 then raise exception 'invalid_items'; end if;
  v_type   := (payload ->> 'order_type')::public.order_type;
  v_method := coalesce(payload ->> 'payment_method', 'cash')::public.payment_method;

  select value into s from public.store_settings where key = 'payment';
  if v_method = 'online' and not coalesce((s ->> 'online_enabled')::boolean, false) then
    raise exception 'payment_method_unavailable';
  end if;
  select value into v_set from public.store_settings where key = v_type::text;
  if not coalesce((v_set ->> 'enabled')::boolean, true) then raise exception 'order_type_unavailable'; end if;
  if v_type = 'delivery' then
    if v_addr is null then raise exception 'address_required'; end if;
    v_fee := coalesce((v_set ->> 'fee')::numeric, 0);
  end if;

  insert into public.customers (user_id, full_name, phone, email)
  values (v_uid, v_name, v_phone, nullif(btrim(coalesce(payload #>> '{customer,email}', '')), ''))
  on conflict (phone) do update set phone = excluded.phone
  returning id into v_cust;

  insert into public.orders (user_id, customer_id, customer_name, customer_phone, order_type, delivery_address, notes)
  values (v_uid, v_cust, v_name, v_phone, v_type, v_addr, left(nullif(btrim(coalesce(payload ->> 'notes', '')), ''), 500))
  returning id, reference into v_order, v_ref;

  for it in select value from jsonb_array_elements(payload -> 'items') loop
    v_qty := (it ->> 'quantity')::int;
    if v_qty is null or v_qty not between 1 and 50 then raise exception 'invalid_quantity'; end if;

    select p2.* into pr from public.products p2 join public.categories c on c.id = p2.category_id
     where p2.id = (it ->> 'product_id')::uuid and p2.is_available and c.is_active;
    if not found then raise exception 'product_unavailable'; end if;

    vr := null;
    if it ->> 'variant_id' is null then
      select * into vr from public.product_variants where product_id = pr.id and is_default;
    else
      select * into vr from public.product_variants where id = (it ->> 'variant_id')::uuid and product_id = pr.id;
      if not found then raise exception 'invalid_variant'; end if;
    end if;
    if vr.id is null and exists (select 1 from public.product_variants where product_id = pr.id) then
      raise exception 'variant_required';
    end if;

    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids
      from jsonb_array_elements_text(coalesce(it -> 'option_ids', '[]'::jsonb)) x;
    -- required groups with no choice get their default option
    select coalesce(array_agg(distinct i), '{}') into v_ids from (
      select unnest(v_ids) as i
      union
      select o.id from public.option_groups g join public.product_options o on o.group_id = g.id and o.is_default
       where g.product_id = pr.id and g.is_required
         and not exists (select 1 from public.product_options o2 where o2.group_id = g.id and o2.id = any (v_ids))
    ) d;
    if (select count(*) from public.product_options o join public.option_groups g on g.id = o.group_id
         where g.product_id = pr.id and o.is_available and o.id = any (v_ids)) <> cardinality(v_ids) then
      raise exception 'invalid_option';
    end if;
    if exists (select 1 from public.option_groups g join public.product_options o on o.group_id = g.id
                where g.product_id = pr.id and g.selection = 'single' and o.id = any (v_ids)
                group by g.id having count(*) > 1) then
      raise exception 'option_conflict';
    end if;
    if exists (select 1 from public.option_groups g where g.product_id = pr.id and g.is_required
                and not exists (select 1 from public.product_options o where o.group_id = g.id and o.id = any (v_ids))) then
      raise exception 'option_required';
    end if;

    if exists (select 1 from public.inventory where product_id = pr.id and track_stock) then
      update public.inventory set quantity = quantity - v_qty where product_id = pr.id and quantity >= v_qty;
      if not found then raise exception 'out_of_stock'; end if;
    end if;

    v_unit := pr.base_price + coalesce(vr.price_delta, 0)
              + coalesce((select sum(price_delta) from public.product_options where id = any (v_ids)), 0);
    insert into public.order_items (order_id, product_id, product_name_en, product_name_ar, variant_name_en, variant_name_ar, unit_price, quantity)
    values (v_order, pr.id, pr.name_en, pr.name_ar, vr.name_en, vr.name_ar, v_unit, v_qty)
    returning id into v_item;
    insert into public.order_item_options (order_item_id, option_id, group_name_en, group_name_ar, name_en, name_ar, price_delta)
    select v_item, o.id, g.name_en, g.name_ar, o.name_en, o.name_ar, o.price_delta
      from public.product_options o join public.option_groups g on g.id = o.group_id where o.id = any (v_ids);
    v_sub := v_sub + v_unit * v_qty;
  end loop;

  if v_type = 'delivery' and v_sub < coalesce((v_set ->> 'min_order')::numeric, 0) then
    raise exception 'delivery_min_order';
  end if;

  if nullif(btrim(coalesce(payload ->> 'discount_code', '')), '') is not null then
    select d.discount_id, d.amount into v_did, v_disc from public.discount_for(payload ->> 'discount_code', v_sub) d;
    update public.discount_codes set used_count = used_count + 1
     where id = v_did and (max_uses is null or used_count < max_uses);
    if not found then raise exception 'invalid_discount'; end if;
  end if;

  select value into s from public.store_settings where key = 'tax';
  v_rate := coalesce((s ->> 'rate')::numeric, 0);
  v_incl := coalesce((s ->> 'inclusive')::boolean, true);
  v_base := greatest(v_sub - v_disc, 0);
  v_tax  := case when v_incl then round(v_base - v_base / (1 + v_rate), 3) else round(v_base * v_rate, 3) end;
  v_total := v_base + v_fee + case when v_incl then 0 else v_tax end;

  update public.orders set subtotal = v_sub, discount_total = v_disc, delivery_fee = v_fee,
         tax_total = v_tax, total = v_total, discount_code_id = v_did
   where id = v_order;
  insert into public.payments (order_id, method, provider, amount)
  values (v_order, v_method, case when v_method = 'cash' then 'cash' end, v_total);

  return jsonb_build_object('reference', v_ref, 'status', 'new', 'total', v_total, 'currency', 'JOD');
end $$;

-- Order tracking for guests: needs the reference AND the phone used on the order.
create function public.track_order(p_reference text, p_phone text)
returns table (reference text, status public.order_status, order_type public.order_type, total numeric,
               currency char(3), created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.reference, o.status, o.order_type, o.total, o.currency, o.created_at, o.updated_at
    from public.orders o
   where o.reference = upper(btrim(p_reference))
     and o.customer_phone = regexp_replace(btrim(p_phone), '[ ()-]', '', 'g')
$$;

-- Staff view of products that need restocking.
create view public.low_stock with (security_invoker = true) as
select p.id as product_id, p.name_en, p.name_ar, i.quantity, i.low_stock_threshold
  from public.inventory i join public.products p on p.id = i.product_id
 where i.track_stock and i.quantity <= i.low_stock_threshold;

-- ============ Row Level Security ============
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Admins can do everything on these tables.
do $$ declare t text; begin
  foreach t in array array['categories', 'products', 'product_variants', 'option_groups', 'product_options',
                           'store_settings', 'discount_codes', 'inventory', 'user_roles'] loop
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Public menu. Inactive categories hide their products, and so on down the chain.
create policy read_active  on public.categories       for select to anon, authenticated using (is_active);
create policy read_visible on public.products         for select to anon, authenticated using (exists (select 1 from public.categories c where c.id = category_id));
create policy read_visible on public.product_variants for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id));
create policy read_visible on public.option_groups    for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id));
create policy read_visible on public.product_options  for select to anon, authenticated using (exists (select 1 from public.option_groups g where g.id = group_id));
create policy read_public  on public.store_settings   for select to anon, authenticated using (is_public);

-- Accounts. Customers see and edit only their own rows.
create policy own_read     on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy own_read     on public.profiles   for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy own_update   on public.profiles   for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_or_staff on public.customers  for select to authenticated using (user_id = (select auth.uid()) or public.is_staff());
create policy own_update   on public.customers  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_all      on public.addresses  for all to authenticated
  using      (exists (select 1 from public.customers c where c.id = customer_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.customers c where c.id = customer_id and c.user_id = (select auth.uid())));
create policy staff_read   on public.addresses  for select to authenticated using (public.is_staff());

-- Orders. Customers read their own; staff read all and may change the status only. Nobody inserts directly.
create policy own_or_staff on public.orders for select to authenticated using (user_id = (select auth.uid()) or public.is_staff());
create policy staff_update on public.orders for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy via_order    on public.order_items          for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy via_item     on public.order_item_options   for select to authenticated using (exists (select 1 from public.order_items i where i.id = order_item_id));
create policy via_order    on public.order_status_history for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy via_order    on public.payments             for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
-- Staff may mark cash payments only. Online payments are changed by the backend webhook (service role).
create policy staff_cash   on public.payments for update to authenticated
  using (public.is_staff() and method = 'cash') with check (public.is_staff() and method = 'cash');
create policy staff_read   on public.order_notes for select to authenticated using (public.is_staff());
create policy staff_write  on public.order_notes for insert to authenticated with check (public.is_staff() and author_id = (select auth.uid()));
create policy staff_read   on public.inventory   for select to authenticated using (public.is_staff());
create policy staff_update on public.inventory   for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- ============ Privileges (an allowlist, so RLS is not the only wall) ============
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
-- Tables added later get Supabase's default grants again. Re-run these revokes after adding any.

grant select on public.categories, public.products, public.product_variants, public.option_groups,
                public.product_options, public.store_settings to anon, authenticated;
grant select on public.user_roles, public.discount_codes, public.inventory, public.low_stock, public.profiles,
                public.customers, public.addresses, public.orders, public.order_items, public.order_item_options,
                public.order_status_history, public.order_notes, public.payments to authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants, public.option_groups,
                public.product_options, public.store_settings, public.discount_codes, public.inventory,
                public.user_roles to authenticated;                       -- admin only, enforced by RLS
grant insert, update, delete on public.addresses to authenticated;
grant insert on public.order_notes to authenticated;
grant update (full_name, phone, preferred_language) on public.profiles  to authenticated;
grant update (full_name, email)                     on public.customers to authenticated;
grant update (status) on public.orders   to authenticated;
grant update (status) on public.payments to authenticated;

grant execute on function public.place_order(jsonb), public.track_order(text, text),
                          public.discount_for(text, numeric) to anon, authenticated;
grant execute on function public.is_admin(), public.is_staff() to authenticated;

-- ============ Storage and realtime ============
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
create policy product_images_read   on storage.objects for select using (bucket_id = 'product-images');
create policy product_images_insert on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin()) with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_delete on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- ============ First admin (no password in this file) ============
-- 1. Create the account normally (Supabase dashboard > Authentication > Add user).
-- 2. Run this once in the SQL editor, with your own email:
--    insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = 'you@example.com';