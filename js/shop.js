// Shared by every page: catalog, product cards, the cart drawer, banner, navbar and search.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k != null));
  return node;
};
export const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const phone = matchMedia("(max-width: 700px)").matches;
export const money = (n) => `${Math.round(n).toLocaleString("en-US")} EGP`;
export const photo = (p) => `assets/products/${p.id}.webp?v=9`;
export const thumb = (p) => `assets/thumbs/${p.id}.webp?v=9`;

const data = await fetch("assets/catalog.json").then((r) => r.json());
export const { brands, products } = data;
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
    el("span", { className: "ribbon", textContent: "Buy 2 get 1" }),
    p.isNew ? el("span", { className: "card__tag", textContent: "New" }) : null,
    notes,
    el("span", { className: "card__glare" }));
  const add = el("button", { className: "add", type: "button", textContent: "Add to bag", ariaLabel: `Add ${p.name} to bag` });
  add.addEventListener("click", () => cart.add(p.id, $("img", body)));
  const item = el("li", { className: "card", id: `p-${p.id}` }, body, el("div", { className: "card__info" },
    el("div", {}, el("small", { className: "card__brand", textContent: brandOf[p.brand].title }), el("h3", {}, el("a", { href: `product.html?id=${p.id}`, textContent: p.name })), el("p", { textContent: money(p.price) })), add));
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
  if (free && n % 3 === 0) return ["Your gift is unlocked: ", el("strong", { textContent: money(free) }), " off"];
  if (n % 3 === 2) return ["You reached 2 perfumes. ", el("strong", { textContent: "Add a 3rd" }), ", it is our gift"];
  const need = 2 - (n % 3);
  return ["Add ", el("strong", { textContent: `${need} ${need === 1 ? "perfume" : "perfumes"}` }), " to get a gift perfume"];
}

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
export const mlOf = (p) => Number(/(\d+)\s*ml/i.exec(p?.name || "")?.[1]) || 100;

export const cart = (() => {
  let state = { lines: [], note: "", gift: false, code: "" };
  try { state = { ...state, ...JSON.parse(localStorage.getItem("ova-cart")) }; } catch { /* first visit or storage blocked */ }
  state.lines = state.lines.filter((l) => byId[l.id]);
  const save = () => { try { localStorage.setItem("ova-cart", JSON.stringify(state)); } catch { /* storage blocked */ } };
  const units = () => state.lines.reduce((n, l) => n + l.qty, 0);
  // buy 2 get 1: in every three bottles, the cheapest is free
  const totals = () => {
    const units = state.lines.flatMap((l) => Array(l.qty).fill(l.id)).sort((a, b) => byId[b].price - byId[a].price);
    const freeBy = {};
    units.forEach((id, i) => { if (i % 3 === 2) freeBy[id] = (freeBy[id] || 0) + 1; });
    const gross = units.reduce((s, id) => s + byId[id].price, 0);
    const free = Object.entries(freeBy).reduce((s, [id, n]) => s + byId[id].price * n, 0);
    return { gross, free, total: gross - free, count: units.length, freeBy };
  };

  const drawer = el("dialog", { className: "cart", ariaLabel: "Your cart" });
  drawer.setAttribute("data-lenis-prevent", "");
  const close = el("button", { className: "cart__close", type: "button", ariaLabel: "Close" }, svg("close"));
  const offer = el("div", { className: "cart__offer" }, el("p"), el("div", { className: "cart__progress" }, el("i")));
  const list = el("ul", { className: "cart__items" });
  const empty = el("div", { className: "cart__empty" }, svg("bag"), el("p", { textContent: "Your cart is empty" }),
    el("a", { className: "cart__btn cart__btn--accent", href: "category.html?c=all", textContent: "Return to shop" }));
  const tools = el("div", { className: "cart__tools" });
  const recs = el("div", { className: "cart__recs" }, el("h4", { textContent: "You may also like" }), el("ul"));
  const freeLine = el("div", { className: "cart__row cart__row--free" }, el("span", { textContent: "Buy 2 get 1 free" }), el("span"));
  const subtotal = el("div", { className: "cart__row cart__row--total" }, el("h3", { textContent: "Subtotal" }), el("span"));
  const toast = el("p", { className: "cart__toast", role: "status" });
  const checkout = el("button", { className: "cart__btn cart__btn--accent", type: "button", textContent: "Check out" });
  const view = el("button", { className: "cart__btn", type: "button", textContent: "View cart" });
  const bottom = el("div", { className: "cart__bottom" }, freeLine, subtotal,
    el("p", { className: "cart__tax", textContent: "Taxes and shipping calculated at checkout" }), view, checkout, toast);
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

  function say(text) { toast.textContent = text; toast.classList.add("is-on"); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("is-on"), 2600); }
  for (const b of [checkout, view]) b.addEventListener("click", () => { location.href = "checkout.html"; });

  function setQty(id, qty) {
    const line = state.lines.find((l) => l.id === id);
    if (!line) return;
    if (qty <= 0) state.lines = state.lines.filter((l) => l !== line);
    else line.qty = Math.min(20, qty);
    save();
    paint();
  }

  function row(line, freeUnits = 0) {
    const p = byId[line.id];
    const input = el("input", { className: "qty__input", type: "number", min: 1, max: 20, value: line.qty, ariaLabel: `Quantity for ${p.name}` });
    input.addEventListener("change", () => setQty(p.id, Number(input.value) || 1));
    const minus = el("button", { className: "qty__btn", type: "button", ariaLabel: line.qty > 1 ? `Decrease quantity for ${p.name}` : `Remove ${p.name}` }, svg(line.qty > 1 ? "minus" : "trash"));
    minus.addEventListener("click", () => setQty(p.id, line.qty - 1));
    const plus = el("button", { className: "qty__btn", type: "button", ariaLabel: `Increase quantity for ${p.name}` }, svg("plus"));
    plus.addEventListener("click", () => setQty(p.id, line.qty + 1));
    const remove = el("button", { className: "cart__remove", type: "button", ariaLabel: `Remove ${p.name}` }, svg("trash"));
    remove.addEventListener("click", () => setQty(p.id, 0));
    return el("li", { className: "cart__item" },
      el("a", { className: "cart__img", href: `product.html?id=${p.id}` }, el("img", { src: thumb(p), alt: "", loading: "lazy" })),
      el("div", { className: "cart__info" },
        el("a", { className: "cart__title", href: `product.html?id=${p.id}`, textContent: p.name }),
        el("p", { className: "cart__brand", textContent: brandOf[p.brand].title }),
        el("p", { className: "cart__ml", textContent: `Size · ${line.ml || mlOf(p)} ml` }),
        el("p", { className: "cart__price" }, money(p.price), freeUnits ? el("span", { className: "cart__free", textContent: freeUnits === line.qty ? "Free" : `${freeUnits} free` }) : null),
        el("div", { className: "cart__actions" }, el("div", { className: "qty" }, minus, input, plus), remove)));
  }

  function paint() {
    const t = totals(), n = t.count;
    list.replaceChildren(...state.lines.map((l) => row(l, t.freeBy[l.id] || 0)));
    empty.hidden = n > 0;
    for (const node of [list, tools, recs, bottom, offer]) node.hidden = n === 0;
    const left = (3 - (n % 3)) % 3;
    $("p", offer).innerHTML = "";
    $("p", offer).append(...offerLine(n, t.free));
    $(".cart__progress i", offer).style.width = `${Math.min(1, (n % 3 === 0 && n ? 3 : n % 3) / 2) * 100}%`;
    offer.classList.toggle("is-done", !left && n > 0);
    freeLine.hidden = !t.free;
    $("span:last-child", freeLine).textContent = `- ${money(t.free)}`;
    $("span", subtotal).replaceChildren(...(t.free ? [el("s", { textContent: money(t.gross) }), " "] : []), money(t.total));
    noteField.value = state.note;
    $("input", giftField).checked = state.gift;
    codeField.value = state.code;
    tools.children[0].classList.toggle("is-set", !!state.note);
    tools.children[1].classList.toggle("is-set", state.gift);
    tools.children[2].classList.toggle("is-set", !!state.code);
    const inCart = new Set(state.lines.map((l) => l.id));
    const last = byId[state.lines.at(-1)?.id];
    const ideas = products.filter((p) => !inCart.has(p.id) && last && (p.brand === last.brand || p.gender === last.gender)).slice(0, 6);
    $("ul", recs).replaceChildren(...ideas.map((p) => {
      const add = el("button", { type: "button", textContent: "Add", onclick: () => api.add(p.id) });
      return el("li", {}, el("img", { src: thumb(p), alt: "", loading: "lazy" }), el("div", {}, el("b", { textContent: p.name }), el("span", { textContent: money(p.price) })), add);
    }));
    recs.hidden = !ideas.length || !n;
    for (const badge of $$(".bag b")) badge.textContent = n;
  }

  close.addEventListener("click", () => api.close());
  drawer.addEventListener("click", (e) => { if (e.target === drawer) api.close(); });
  drawer.addEventListener("cancel", (e) => { e.preventDefault(); api.close(); });

  const api = {
    lines: () => state.lines.map((l) => ({ ...l, ml: l.ml || mlOf(byId[l.id]), product: byId[l.id] })),
    totals,
    extras: () => ({ note: state.note, gift: state.gift, code: state.code }),
    clear() { state = { lines: [], note: "", gift: false, code: "" }; save(); paint(); },
    open() {
      if (drawer.open) return;
      drawer.showModal();
      document.documentElement.classList.add("is-locked");
      requestAnimationFrame(() => drawer.classList.add("is-open"));
    },
    close() {
      drawer.classList.remove("is-open");
      document.documentElement.classList.remove("is-locked");
      for (const s of $$(".cart__sheet", drawer)) shut(s);
      setTimeout(() => drawer.close(), 450);
    },
    add(id, from, ml) {
      const line = state.lines.find((l) => l.id === id);
      if (line) { line.qty = Math.min(20, line.qty + 1); if (ml) line.ml = ml; }
      else state.lines.push({ id, qty: 1, ml: ml || mlOf(byId[id]) });
      save();
      paint();
      const done = () => bump(); // the cart opens only when the bag is tapped
      if (!from || !document.documentElement.classList.contains("anim")) return done();
      fly(from).then(done);
    },
  };
  document.body.append(drawer); // modules run after the page is parsed
  paint();
  return api;
})();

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
  let lastY = scrollY;
  const paintHeader = () => {
    // one navbar on every page: same colour, same icons, all the time
    header.classList.add("is-stuck");
    if (Math.abs(scrollY - lastY) < 6) return;
    header.classList.toggle("is-away", scrollY > lastY && scrollY > 160 && !open);
    lastY = scrollY;
  };
  addEventListener("scroll", paintHeader, { passive: true });
  addEventListener("resize", paintHeader);
  paintHeader();

  for (const bag of $$(".bag")) bag.addEventListener("click", (e) => { e.preventDefault(); cart.open(); });

  // search across the whole catalog, by name, house or note
  const search = $(".search"), field = $("input", search);
  const found = products.map((p) => {
    const button = el("button", { type: "button" },
      el("img", { src: thumb(p), alt: "", loading: "lazy" }),
      el("b", {}, p.name, el("small", { textContent: brandOf[p.brand].title })),
      el("span", { textContent: money(p.price) }));
    button.addEventListener("click", () => {
      search.close();
      const onPage = $(`#p-${p.id}`);
      if (!onPage) { location.href = `product.html?id=${p.id}`; return; }
      onPage.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      onPage.classList.add("is-on");
    });
    return { item: el("li", {}, button), text: `${p.name} ${brandOf[p.brand].title} ${p.notes.join(" ")}`.toLowerCase() };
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
    if (!built) { built = true; $(".search__list").append(...found.map((f) => f.item)); }
    field.value = ""; filter(); search.showModal(); field.focus();
  });
  $(".search__close").addEventListener("click", () => search.close());
}

// ---------- footer, the same on every page ----------
// The details are the ones the old site's footer carried; the shop links follow the new categories.
const STORE = {
  phone: "01099136720", whatsapp: "https://wa.me/201099136720", email: "A.salem8812@gmail.com",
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
  a.append(el("img", { src: `assets/social/${k}.png?v=1`, alt: "", width: 46, height: 46, decoding: "async" })); // the real marks, as given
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
  // no mailing list service yet: the request goes to the shop's inbox
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    location.href = `mailto:${STORE.email}?subject=${encodeURIComponent("Subscribe me to OVA news")}&body=${encodeURIComponent($("input", form).value)}`;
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
