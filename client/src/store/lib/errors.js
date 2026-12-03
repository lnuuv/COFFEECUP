// Database error codes (raised by place_order and friends) -> the message key shown to the customer.
export function orderErrorKey(code) {
  if (code === 'invalid_phone') return 'ePh';
  if (code === 'delivery_min_order') return 'dMin';
  if (code === 'invalid_discount') return 'noDisc';
  if (code === 'discount_min_order') return 'discMin';
  if (code === 'orders_paused') return 'paused';
  if (code === 'order_type_unavailable') return 'typeOff';
  if (/^(product_unavailable|out_of_stock|invalid_option|option_required|option_conflict|invalid_variant|variant_required)$/.test(code)) return 'itemGone';
  return 'fail';
}
