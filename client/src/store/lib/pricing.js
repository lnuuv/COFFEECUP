// Prices shown in the cart are a preview. The database recalculates every price when the order is placed.
export const chosen = (g, o) => g.o.filter((x) => [].concat(o[g.k] || []).includes(x.id));
export const unitPrice = (p, o) =>
  p.p + ((p.sz.find((v) => v.id === o.size) || {}).d || 0) + p.gr.reduce((t, g) => t + chosen(g, o).reduce((u, x) => u + x.d, 0), 0);
export const linePrice = (p, item) => unitPrice(p, item.o) * item.q;

export const optionSummary = (p, o, pick) =>
  [(p.sz.find((v) => v.id === o.size) || {}).n, ...p.gr.flatMap((g) => chosen(g, o).map((x) => x.n))].filter(Boolean).map(pick).join(' · ');

// What the "place_order" function expects: ids and quantities only.
export const toOrderItems = (cart) => cart.map((i) => ({
  product_id: i.id,
  variant_id: i.o.size || null,
  quantity: i.q,
  option_ids: Object.entries(i.o).filter(([k]) => k !== 'size').flatMap(([, x]) => x).filter(Boolean),
}));
