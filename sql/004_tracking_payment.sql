-- COFFEECUP database change. Run after 003_features.sql.
-- Order tracking now also returns the payment method and payment status, so a customer can see
-- whether an online payment has been confirmed. The status comes from the payments table,
-- which only the backend webhook (or staff, for cash) can change.

-- "if exists" makes this safe to run again, even if the function was already dropped by an earlier attempt.
drop function if exists public.track_order(text, text);

create function public.track_order(p_reference text, p_phone text)
returns table (reference text, status public.order_status, order_type public.order_type, total numeric,
               currency char(3), created_at timestamptz, updated_at timestamptz,
               payment_method public.payment_method, payment_status public.payment_status)
language sql stable security definer set search_path = '' as $$
  select o.reference, o.status, o.order_type, o.total, o.currency, o.created_at, o.updated_at, p.method, p.status
    from public.orders o
    left join lateral (select method, status from public.payments where order_id = o.id order by created_at limit 1) p on true
   where o.reference = upper(btrim(p_reference))
     and o.customer_phone = regexp_replace(btrim(p_phone), '[ ()-]', '', 'g')
$$;

revoke execute on function public.track_order(text, text) from public, anon, authenticated;
grant  execute on function public.track_order(text, text) to anon, authenticated;