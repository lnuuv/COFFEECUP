-- COFFEECUP database additions. Run after 001_schema.sql and 002_seed.sql.

-- ============ Newsletter ============
-- Visitors cannot read this table. They can only call subscribe_newsletter(); only admins can read it.
create table public.newsletter_subscribers (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  created_at timestamptz not null default now()
);
create unique index newsletter_email on public.newsletter_subscribers (lower(email));
alter table public.newsletter_subscribers enable row level security;
create policy admin_read on public.newsletter_subscribers for select to authenticated using (public.is_admin());
revoke all on public.newsletter_subscribers from anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;

create function public.subscribe_newsletter(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(p_email, '')));
begin
  if length(e) > 254 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  insert into public.newsletter_subscribers (email) values (e) on conflict do nothing;
end $$;

-- ============ Best sellers (counts only, no customer data leaves the database) ============
create function public.best_sellers(p_limit int default 4)
returns table (product_id uuid, qty bigint)
language sql stable security definer set search_path = '' as $$
  select i.product_id, sum(i.quantity)::bigint
    from public.order_items i join public.orders o on o.id = i.order_id
   where o.status <> 'cancelled' and i.product_id is not null
   group by i.product_id
   order by sum(i.quantity) desc
   limit least(greatest(coalesce(p_limit, 4), 1), 12)
$$;

revoke execute on function public.subscribe_newsletter(text), public.best_sellers(int) from public, anon, authenticated;
grant  execute on function public.subscribe_newsletter(text), public.best_sellers(int) to anon, authenticated;

-- ============ Demo orders (every row is marked is_demo = true) ============
-- Fictional customers and 30 orders over the last 14 days, so the dashboard has something to show.
-- The status mix is fixed (not random), so the dashboard always shows completed, cancelled and open orders.
-- To remove them later: delete from public.orders where is_demo; delete from public.customers where is_demo;
do $$
declare c uuid; o uuid; i int; k int; p record; sub numeric; st public.order_status;
begin
  if exists (select 1 from public.orders where is_demo) then return; end if;
  for i in 1..8 loop
    insert into public.customers (full_name, phone, is_demo)
    values ('Demo Customer ' || i, '+9627000000' || lpad(i::text, 2, '0'), true) on conflict (phone) do nothing;
  end loop;
  for i in 1..30 loop
    select id into c from public.customers where is_demo order by random() limit 1;
    st := (array['completed','completed','completed','completed','cancelled','new','confirmed','preparing','ready'])[1 + (i % 9)]::public.order_status;
    insert into public.orders (customer_id, customer_name, customer_phone, order_type, status, is_demo, created_at, notes)
    select c, full_name, phone, 'pickup', st, true, now() - ((random() * 14) || ' days')::interval, 'DEMO ORDER'
      from public.customers where id = c
    returning id into o;
    for k in 1..(1 + floor(random() * 3)::int) loop
      select id, name_en, name_ar, base_price into p from public.products where is_available order by random() limit 1;
      insert into public.order_items (order_id, product_id, product_name_en, product_name_ar, unit_price, quantity)
      values (o, p.id, p.name_en, p.name_ar, p.base_price, 1 + floor(random() * 2)::int);
    end loop;
    select coalesce(sum(line_total), 0) into sub from public.order_items where order_id = o;
    update public.orders set subtotal = sub, total = sub, tax_total = round(sub - sub / 1.16, 3) where id = o;
    insert into public.payments (order_id, method, provider, status, amount, paid_at)
    values (o, 'cash', 'cash', case when st = 'completed' then 'paid' else 'pending' end::public.payment_status, sub,
            case when st = 'completed' then now() end);
  end loop;
end $$;