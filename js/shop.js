// Shared by every page: catalog, product cards, the cart drawer, banner, navbar and search.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k != null));
  return node;
};
// hand the browser back control, so start-up runs as short steps instead of one long freeze
export const breathe = () => new Promise((r) => setTimeout(r, 0));
export const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const phone = matchMedia("(max-width: 700px)").matches;
const NUM = new Intl.NumberFormat("en-US"); // toLocaleString builds a new formatter on every call
export const money = (n) => `${NUM.format(Math.round(n))} EGP`;
export const photo = (p) => p.image || `assets/products/${p.id}.webp?v=15`;
export const thumb = (p) => p.image || `assets/thumbs/${p.id}.webp?v=15`;
import { salePct, finalPrice, offerTotals, SHIPPING } from "./pricing.js?v=3";
export { SHIPPING };

// the live catalog from the dashboard (cached at the edge for a minute); the static copy if the server is unreachable
async function loadStore() {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch("/api/store", { signal: ctl.signal });
    clearTimeout(t);
    if (r.ok) return { ...(await r.json()), live: true };
  } catch { /* offline or no database yet */ }
  const d = await fetch("assets/catalog.json").then((r) => r.json());
  for (const p of d.products) p.sizes = [{ ml: p.ml || Number(/(\d+)\s*ml/i.exec(p.name)?.[1]) || 100, price: p.price, stock: null, sale: 0 }];
  return { ...d, placements: {}, settings: {}, live: false };
}
const data = await loadStore();
for (const p of data.products) if (p.pieces) p.sizes?.sort((a, b) => b.ml - a.ml); // a gift set opens on its fullest option
export const { brands, products } = data;
export const live = data.live;
// categories from the dashboard: the four main ones (by audience and kind of house) plus your own collections
export const categories = data.categories || [];
const BUILT_IN = { men: (p) => p.gender !== "women", women: (p) => p.gender !== "men", designer: (p) => p.origin === "designer", east: (p) => p.origin === "east", all: () => true };
export const catOf = (key) => categories.find((c) => c.key === key);
export const inCategory = (p, key) => !!(BUILT_IN[key]?.(p) || catOf(key)?.items?.includes(p.id));
export const settings = { offer: { on: true, buy: 2, get: 1 }, sale: { on: false, pct: 0 }, ...Object.fromEntries(Object.entries(data.settings || {}).filter(([, v]) => v)) };
export const offer = settings.offer;
export const offerOn = offer.on !== false;
export const group = (Number(offer.buy) || 2) + (Number(offer.get) || 1);
// "Buy 2 get 1": the words of the offer, wherever they appear
export const offerName = (comma = "") => `Buy ${offer.buy}${comma} get ${offer.get}`;

// a size of a product, its price after any sale, and how many are left (null: not known)
// the sizes the dashboard has on, as small boxes under the name
// a gift set's options are counted in pieces, a perfume's in ml
export const sizeLabel = (p, ml, box) => (p?.pieces ? `${ml} pieces` : `${ml} ml${p?.box ? (box ? " · With box" : " · Without box") : ""}`);
export const mlChips = (p) => el("div", { className: "ml-chips" }, ...(p.pieces ? [el("span", { textContent: "Gift set" })] : []), ...(p.sizes || []).map((z) => el("span", { textContent: p.pieces ? `${z.ml} pieces` : `${z.ml} ml` })));
export const sizeOf = (p, ml) => p.sizes?.find((z) => z.ml === ml) || p.sizes?.[0] || { ml: 100, price: p.price, stock: null, sale: 0 };
export function priceOf(p, ml) {
  const z = sizeOf(p, ml), pct = salePct(p, z, settings.sale), now = finalPrice(z.price, pct);
  if (!pct && p.was > now) return { now, was: p.was, pct: Math.round((1 - now / p.was) * 100), ml: z.ml, stock: z.stock }; // a set with its own "was" price
  return { now, was: pct ? z.price : null, pct, ml: z.ml, stock: z.stock };
}
export const stockOf = (p, ml) => sizeOf(p, ml).stock;
export const soldOut = (p, ml) => { const s = ml == null ? p.sizes?.reduce((n, z) => (z.stock == null || n == null ? null : n + z.stock), 0) : stockOf(p, ml); return s !== null && s !== undefined && s <= 0; };
// a price as shown: the sale price in red with the old one crossed out
export function priceTag(p, ml, className = "price") {
  const pr = priceOf(p, ml);
  return pr.was ? el("span", { className: `${className} is-sale` }, el("ins", { textContent: money(pr.now) }), " ", el("s", { textContent: money(pr.was) })) : el("span", { className, textContent: money(pr.now) });
}
// the order the owner arranged in the dashboard, then the rest as they come
export function ordered(list, key) {
  const pos = data.placements?.[key];
  if (!pos?.length) return list;
  const at = new Map(pos.map((id, i) => [id, i]));
  return [...list].sort((a, b) => (at.get(a.id) ?? 1e6 + list.indexOf(a)) - (at.get(b.id) ?? 1e6 + list.indexOf(b)));
}
export const brandOf = Object.fromEntries(brands.map((b) => [b.key, b]));
const byId = Object.fromEntries(products.map((p) => [p.id, p]));

// A brand mark: the real logo as a mask, or the name set in type when we have no logo
export function logo(b, className = "logo") {
  if (!b.logo) return el("span", { className: `${className} ${className}--type`, textContent: b.title });
  const mark = el("span", { className, role: "img", ariaLabel: b.title });
  mark.style.setProperty("--src", `url("${new URL(b.logo, location.href).href}")`);
  mark.style.setProperty("--ratio", b.ratio);
  return mark;
}

// ---------- product card ----------
export function card(p) {
  const notes = el("ul", { className: "card__notes" }, ...p.notes.map((n, i) => {
    const li = el("li", { textContent: n });
    li.style.setProperty("--i", i);
    return li;
  }));
  const body = el("div", { className: "card__body" },
    el("span", { className: "card__fill" }),
    el("span", { className: "card__arch" }, el("img", { src: thumb(p), alt: p.name, loading: "lazy", decoding: "async", draggable: false, width: 380, height: 380 })),
    offerOn && !p.pieces ? el("span", { className: "ribbon", textContent: offerName() }) : p.pieces ? el("span", { className: "ribbon", textContent: "Gift set" }) : null,
    priceOf(p).pct ? el("span", { className: "card__sale", textContent: `−${priceOf(p).pct}%` }) : null,
    p.isNew ? el("span", { className: "card__tag", textContent: "New" }) : null,
    notes,
    el("span", { className: "card__glare" }));
  const out = soldOut(p, sizeOf(p).ml);
  const add = el("button", { className: "add" + (out ? " is-out" : ""), type: "button", textContent: out ? "Out of stock" : "Add to bag", ariaLabel: out ? `${p.name} is out of stock` : `Add ${p.name} to bag`, disabled: out });
  add.addEventListener("click", () => cart.add(p.id, $("img", body)));
  const item = el("li", { className: "card", id: `p-${p.id}` }, body, el("div", { className: "card__info" },
    el("div", {}, el("small", { className: "card__brand", textContent: brandOf[p.brand].title }), el("h3", {}, el("a", { href: `product.html?id=${p.id}`, textContent: p.name })), mlChips(p), el("p", {}, priceTag(p))), add));
  // the picture opens the product, unless a row was being dragged
  body.addEventListener("click", () => { if (!body.closest(".is-dragging")) location.href = `product.html?id=${p.id}`; });
  wire(item);
  return item;
}

// tilt and light follow the pointer; a touch lights the card
function wire(item) {
  return; // product cards stay still everywhere
  const body = $(".card__body", item);
  const aim = (e) => {
    const r = body.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    body.style.setProperty("--mx", `${x * 100}%`);
    body.style.setProperty("--my", `${y * 100}%`);
    if (fine) {
      body.style.setProperty("--ry", `${(x - .5) * 12}deg`);
      body.style.setProperty("--rx", `${(.5 - y) * 10}deg`);
    }
  };
  body.addEventListener("pointerenter", (e) => { aim(e); item.classList.add("is-on"); });
  body.addEventListener("pointermove", aim);
  body.addEventListener("pointerdown", (e) => {
    aim(e);
    if (e.pointerType !== "mouse") for (const other of $$(".card.is-on")) if (other !== item) other.classList.remove("is-on");
    item.classList.add("is-on");
  });
  body.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    item.classList.remove("is-on");
    body.style.removeProperty("--rx");
    body.style.removeProperty("--ry");
  });
}

// a horizontal row of cards: progress bar, mouse drag, and on phones the middle card lights up
export function rail(list) {
  const bar = el("div", { className: "rail-bar", ariaHidden: "true" }, el("i"));
  list.after(bar);
  const paint = () => {
    const share = Math.min(1, list.clientWidth / list.scrollWidth);
    bar.hidden = share >= .99;
    $("i", bar).style.width = `${share * 100}%`;
    $("i", bar).style.transform = `translateX(${(list.scrollLeft / list.clientWidth) * 100}%)`;
  };
  list.addEventListener("scroll", paint, { passive: true });
  addEventListener("resize", paint);
  requestAnimationFrame(paint);
  let from = null, moved = false;
  list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.target.closest("button")) { from = e.clientX + list.scrollLeft; moved = false; } });
  addEventListener("pointermove", (e) => {
    if (from === null) return;
    moved ||= Math.abs(from - list.scrollLeft - e.clientX) > 6;
    if (moved) { list.classList.add("is-dragging"); list.scrollLeft = from - e.clientX; }
  });
  addEventListener("pointerup", () => { from = null; list.classList.remove("is-dragging"); });
  list.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  if (!fine) {
    const middle = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-on", entry.isIntersecting);
    }, { root: list, rootMargin: "0px -42% 0px -42%" });
    for (const item of $$(".card", list)) middle.observe(item);
  }
}

// the wording of the offer wherever a running count is shown
export function offerLine(n, free) {
  if (!offerOn) return [];
  const buy = Number(offer.buy), get = Number(offer.get), at = n % group;
  if (free && at === 0) return ["Your gift is unlocked: ", el("strong", { textContent: money(free) }), " off"];
  if (at >= buy) { const more = group - at; return [`You reached ${buy} perfumes. `, el("strong", { textContent: `Add ${more} more` }), more === 1 ? ", it is our gift" : ", they are our gift"]; }
  const need = buy - at;
  return ["Add ", el("strong", { textContent: `${need} ${need === 1 ? "perfume" : "perfumes"}` }), ` to get ${get === 1 ? "a gift perfume" : `${get} gift perfumes`}`];
}
// how far along the current group of the offer the bag is, 0 to 1
export const offerProgress = (n) => (n && n % group === 0 ? 1 : Math.min(1, (n % group) / Number(offer.buy)));

// ---------- cart, built like oud-shop's drawer ----------
const ICON = {
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-4-6-1s4 1 6 1zm0 0c2-4 6-4 6-1s-4 1-6 1z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
};
const svg = (name) => { const s = el("span", { className: "ico" }); s.innerHTML = ICON[name]; return s; };

// bottle size in ml: from the name (200ml, 40ml...), 100 when the name has none
export const mlOf = (p) => p?.sizes?.[0]?.ml || p?.ml || Number(/(\d+)\s*ml/i.exec(p?.name || "")?.[1]) || 100;

export const cart = (() => {
  let state = { lines: [], note: "", gift: false, code: "" };
  try { state = { ...state, ...JSON.parse(localStorage.getItem("ova-cart")) }; } catch { /* first visit or storage blocked */ }
  state.lines = state.lines.filter((l) => byId[l.id]);
  for (const l of state.lines) l.ml ||= sizeOf(byId[l.id]).ml;
  for (const l of state.lines) l.box = !!l.box && !!byId[l.id]?.box && !byId[l.id]?.pieces;
  const keyOf = (l) => `${l.id}:${l.ml}:${l.box ? 1 : 0}`;
  // stock is per size, shared by the boxed and unboxed lines of that size
  const others = (l) => state.lines.filter((x) => x !== l && x.id === l.id && x.ml === l.ml).reduce((n, x) => n + x.qty, 0);
  const left = (l) => { const s = stockOf(byId[l.id], l.ml); return s === null || s === undefined ? null : s - others(l); }; // null when not known
  const linePrice = (l) => { const pr = priceOf(byId[l.id], l.ml), extra = l.box ? byId[l.id].boxPrice || 0 : 0; return { ...pr, now: pr.now + extra, was: pr.was ? pr.was + extra : null }; };
  const save = () => { try { localStorage.setItem("ova-cart", JSON.stringify(state)); } catch { /* storage blocked */ } };
  const units = () => state.lines.reduce((n, l) => n + l.qty, 0);
  // the offer: in every group of buy + get bottles, the cheapest are free (the same rules the order server uses)
  const totals = () => offerTotals(state.lines.flatMap((l) => Array(l.qty).fill({ key: keyOf(l), price: linePrice(l).now, skip: !!byId[l.id]?.pieces })), offer);

  const drawer = el("dialog", { className: "cart", ariaLabel: "Your cart" });
  drawer.setAttribute("data-lenis-prevent", "");
  const close = el("button", { className: "cart__close", type: "button", ariaLabel: "Close" }, svg("close"));
  const offer = el("div", { className: "cart__offer" }, el("p"), el("div", { className: "cart__progress" }, el("i")));
  const list = el("ul", { className: "cart__items" });
  const empty = el("div", { className: "cart__empty" }, svg("bag"), el("p", { textContent: "Your cart is empty" }),
    el("a", { className: "cart__btn cart__btn--accent", href: "category.html?c=all", textContent: "Return to shop" }));
  const tools = el("div", { className: "cart__tools" });
  const recs = el("div", { className: "cart__recs" }, el("h4", { textContent: "You may also like" }), el("ul"));
  const freeLine = el("div", { className: "cart__row cart__row--free" }, el("span", { textContent: `${offerName()} free` }), el("span"));
  const shipLine = el("div", { className: "cart__row cart__row--ship" }, el("span", { textContent: "Delivery, any governorate" }), el("span", { textContent: money(SHIPPING) }));
  const subtotal = el("div", { className: "cart__row cart__row--total" }, el("h3", { textContent: "Total" }), el("span"));
  const toast = el("p", { className: "cart__toast", role: "status" });
  const checkout = el("button", { className: "cart__btn cart__btn--accent", type: "button", textContent: "Check out" });
  const view = el("button", { className: "cart__btn", type: "button", textContent: "View cart" });
  const bottom = el("div", { className: "cart__bottom" }, freeLine, shipLine, subtotal,
    el("p", { className: "cart__tax", textContent: `Delivery ${money(SHIPPING)} to every governorate` }), view, checkout, toast);
  const scroll = el("div", { className: "cart__scroll" }, offer, list, empty, tools, recs);
  drawer.append(el("div", { className: "cart__panel" },
    el("div", { className: "cart__head" }, el("h3", { textContent: "Your cart" }), close), scroll, bottom));

  // the three round tools open small sheets from the bottom, as on oud-shop
  const sheet = (key, icon, title, field, label) => {
    const panel = el("div", { className: "cart__sheet", inert: true }, el("label", { className: "cart__sheet-title", textContent: title }), field,
      el("div", { className: "cart__sheet-btns" },
        label ? el("button", { className: "cart__btn cart__btn--accent", type: "button", textContent: label, onclick: () => { commit(key, field); shut(panel); } }) : null,
        el("button", { className: "cart__btn", type: "button", textContent: "Close", onclick: () => shut(panel) })));
    const btn = el("button", { className: "cart__tool", type: "button", title, ariaLabel: title }, svg(icon));
    btn.addEventListener("click", () => { for (const s of $$(".cart__sheet", drawer)) shut(s); panel.classList.add("is-open"); panel.inert = false; });
    tools.append(btn);
    $(".cart__panel", drawer).append(panel);
    return field;
  };
  const shut = (panel) => { panel.classList.remove("is-open"); panel.inert = true; };
  const noteField = sheet("note", "note", "Add order note", el("textarea", { placeholder: "How can we help you?", rows: 4 }), "Save");
  const giftField = sheet("gift", "gift", "Add a gift wrap", el("label", { className: "cart__check" }, el("input", { type: "checkbox" }), " Wrap my order as a gift"), "Save");
  const codeField = sheet("code", "tag", "Add discount code", el("input", { type: "text", placeholder: "Enter discount code" }), "Apply");
  function commit(key, field) {
    if (key === "note") state.note = field.value.trim();
    if (key === "gift") state.gift = $("input", field).checked;
    if (key === "code") { state.code = field.value.trim(); say(state.code ? "Code saved, it is checked at checkout" : "Code removed"); }
    save();
    paint();
  }

  function say(text, bad) { toast.textContent = text; toast.classList.toggle("is-bad", !!bad); toast.classList.add("is-on"); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("is-on"), 2600); }
  for (const b of [checkout, view]) b.addEventListener("click", () => {
    if (b === checkout && api.blocked()) return say("Some bottles are out of stock or over what is left. Fix them to check out.", true);
    location.href = "checkout.html";
  });

  // never more than what is on the shelf: a red note says so
  function setQty(line, qty) {
    if (!line) return;
    const max = left(line);
    if (qty <= 0) state.lines = state.lines.filter((l) => l !== line);
    else if (max !== null && qty > max) { line.qty = Math.max(1, max); say(max <= 0 ? "This size is out of stock" : `Only ${max} left of this size`, true); }
    else line.qty = Math.min(20, qty);
    save();
    paint();
  }

  function row(line, freeUnits = 0) {
    const p = byId[line.id], max = left(line), out = max !== null && max <= 0, over = max !== null && line.qty > max;
    const input = el("input", { className: "qty__input", type: "number", min: 1, max: max ?? 20, value: line.qty, ariaLabel: `Quantity for ${p.name}` });
    input.addEventListener("change", () => setQty(line, Number(input.value) || 1));
    const minus = el("button", { className: "qty__btn", type: "button", ariaLabel: line.qty > 1 ? `Decrease quantity for ${p.name}` : `Remove ${p.name}` }, svg(line.qty > 1 ? "minus" : "trash"));
    minus.addEventListener("click", () => setQty(line, line.qty - 1));
    const plus = el("button", { className: "qty__btn", type: "button", ariaLabel: `Increase quantity for ${p.name}` }, svg("plus"));
    plus.addEventListener("click", () => setQty(line, line.qty + 1));
    const remove = el("button", { className: "cart__remove", type: "button", ariaLabel: `Remove ${p.name}` }, svg("trash"));
    remove.addEventListener("click", () => setQty(line, 0));
    const pr = linePrice(line);
    return el("li", { className: "cart__item" },
      el("a", { className: "cart__img", href: `product.html?id=${p.id}` }, el("img", { src: thumb(p), alt: "", loading: "lazy" })),
      el("div", { className: "cart__info" },
        el("a", { className: "cart__title", href: `product.html?id=${p.id}`, textContent: p.name }),
        el("p", { className: "cart__brand", textContent: brandOf[p.brand].title }),
        el("p", { className: "cart__ml", textContent: p.pieces ? `Gift set · ${line.ml} pieces` : `Size · ${line.ml || mlOf(p)} ml${p.box ? (line.box ? " · With box" : " · Without box") : ""}` }),
        el("p", { className: "cart__price" }, pr.was ? el("span", { className: "is-sale" }, el("ins", { textContent: money(pr.now) }), " ", el("s", { textContent: money(pr.was) })) : money(pr.now), freeUnits ? el("span", { className: "cart__free", textContent: freeUnits === line.qty ? "Free" : `${freeUnits} free` }) : null),
        out || over ? el("p", { className: "cart__warn", textContent: out ? "Out of stock: remove it to check out" : `Only ${max} left: lower the quantity` }) : max !== null && max <= 3 ? el("p", { className: "cart__left", textContent: `Only ${max} left` }) : null,
        el("div", { className: "cart__actions" }, el("div", { className: "qty" }, minus, input, plus), remove)));
  }

  function paint() {
    const t = totals(), n = units(), k = t.count; // n: everything in the bag; k: bottles that count toward the offer (gift sets do not)
    list.replaceChildren(...state.lines.map((l) => row(l, t.freeBy[keyOf(l)] || 0)));
    const blocked = api.blocked();
    checkout.disabled = view.disabled = false;
    checkout.classList.toggle("is-blocked", blocked);
    empty.hidden = n > 0;
    for (const node of [list, tools, recs, bottom, offer]) node.hidden = n === 0;
    $("p", offer).innerHTML = "";
    $("p", offer).append(...offerLine(k, t.free));
    $(".cart__progress i", offer).style.width = `${offerProgress(k) * 100}%`;
    offer.classList.toggle("is-done", k > 0 && k % group === 0);
    if (!offerOn || !k) offer.hidden = true;
    freeLine.hidden = !t.free;
    $("span:last-child", freeLine).textContent = `- ${money(t.free)}`;
    $("span", subtotal).replaceChildren(...(t.free ? [el("s", { textContent: money(t.gross) }), " "] : []), money(t.total + (state.lines.length ? SHIPPING : 0)));
    shipLine.hidden = !state.lines.length;
    noteField.value = state.note;
    $("input", giftField).checked = state.gift;
    codeField.value = state.code;
    tools.children[0].classList.toggle("is-set", !!state.note);
    tools.children[1].classList.toggle("is-set", state.gift);
    tools.children[2].classList.toggle("is-set", !!state.code);
    const inCart = new Set(state.lines.map((l) => l.id));
    const last = byId[state.lines.at(-1)?.id];
    const ideas = products.filter((p) => !inCart.has(p.id) && !soldOut(p, sizeOf(p).ml) && last && (p.brand === last.brand || p.gender === last.gender)).slice(0, 6);
    $("ul", recs).replaceChildren(...ideas.map((p) => {
      const add = el("button", { type: "button", textContent: "Add", onclick: () => api.add(p.id) });
      return el("li", {}, el("img", { src: thumb(p), alt: "", loading: "lazy" }), el("div", {}, el("b", { textContent: p.name }), el("span", { textContent: money(priceOf(p).now) })), add);
    }));
    recs.hidden = !ideas.length || !n;
    for (const badge of $$(".bag b")) badge.textContent = n;
  }

  close.addEventListener("click", () => api.close());
  drawer.addEventListener("click", (e) => { if (e.target === drawer) api.close(); });
  drawer.addEventListener("cancel", (e) => { e.preventDefault(); api.close(); });

  const api = {
    lines: () => state.lines.map((l) => { const pr = linePrice(l); return { ...l, key: keyOf(l), product: byId[l.id], price: pr.now, was: pr.was, stock: left(l) }; }),
    // anything out of stock, or more than what is left, stops the checkout
    blocked: () => state.lines.some((l) => { const m = left(l); return m !== null && l.qty > m; }),
    // fresh stock from the server (the catalog can be a minute old)
    async sync() {
      if (!live || !state.lines.length) return;
      try {
        const rows = await fetch(`/api/stock?ids=${[...new Set(state.lines.map((l) => l.id))].join(",")}`, { cache: "no-store" }).then((r) => r.json());
        for (const r of rows) { const z = byId[r.id]?.sizes?.find((x) => x.ml === r.ml); if (z) z.stock = r.active ? r.stock : 0; }
        const gone = api.prune();
        paint();
        if (gone.length) notice(`Removed from your bag, now sold out: ${gone.join(", ")}`);
      } catch { /* keep what we have */ }
    },
    say,
    totals,
    // sold-out bottles leave the bag (too many of one still shows its red line to fix)
    prune() {
      const gone = state.lines.filter((l) => stockOf(byId[l.id], l.ml) === 0);
      if (!gone.length) return [];
      state.lines = state.lines.filter((l) => !gone.includes(l));
      save();
      return gone.map((l) => `${byId[l.id].name} ${l.ml} ml`);
    },
    extras: () => ({ note: state.note, gift: state.gift, code: state.code }),
    clear() { state = { lines: [], note: "", gift: false, code: "" }; save(); paint(); },
    open() {
      if (drawer.open) return;
      drawer.showModal();
      api.sync();
      document.documentElement.classList.add("is-locked");
      requestAnimationFrame(() => drawer.classList.add("is-open"));
    },
    close() {
      drawer.classList.remove("is-open");
      document.documentElement.classList.remove("is-locked");
      for (const s of $$(".cart__sheet", drawer)) shut(s);
      setTimeout(() => drawer.close(), 450);
    },
    add(id, from, ml, box) {
      ml ||= sizeOf(byId[id]).ml;
      box = !!box && !!byId[id]?.box && !byId[id]?.pieces;
      const line = state.lines.find((l) => l.id === id && l.ml === ml && !!l.box === box);
      const max = stockOf(byId[id], ml), have = state.lines.filter((l) => l.id === id && l.ml === ml).reduce((n, l) => n + l.qty, 0);
      if (max !== null && have + 1 > max) {
        bump();
        notice(max <= 0 ? "Sorry, this size is out of stock" : `Only ${max} left of this size, and ${have === 1 ? "it is" : "they are"} in your bag`);
        return false;
      }
      if (line) line.qty = Math.min(20, line.qty + 1);
      else state.lines.push({ id, qty: 1, ml, box });
      save();
      paint();
      const done = () => bump(); // the cart opens only when the bag is tapped
      if (!from || !document.documentElement.classList.contains("anim")) return done();
      fly(from).then(done);
      return true;
    },
  };
  document.body.append(drawer); // modules run after the page is parsed
  paint();
  // a returning visitor's bag: check it against today's stock, at most once every 5 minutes
  queueMicrotask(() => {
    let last = 0; try { last = Number(sessionStorage.getItem("ova-stock-at")) || 0; } catch { /* storage blocked */ }
    if (!state.lines.length || Date.now() - last < 300000) return;
    try { sessionStorage.setItem("ova-stock-at", String(Date.now())); } catch { /* storage blocked */ }
    setTimeout(() => api.sync(), 2500);
  });
  return api;
})();

// a red note at the top of the screen when something cannot be added
function notice(text) {
  let n = $(".stock-note");
  if (!n) { n = el("p", { className: "stock-note", role: "alert" }); document.body.append(n); }
  n.textContent = text;
  n.classList.remove("is-on"); void n.offsetWidth; n.classList.add("is-on");
  clearTimeout(notice.t); notice.t = setTimeout(() => n.classList.remove("is-on"), 3200);
}
export { notice };

function bump() {
  for (const bag of $$(".bag")) {
    bag.classList.remove("is-bump");
    void bag.offsetWidth; // restart the bump
    bag.classList.add("is-bump");
  }
}
// the card itself lifts off, turns in 3D and dives into the bag
function fly(from) {
  $(".header")?.classList.remove("is-away"); // the bag must be on screen to land in
  const source = from.closest(".card__body, .pdp__media") || from;
  const start = source.getBoundingClientRect(), target = $(".bag").getBoundingClientRect();
  const ghost = el("div", { className: "flycard" }, el("img", { src: from.currentSrc || from.src, alt: "" }));
  ghost.style.cssText = `left:${start.left}px;top:${start.top}px;width:${start.width}px;height:${start.height}px`;
  document.body.append(ghost);
  const x = target.left + target.width / 2 - start.left - start.width / 2;
  const y = target.top + target.height / 2 - start.top - start.height / 2;
  const s = Math.max(.04, 30 / start.width);
  return ghost.animate([
    { transform: "perspective(900px) translate3d(0,0,0) rotateX(0) rotateY(0) scale(1)", opacity: 1 },
    { transform: `perspective(900px) translate3d(${x * .15}px, ${-40}px, 160px) rotateX(18deg) rotateY(-28deg) scale(1.08)`, opacity: 1, offset: .25 },
    { transform: `perspective(900px) translate3d(${x * .6}px, ${y * .45 - 120}px, 80px) rotateX(-12deg) rotateY(200deg) scale(.55)`, opacity: 1, offset: .65 },
    { transform: `perspective(900px) translate3d(${x}px, ${y}px, 0) rotateX(0) rotateY(360deg) scale(${s})`, opacity: .2 },
  ], { duration: 1100, easing: "cubic-bezier(.6,0,.25,1)" }).finished.then(() => ghost.remove());
}

// ---------- banner, navbar, menu, search, buttons ----------
export function chrome({ isStuck = () => true } = {}) {
  footer();
  offerWords();
  for (const label of $$("[data-roll]")) {
    label.className = "roll";
    label.replaceChildren(el("span", { textContent: label.textContent }));
  }
  document.addEventListener("pointerdown", (e) => {
    const button = e.target.closest(".btn, .announce a, .add, .header__cta > *, .header__toggle, .hero__nums button");
    if (!button) return;
    button.classList.add("is-lit");
    clearTimeout(button.litTimer);
    button.litTimer = setTimeout(() => button.classList.remove("is-lit"), 650);
  });

  const bar = $(".announce"), messages = $$(".announce__track p", bar);
  let message = 0;
  messages.forEach((p, i) => { p.inert = i !== 0; });
  const nextMessage = () => {
    if (bar.matches(":hover, :focus-within")) return;
    const out = messages[message];
    message = (message + 1) % messages.length;
    out.classList.replace("is-on", "is-out");
    out.inert = true;
    setTimeout(() => out.classList.remove("is-out"), 600);
    messages[message].classList.add("is-on");
    messages[message].inert = false;
    bar.style.setProperty("--run", message); // restarts the timing line
  };
  setInterval(nextMessage, 2600);

  // the menu: a white card that drops under the navbar, as in the reference; groups open in place
  const header = $(".header"), toggle = $(".header__toggle");
  toggle.setAttribute("aria-controls", "site-menu");
  const cats = [["men", "Men"], ["women", "Women"], ["designer", "Niche & Designer"], ["east", "Middle Eastern"]];
  const item = (href, text) => el("a", { className: "menu__item", href }, el("span", { textContent: text }));
  const group = (title, links) => el("details", { className: "menu__group" },
    el("summary", { className: "menu__item" }, el("span", { textContent: title }), el("i", { ariaHidden: "true" })),
    el("ul", {}, ...links.map((l, i) => { const li = el("li", {}, l); li.style.setProperty("--k", i); return li; })));
  const contact = (k) => { const a = el("a", { href: STORE[k], target: "_blank", rel: "noopener noreferrer" }, el("span", { textContent: SOCIAL_NAME[k] })); const ic = el("b", { className: "menu__ico" }); ic.innerHTML = SOCIAL[k]; a.prepend(ic); return a; };
  const panel = el("div", { className: "menu__panel" },
    el("nav", { className: "menu__list", ariaLabel: "Main" },
      item("index.html", "Home"),
      item("category.html?c=all", "Shop all"),
      item("index.html#arrivals", "New arrivals"),
      group("Products", cats.map(([k, t]) => el("a", { href: `category.html?c=${k}`, textContent: t }))),
      group("Brands", [...brands].sort((a, b) => a.title.localeCompare(b.title)).map((b) => el("a", { href: `category.html?b=${b.key}`, textContent: b.title }))),
      group("Contact Us", ["whatsapp", "facebook", "instagram", "tiktok"].map(contact))),
    el("div", { className: "menu__credit" }, creditLink())); // the social links live in the footer's contact column
  const menu = el("div", { className: "menu", id: "site-menu", role: "dialog", ariaLabel: "Menu", hidden: true }, panel);
  menu.setAttribute("data-lenis-prevent", "");
  $$(".menu__list > *, .menu__social", menu).forEach((node, i) => node.style.setProperty("--n", i));
  // one group open at a time
  for (const d of $$(".menu__group", menu)) d.addEventListener("toggle", () => { if (d.open) for (const o of $$(".menu__group", menu)) if (o !== d) o.open = false; });
  document.body.append(menu);
  let open = false;
  const openMenu = () => {
    open = true;
    menu.hidden = false;
    menu.style.top = `${header.getBoundingClientRect().bottom + 8}px`;
    toggle.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => menu.classList.add("is-open"));
  };
  function closeMenu() {
    if (!open) return;
    open = false;
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    setTimeout(() => { if (!open) menu.hidden = true; }, 450);
  }
  toggle.addEventListener("click", () => (open ? closeMenu() : openMenu()));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("pointerdown", (e) => { if (open && !panel.contains(e.target) && !toggle.contains(e.target)) closeMenu(); });
  addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
  addEventListener("scroll", () => { if (open && !menu.matches(":hover")) menu.style.top = `${header.getBoundingClientRect().bottom + 8}px`; }, { passive: true });
  const here = (location.pathname.split("/").pop() || "index.html") + location.search;
  for (const a of $$("a", menu)) if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  let lastY = 0; // read in the first frame: reading scrollY now would force a full layout mid start-up
  requestAnimationFrame(() => { lastY = scrollY; });
  header.classList.add("is-stuck");
  const paintHeader = () => {
    // one navbar on every page: same colour, same icons, all the time
    header.classList.add("is-stuck");
    if (Math.abs(scrollY - lastY) < 6) return;
    header.classList.toggle("is-away", scrollY > lastY && scrollY > 160 && !open);
    lastY = scrollY;
  };
  addEventListener("scroll", paintHeader, { passive: true });
  addEventListener("resize", paintHeader);

  for (const bag of $$(".bag")) bag.addEventListener("click", (e) => { e.preventDefault(); cart.open(); });

  // search across the whole catalog, by name, house or note
  const search = $(".search"), field = $("input", search);
  let found = [];
  const build = () => products.map((p) => {
    const button = el("button", { type: "button" },
      el("img", { src: thumb(p), alt: "", loading: "lazy" }),
      el("b", {}, p.name, el("small", { textContent: brandOf[p.brand]?.title || "" })),
      el("span", {}, priceTag(p), soldOut(p, sizeOf(p).ml) ? el("em", { className: "search__out", textContent: "Out of stock" }) : null));
    button.addEventListener("click", () => {
      search.close();
      const onPage = $(`#p-${p.id}`);
      if (!onPage) { location.href = `product.html?id=${p.id}`; return; }
      onPage.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      onPage.classList.add("is-on");
    });
    return { item: el("li", {}, button), text: `${p.name} ${brandOf[p.brand]?.title || ""} ${(p.notes || []).join(" ")} ${p.isNew ? "new" : ""} ${priceOf(p).pct ? "sale offer" : ""}`.toLowerCase() };
  });
  let built = false;
  const filter = () => {
    const query = field.value.trim().toLowerCase();
    let shown = 0;
    for (const f of found) shown += !(f.item.hidden = !f.text.includes(query) || (!query && shown >= 12));
    $(".search__empty").hidden = shown > 0;
  };
  field.addEventListener("input", filter);
  $(".header__search").addEventListener("click", () => {
    if (!built) { built = true; found = build(); $(".search__list").append(...found.map((f) => f.item)); } // built on first open, not on every page load
    field.value = ""; filter(); search.showModal(); field.focus();
  });
  $(".search__close").addEventListener("click", () => search.close());
}

// ---------- footer, the same on every page ----------
// The details are the ones the old site's footer carried; the shop links follow the new categories.
const STORE = {
  phone: "01151446372", whatsapp: "https://wa.me/201151446372", email: "A.salem8812@gmail.com",
  facebook: "https://www.facebook.com/share/1BQfQ7iagG/", instagram: "https://www.instagram.com/ova_store.11/", tiktok: "https://www.tiktok.com/@ova_store.11",
};
// the real brand marks, in their own colours
const SOCIAL = {
  "instagram": "<svg viewBox=\"0 0 48 48\"><defs><radialGradient id=\"igA\" cx=\"30%\" cy=\"107%\" r=\"150%\"><stop offset=\"0\" stop-color=\"#fdf497\"/><stop offset=\".05\" stop-color=\"#fdf497\"/><stop offset=\".45\" stop-color=\"#fd5949\"/><stop offset=\".6\" stop-color=\"#d6249f\"/><stop offset=\".9\" stop-color=\"#285AEB\"/></radialGradient></defs><rect width=\"48\" height=\"48\" rx=\"12\" fill=\"url(#igA)\"/><rect x=\"11\" y=\"11\" width=\"26\" height=\"26\" rx=\"7.5\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/><circle cx=\"24\" cy=\"24\" r=\"6.2\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/><circle cx=\"31.6\" cy=\"16.4\" r=\"1.9\" fill=\"#fff\"/></svg>",
  "whatsapp": "<svg viewBox=\"0 0 48 48\"><path fill=\"#25D366\" d=\"M24 3a21 21 0 0 0-18 31.8L3 45l10.5-2.8A21 21 0 1 0 24 3z\"/><path fill=\"#fff\" d=\"M34.6 29.7c-.5 1.4-2.7 2.6-3.8 2.7-1 .1-1.9.5-6.5-1.4-5.5-2.2-9-7.8-9.2-8.2-.3-.4-2.2-2.9-2.2-5.5s1.4-3.9 1.9-4.5c.5-.5 1.1-.7 1.4-.7h1c.3 0 .8-.1 1.2.9l1.7 4.1c.1.3.2.7 0 1.1l-.6 1-.9 1c-.3.3-.6.6-.3 1.2.3.5 1.5 2.4 3.2 3.9 2.2 1.9 4 2.5 4.6 2.8.6.3.9.2 1.2-.1l1.8-2.1c.4-.5.8-.4 1.3-.2l4 1.9c.6.3 1 .4 1.1.6.2.3.2 1.5-.3 2.9z\"/></svg>",
  "facebook": "<svg viewBox=\"0 0 48 48\"><circle cx=\"24\" cy=\"24\" r=\"22\" fill=\"#1877F2\"/><path fill=\"#fff\" d=\"M26.6 46V30.4h5.1l.8-6h-5.9v-3.8c0-1.7.5-2.9 3-2.9h3.2v-5.4c-.6-.1-2.4-.2-4.6-.2-4.5 0-7.6 2.8-7.6 7.8v4.5h-5.1v6h5.1V46z\"/></svg>",
  "tiktok": "<svg viewBox=\"0 0 48 48\"><rect width=\"48\" height=\"48\" rx=\"12\" fill=\"#010101\"/><path fill=\"#25F4EE\" d=\"M30.7 11.5a6.6 6.6 0 0 1-1.6-4.2h-4.6v18.9a4 4 0 1 1-4-4c.4 0 .8.1 1.2.2v-4.7a8.7 8.7 0 0 0-1.2-.1 8.7 8.7 0 1 0 8.7 8.7V17.8a11 11 0 0 0 6.5 2.1v-4.7a6.6 6.6 0 0 1-5-3.7z\" transform=\"translate(-1.2 -1)\"/><path fill=\"#FE2C55\" d=\"M30.7 11.5a6.6 6.6 0 0 1-1.6-4.2h-4.6v18.9a4 4 0 1 1-4-4c.4 0 .8.1 1.2.2v-4.7a8.7 8.7 0 0 0-1.2-.1 8.7 8.7 0 1 0 8.7 8.7V17.8a11 11 0 0 0 6.5 2.1v-4.7a6.6 6.6 0 0 1-5-3.7z\" transform=\"translate(1.2 1)\"/><path fill=\"#fff\" d=\"M30.7 11.5a6.6 6.6 0 0 1-1.6-4.2h-4.6v18.9a4 4 0 1 1-4-4c.4 0 .8.1 1.2.2v-4.7a8.7 8.7 0 0 0-1.2-.1 8.7 8.7 0 1 0 8.7 8.7V17.8a11 11 0 0 0 6.5 2.1v-4.7a6.6 6.6 0 0 1-5-3.7z\"/></svg>"
};
const SOCIAL_NAME = { instagram: "Instagram", whatsapp: "WhatsApp", facebook: "Facebook", tiktok: "TikTok" };
// the real brand marks, cream on a burgundy tile
// "Powered by kreemaly", the same badge in the footer and the menu
function creditLink() {
  return el("a", { className: "credit", href: "https://kreemaly.com", target: "_blank", rel: "noopener noreferrer" },
    el("span", { className: "credit__by", textContent: "Powered by" }),
    el("span", { className: "credit__name" }, ...[..."kreemaly"].map((c, i) => { const s = el("span", { textContent: c }); s.style.setProperty("--i", i); return s; })));
}
function socialTile(k) {
  const a = el("a", { className: "soc", href: STORE[k], target: "_blank", rel: "noopener noreferrer", ariaLabel: `OVA on ${SOCIAL_NAME[k]}` });
  a.append(el("img", { src: `assets/social/${k}.webp?v=1`, alt: "", loading: "lazy", width: 46, height: 46, decoding: "async" })); // the real marks, as given
  return a;
}
function footer() {
  const root = $("#footer");
  if (!root) return;
  const icon = (d) => { const s = el("span", { className: "ico" }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; return s; };
  const words = (text) => text.split(" ").map((w, i) => { const s = el("span", { className: "fw" }, el("span", { textContent: w })); s.style.setProperty("--d", i * .08); return s; });
  const col = (title, ...links) => el("div", { className: "foot__col" }, el("h3", { textContent: title }), el("ul", {}, ...links.map((l) => el("li", {}, l))));
  const a = (href, text, ext) => el("a", { href, textContent: text, ...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {}) });
  const video = el("video", { className: "foot__video", muted: true, playsInline: true, preload: "none", ariaHidden: "true" },
    el("source", { src: "assets/intro/intro-mobile.mp4", type: "video/mp4", media: "(orientation: portrait)" }),
    el("source", { src: "assets/intro/intro-desktop.mp4", type: "video/mp4" }));
  video.muted = true;
  const form = el("form", { className: "foot__news" },
    el("input", { type: "email", required: true, placeholder: "Your email", ariaLabel: "Your email" }),
    el("button", { type: "submit", ariaLabel: "Subscribe", textContent: "→" }));
  // sign-ups land in the dashboard ("Stay in the know")
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("input", form), email = input.value.trim();
    try {
      const r = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      if (!r.ok) throw new Error((await r.json()).error);
      input.value = ""; input.placeholder = "Thank you, you are in"; form.classList.add("is-done");
    } catch (x) {
      if (!live) location.href = `mailto:${STORE.email}?subject=${encodeURIComponent("Subscribe me to OVA news")}&body=${encodeURIComponent(email)}`;
      else notice(x.message || "Please try again");
    }
  });
  const credit = creditLink();
  root.append(video, el("div", { className: "foot__veil" }),
    el("div", { className: "foot__inner" },
      el("div", { className: "foot__top" },
        el("h2", { className: "foot__title" }, ...words("Luxury is in the details. Scent is your signature.").flatMap((w, i) => (i ? [" ", w] : [w]))),
        el("a", { className: "foot__cta", href: "category.html?c=all" }, el("span", { textContent: "Shop all perfumes" }), el("i", { textContent: "→" }))),
      el("div", { className: "foot__grid" },
        col("Shop", a("index.html#arrivals", "New arrivals"), a("category.html?c=men", "Men"), a("category.html?c=women", "Women"),
          a("category.html?c=designer", "Niche & Designer"), a("category.html?c=east", "Middle Eastern"), a("category.html?c=all", "All perfumes")),
        col("Contact", a(STORE.whatsapp, STORE.phone, true), a(`mailto:${STORE.email}`, STORE.email)),
        col("Important links", a("privacy-policy.html", "Privacy Policy"), a("terms-and-conditions.html", "Terms & Conditions"),
          a("return-refund-policy.html", "Return & Refund Policy"), a("shipping-delivery-policy.html", "Shipping & Delivery Policy")),
        el("div", { className: "foot__col" }, el("h3", { textContent: "Stay in the know" }),
          el("p", { textContent: "Subscribe to get exclusive offers and new arrivals." }), form,
          el("div", { className: "foot__social" }, ...["instagram", "whatsapp", "facebook", "tiktok"].map(socialTile)))),
      (() => {
        const pay = el("div", { className: "foot__pay" }, el("h3", { textContent: "We accept" }),
          el("span", { className: "foot__cash", textContent: "Cash on Delivery" }));
        for (const [src, alt] of [["assets/instapay.webp", "InstaPay"], ["assets/pay/vodafone.webp", "Vodafone Cash"], ["assets/pay/orange.webp", "Orange Cash"], ["assets/pay/etisalat.webp", "e& cash"], ["assets/pay/we.webp", "WE Pay"]])
          pay.append(el("img", { src, alt, className: src.includes("instapay") ? "foot__insta" : "" }));
        return pay;
      })(),
      el("div", { className: "foot__bar" }, el("p", { textContent: `© ${new Date().getFullYear()} OVA Perfume. All rights reserved.` }), credit)));


  // the brand film loops behind the footer the whole time it is on screen, each pass in about a second and a half
  video.loop = true;
  const speed = () => { video.playbackRate = Math.max(1, (video.duration || 2.4) / 1.5); };
  video.addEventListener("loadedmetadata", speed);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      root.classList.add("is-in");
      speed();
      video.play().catch(() => {});
    } else video.pause(); // no decoding while it is off screen
  }, { threshold: .05 }).observe(root);
}

// ---------- motion shared by pages ----------
export function motionKit() {
  const root = document.documentElement;
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!root.classList.contains("anim") || !gsap || !ScrollTrigger) { root.classList.remove("anim"); return null; }
  gsap.registerPlugin(ScrollTrigger);
  if (Lenis && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    new MutationObserver(() => (root.classList.contains("is-locked") ? lenis.stop() : lenis.start()))
      .observe(root, { attributes: true, attributeFilter: ["class"] });
  }
  const letters = (node) => {
    const text = node.textContent;
    node.setAttribute("aria-label", text);
    node.replaceChildren(...text.split(" ").flatMap((word, i) => [
      i ? " " : "",
      el("span", { className: "ch", ariaHidden: "true" }, ...[...word].map((c) => el("span", { className: "ch", textContent: c }))),
    ]));
    return $$(".ch > .ch", node);
  };
  // cards are unveiled from below while the bottle settles into place
  const cards = (selector) => {
    gsap.set(selector, { opacity: 0 });
    ScrollTrigger.batch(selector, {
      start: "top 92%",
      once: true,
      onEnter: (batch) => {
        const find = (s) => batch.map((c) => $(s, c));
        const step = Math.min(.1, .5 / batch.length);
        gsap.fromTo(batch, { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 1.1, stagger: step, ease: "expo.out" });
        gsap.fromTo(find(".card__body"), { clipPath: "inset(100% 0 0 0 round 22px)" }, { clipPath: "inset(0% 0 0 0 round 22px)", duration: 1.2, stagger: step, ease: "expo.inOut", clearProps: "clipPath" });
        gsap.from(find(".card__arch img"), { yPercent: 40, scale: 1.4, rotate: 14, duration: 1.5, delay: .2, stagger: step, ease: "expo.out", clearProps: "transform" });
        gsap.from(find(".card__info"), { y: 26, opacity: 0, duration: .9, delay: .45, stagger: step, ease: "expo.out" });
      },
    });
  };
  // the glass footer, as on flyward.com: it rises out of the page with the scroll, the glass growing
  // to full size while its headline fills in word by word
  const foot = $("#footer"), glass = $(".foot__inner");
  if (foot && glass) {
    gsap.fromTo(glass, { y: 140, scale: .92, opacity: .4 }, { y: 0, scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: foot, start: "top bottom", end: "top 25%", scrub: .8 } });
    const words = $$(".foot__title .fw > span");
    if (words.length) gsap.fromTo(words, { opacity: .12, y: 0, yPercent: 30 }, { opacity: 1, y: 0, yPercent: 0, stagger: .12, ease: "none", scrollTrigger: { trigger: foot, start: "top 80%", end: "top 15%", scrub: true } });
  }
  addEventListener("load", () => ScrollTrigger.refresh());
  return { gsap, ScrollTrigger, letters, cards };
}


// ---------- the offer's words follow the dashboard: "Buy 2 get 1" becomes "Buy 3 get 1", or disappears when off ----------
export function offerWords(root = document.body) {
  const b = String(offer.buy), g = String(offer.get);
  if (b === "2" && g === "1" && offerOn) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const swap = [];
  while (walker.nextNode()) if (/Buy 2|Get 1|third|three/i.test(walker.currentNode.nodeValue)) swap.push(walker.currentNode);
  for (const n of swap) {
    n.nodeValue = n.nodeValue
      .replace(/Buy 2(,?) get 1/gi, (m, c) => `Buy ${b}${c} get ${g}`)
      .replace(/^Buy 2$/, `Buy ${b}`).replace(/^Get 1$/, `Get ${g}`)
      .replace(/Choose three bottles, the third is on us/, `Choose ${group} bottles, ${g === "1" ? "the cheapest is" : `${g} are`} on us`);
  }
  if (!offerOn) {
    for (const n of $$(".ribbon, .pdp__offer, .co-offer, #discountRow, #sideDiscRow, .gift")) n.hidden = true;
    for (const p of $$(".announce__track p")) if (/Buy \d/i.test(p.textContent)) p.remove();
    const first = $(".announce__track p"); if (first) first.classList.add("is-on");
  }
}

// ---------- visits: one tiny beacon as each page is left, merged into one visit on the server (no cookies) ----------
(function track() {
  if (!live || /\/dashboard/.test(location.pathname) || navigator.webdriver) return;
  try {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
    let sid = localStorage.getItem("ova-sid");
    if (!sid || !sid.startsWith(today)) { sid = `${today}-${Math.random().toString(36).slice(2, 10)}`; localStorage.setItem("ova-sid", sid); }
    if (localStorage.getItem("ova-owner")) return; // the owner's own browsing is not counted
    const pages = JSON.parse(sessionStorage.getItem("ova-pages") || "[]");
    pages.push({ p: location.pathname + location.search, t: Date.now() });
    sessionStorage.setItem("ova-pages", JSON.stringify(pages.slice(-60)));
    let sent = 0;
    const flush = () => {
      const all = JSON.parse(sessionStorage.getItem("ova-pages") || "[]");
      const fresh = all.slice(Number(sessionStorage.getItem("ova-sent") || 0));
      if (!fresh.length || sent) return;
      const ref = document.referrer && !document.referrer.includes(location.host) ? new URL(document.referrer).hostname : "";
      const body = JSON.stringify({ sid, pages: fresh, device: matchMedia("(max-width: 700px)").matches ? "Phone" : matchMedia("(max-width: 1100px)").matches ? "Tablet" : "Desktop", ref });
      if (navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }))) {
        sessionStorage.setItem("ova-sent", String(all.length));
        sent = 1;
      }
    };
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); else sent = 0; });
  } catch { /* storage blocked: no analytics */ }
})();
export const visitId = () => { try { return localStorage.getItem("ova-sid") || ""; } catch { return ""; } };
