// The page a customer lands on once the order is placed: a thank-you, the full receipt,
// where the order stands, and the WhatsApp step that confirms it with the shop.
import { $, el, money, cart, chrome, motionKit, breathe, offerName } from "./shop.js?v=100";

const SHOP_WHATSAPP = "201151446372";
const id = new URLSearchParams(location.search).get("id");
let order = null;
try { order = (JSON.parse(localStorage.getItem("ova-orders")) || []).find((o) => o.id === id) || null; } catch { /* storage blocked */ }

chrome({ isStuck: () => true });
await breathe();

if (!order) {
  $(".rc-hero").hidden = true; $(".rc-track").hidden = true; $(".rc-paper").hidden = true;
  $("#rcMissing").hidden = false;
} else {
  cart.clear(); // the order is placed: the bag starts empty again

  const at = new Date(order.at);
  const day = (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const near = ["Cairo", "Giza"].includes(order.customer.city);
  const eta = (n) => { const d = new Date(at); d.setDate(d.getDate() + n); return day(d); };

  $("#rcName").textContent = order.customer.name.split(" ")[0];
  $("#rcPlaced").textContent = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  $("#rcEta").textContent = near ? `${eta(1)} – ${eta(2)}` : `${eta(2)} – ${eta(4)}`;
  $("#rcId").textContent = order.id;
  $("#rcDate").textContent = at.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  $("#rcItems").append(...order.items.map((it) => el("li", {},
    el("span", { className: "rc-item__img" }, el("img", { src: `assets/cut/${it.id}.webp?v=15`, alt: "", loading: "lazy" })),
    el("div", {}, el("b", { textContent: it.name }), el("span", { textContent: `${it.ml ? it.ml + (it.set ? " pieces · " : it.box ? " ml · with box · " : " ml · ") : ""}${money(it.price)} × ${it.qty}` })),
    el("strong", { textContent: money(it.price * it.qty) }))));

  const row = (k, v, cls = "") => el("div", { className: cls }, el("dt", { textContent: k }), el("dd", { textContent: v }));
  $("#rcSum").append(
    row(`Subtotal (${order.items.reduce((n, i) => n + i.qty, 0)} items)`, money(order.totals.gross)),
    order.totals.gift ? row(`${offerName()} gift`, `− ${money(order.totals.gift)}`, "is-gift") : "",
    order.totals.coupon ? row("Discount code", `− ${money(order.totals.coupon)}`, "is-gift") : "",
    row("Delivery", order.totals.shipping ? money(order.totals.shipping) : "Confirmed on WhatsApp"),
    row("Total", money(order.totals.total), "is-total"));

  const c = order.customer;
  $("#rcShip").append(el("b", { textContent: c.name }), el("br"), `+20 ${c.phone}`, el("br"), `${c.address}, ${c.area}, ${c.city}`,
    ...(c.notes ? [el("br"), el("em", { textContent: c.notes })] : []));
  $("#rcPay").append(el("b", { textContent: order.payment.method }), el("br"),
    order.payment.from ? `Sent from ${order.payment.from}` : "Pay the courier when your order arrives");
  const ex = order.extras || {};
  const extras = [ex.gift ? "Gift wrapped" : null, ex.note ? `Note: ${ex.note}` : null, ex.code ? `Code: ${ex.code}` : null].filter(Boolean);
  if (extras.length) { $("#rcExtrasBox").hidden = false; $("#rcExtras").textContent = extras.join(" · "); }

  $("#rcWa").href = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(order.text)}`;
  $("#rcPrint").addEventListener("click", () => print());
}

const kit = motionKit();
if (kit && order) {
  const { gsap } = kit;
  gsap.timeline()
    .from(".rc-seal", { scale: 0, rotate: -90, duration: 1, ease: "back.out(1.7)" })
    .from(".rc-hero > *:not(.rc-seal)", { y: 24, opacity: 0, stagger: .08, duration: .9, ease: "expo.out" }, "-=.5")
    .from(".rc-track li", { y: 20, opacity: 0, stagger: .08, duration: .8, ease: "expo.out" }, "-=.6")
    .from(".rc-paper", { y: 60, opacity: 0, duration: 1.2, ease: "expo.out" }, "-=.6")
    .from(".rc-items li", { x: -20, opacity: 0, stagger: .06, duration: .7, ease: "expo.out" }, "-=.8");
}
