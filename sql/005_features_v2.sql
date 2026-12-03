-- COFFEECUP database changes, round 2. Run after 004_tracking_payment.sql. Safe to run more than once.
--   1. Order settings (pause orders, preparation time) enforced inside place_order.
--   2. Saved addresses for signed-in customers (addresses.user_id).
--   3. Newsletter: unsubscribe token, unsubscribe function, admin can remove subscribers.
--   4. Product image bucket: 2 MB limit and image types only, enforced by Storage itself.

-- ============ 1. Order settings ============
insert into public.store_settings (key, value, is_public) values
  ('orders', '{"accepting": true, "prep_minutes": 15, "paused_message_en": "", "paused_message_ar": ""}', true),
  ('story',  '{"title_en": "", "title_ar": "", "body_en": "", "body_ar": ""}', true)
on conflict (key) do nothing;

create or replace function public.place_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := (select auth.uid());
  v_name  text := btrim(coalesce(payload #>> '{customer,name}', ''));
  v_phone text := regexp_replace(btrim(coalesce(payload #>> '{customer,phone}', '')), '[ ()-]', '', 'g');
  v_addr  text := nullif(btrim(coalesce(payload ->> 'address', '')), '');
  v_type  public.order_type;
  v_method public.payment_method;
  v_cust uuid; v_order uuid; v_ref text; v_item uuid; v_did uuid;
  v_set jsonb; s jsonb; v_ord jsonb;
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

  -- The store can stop taking orders from the dashboard (settings key "orders").
  select value into v_ord from public.store_settings where key = 'orders';
  if not coalesce((v_ord ->> 'accepting')::boolean, true) then raise exception 'orders_paused'; end if;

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

  return jsonb_build_object('reference', v_ref, 'status', 'new', 'total', v_total, 'currency', 'JOD',
                            'prep_minutes', coalesce((v_ord ->> 'prep_minutes')::int, 0));
end $$;

-- ============ 2. Saved addresses ============
-- An address belongs to a signed-in account. Linking by phone would let anyone who types a stranger's
-- phone number read that stranger's addresses, so ownership is user_id only.
alter table public.addresses add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.addresses alter column customer_id drop not null;
update public.addresses a set user_id = c.user_id from public.customers c where c.id = a.customer_id and a.user_id is null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'addresses_owner') then
    alter table public.addresses add constraint addresses_owner check (user_id is not null or customer_id is not null);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'addresses_line1_len') then
    alter table public.addresses add constraint addresses_line1_len check (length(btrim(line1)) between 3 and 300);
  end if;
end $$;
create index if not exists addresses_user_id_idx on public.addresses (user_id);

drop policy if exists own_all on public.addresses;
create policy own_all on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Makes one address the default and clears the others, in one statement.
create or replace function public.set_default_address(p_id uuid) returns void
language sql security invoker set search_path = '' as $$
  update public.addresses set is_default = (id = p_id) where user_id = (select auth.uid());
$$;
revoke execute on function public.set_default_address(uuid) from public, anon, authenticated;
grant  execute on function public.set_default_address(uuid) to authenticated;

-- ============ 3. Newsletter ============
alter table public.newsletter_subscribers add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
alter table public.newsletter_subscribers add column if not exists unsubscribed_at timestamptz;
create unique index if not exists newsletter_token on public.newsletter_subscribers (unsubscribe_token);

create or replace function public.subscribe_newsletter(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(p_email, '')));
begin
  if length(e) > 254 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  insert into public.newsletter_subscribers (email) values (e) on conflict do nothing;
  update public.newsletter_subscribers set unsubscribed_at = null where lower(email) = e and unsubscribed_at is not null;
end $$;

-- The link in every email carries the token. Returns true if someone was unsubscribed now.
create or replace function public.unsubscribe_newsletter(p_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.newsletter_subscribers set unsubscribed_at = now() where unsubscribe_token = p_token and unsubscribed_at is null;
  return found;
end $$;
revoke execute on function public.unsubscribe_newsletter(uuid) from public, anon, authenticated;
grant  execute on function public.unsubscribe_newsletter(uuid) to anon, authenticated;

drop policy if exists admin_delete on public.newsletter_subscribers;
create policy admin_delete on public.newsletter_subscribers for delete to authenticated using (public.is_admin());
grant delete on public.newsletter_subscribers to authenticated;

-- ============ 4. Product image bucket ============
update storage.buckets set file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'product-images';
