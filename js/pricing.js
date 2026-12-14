// Prices, sales and the "buy N get M" offer: one set of rules, used by the shop in the browser
// and again by the order server, so what the customer sees is what the order records.

// a size's selling price after the biggest sale that applies to it (size, product or whole site)
export function salePct(product, size, site) {
  const siteOn = site?.on ? Number(site.pct) || 0 : 0;
  return Math.max(Number(size?.sale) || 0, Number(product?.sale) || 0, siteOn);
}
export const finalPrice = (price, pct) => Math.round(price * (100 - Math.min(95, Math.max(0, pct))) / 100);

// delivery to any governorate, added once per order
export const SHIPPING = 80;

// in every group of buy + get bottles, the cheapest `get` are free
export function offerTotals(units, offer) {
  // units: [{ key, price }]
  const on = offer?.on !== false;
  const buy = Math.max(1, Number(offer?.buy) || 2), get = Math.max(1, Number(offer?.get) || 1), group = buy + get;
  const sorted = units.filter((u) => !u.skip).sort((a, b) => b.price - a.price);
  const freeBy = {};
  let free = 0;
  if (on) sorted.forEach((u, i) => { if (i % group >= buy) { freeBy[u.key] = (freeBy[u.key] || 0) + 1; free += u.price; } });
  const gross = units.reduce((s, u) => s + u.price, 0);
  return { gross, free, total: gross - free, count: sorted.length, freeBy, buy, get, on };
}

// a coupon on what is left after the offer
export function couponOff(coupon, total) {
  if (!coupon || !coupon.active) return 0;
  if (coupon.min_total && total < coupon.min_total) return 0;
  const off = coupon.pct ? Math.round(total * coupon.pct / 100) : Number(coupon.amount) || 0;
  return Math.min(total, off);
}
