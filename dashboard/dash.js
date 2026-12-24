// OVA owner dashboard: one module, no libraries. Data lives in Neon through /api.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && k !== "list" && k !== "form") n[k] = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
};
const ICON = {
  overview: '<path d="M4 13h7V4H4zM13 20h7v-9h-7zM4 20h7v-5H4zM13 9h7V4h-7z"/>',
  orders: '<path d="M6 3h12l2 4v14H4V7zM4 7h16M9 11h6"/>',
  products: '<path d="M9 3h6v3H9zM8 6h8l1 3v11H7V9zM7 12h10"/>',
  arrange: '<path d="M4 6h10M4 12h16M4 18h7M17 4l3 2-3 2M14 16l3 2-3 2"/>',
  inventory: '<path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',
  brands: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  discounts: '<path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01"/>',
  customers: '<path d="M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a3 3 0 0 0-2-2.8M17 5.2a3 3 0 0 1 0 5.6"/>',
  abandoned: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2M10 13l4 4M14 13l-4 4"/>',
  subscribers: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
  analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  money: '<path d="M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4"/>',
  cart: '<path d="M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pct: '<path d="M19 5 5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
  wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
};
const ico = (k) => h("span", { html: `<svg viewBox="0 0 24 24">${ICON[k] || ""}</svg>`, style: "display:inline-grid" });
const egp = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US")} EGP`;
const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-US");
const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};
const when = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const imgOf = (p) => p.image || `../assets/thumbs/${p.id}.webp?v=15`;
const bigOf = (p) => p.image || `../assets/products/${p.id}.webp?v=15`;
const waLink = (phone, text = "") => `https://wa.me/20${String(phone || "").replace(/\D/g, "").replace(/^0/, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
const STATUS = { new: "New", confirmed: "Confirmed", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled" };
const SIZES = [30, 40, 50, 100, 150, 200];

// ---------- api ----------
async function api(path, body) {
  const r = await fetch(`/api/${path}`, body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401 && path.startsWith("admin/")) { showGate(); throw new Error("Signed out"); }
  const data = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
function toast(text, bad) {
  const t = $("#toast");
  t.textContent = text; t.classList.toggle("is-bad", !!bad); t.classList.add("is-on");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 2600);
}
async function busy(btn, fn) {
  btn.classList.add("is-busy"); btn.disabled = true;
  try { return await fn(); } catch (e) { toast(e.message, true); } finally { btn.classList.remove("is-busy"); btn.disabled = false; }
}

// ---------- sign in, then the welcome ----------
function showGate() {
  $("#app").hidden = true; $("#hello").hidden = true; $("#gate").hidden = false;
  setTimeout(() => $("#gatePass").focus(), 300);
}
$("#gateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("button", e.target), err = $("#gateErr");
  err.hidden = true;
  btn.classList.add("is-busy");
  try {
    const me = await api("login", { password: $("#gatePass").value });
    welcome(me.name);
  } catch (x) {
    err.textContent = x.message; err.hidden = false;
    $("#gate").classList.remove("is-shake"); void $("#gate").offsetWidth; $("#gate").classList.add("is-shake");
  } finally { btn.classList.remove("is-busy"); }
});
function welcome(name) {
  $("#helloName").textContent = name;
  const hello = $("#hello");
  hello.hidden = false; hello.classList.remove("is-out");
  setTimeout(() => { $("#gate").hidden = true; $("#gatePass").value = ""; }, 900);
  setTimeout(() => {
    start(name);
    hello.classList.add("is-out");
    setTimeout(() => { hello.hidden = true; }, 1100);
  }, 3300);
}
$("#logout").addEventListener("click", async () => { await api("logout", {}).catch(() => {}); location.hash = ""; showGate(); });

// ---------- shell ----------
const NAV_ALIAS = { brand: "brands", category: "brands", product: "products" };
const NAV = [
  ["overview", "Overview"], ["orders", "Orders"], ["products", "Products"], ["arrange", "Arrange"], ["inventory", "Inventory"], ["brands", "Brands & categories"], "-",
  ["discounts", "Sales & coupons"], ["customers", "Customers"], ["abandoned", "Abandoned checkouts"], ["subscribers", "Stay in the know"], ["analytics", "Analytics"], "-",
  ["settings", "Settings"],
];
const badges = {};
function nav() {
  const raw = (location.hash.slice(1) || "overview").split("/")[0], here = NAV_ALIAS[raw] || raw;
  $("#nav").replaceChildren(...NAV.map((n) => n === "-" ? h("hr") : h("a", { href: `#${n[0]}`, class: here === n[0] ? "is-on" : "" }, ico(n[0]), h("span", {}, n[1]), badges[n[0]] ? h("b", {}, badges[n[0]]) : null)));
}
let started = false;
function start(name) {
  try { localStorage.setItem("ova-owner", "1"); } catch {} // js/shop.js leaves this browser out of the visitor figures
  $("#meName").textContent = name;
  $("#app").hidden = false;
  $("#app").classList.add("is-in");
  if (!started) {
    started = true;
    addEventListener("hashchange", route);
    $("#menuBtn").addEventListener("click", () => $("#app").classList.toggle("is-menu"));
    $("#search").addEventListener("keydown", (e) => { if (e.key === "Enter") { location.hash = `search/${encodeURIComponent(e.target.value.trim())}`; } });
  }
  route();
  refreshBadges();
  alertNudge();
  if (!watching) { watching = true; watchOrders(); setInterval(watchOrders, 900000); addEventListener("visibilitychange", watchOrders); navigator.serviceWorker?.register("sw.js", { scope: "./" }).catch(() => {}); }
}
let watching = false;
// a bar that keeps asking until this device rings for new orders
const deviceName = () => { const u = navigator.userAgent; const os = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "Device"; const br = /EdgA?\//.test(u) ? "Edge" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /CriOS|Chrome/.test(u) ? "Chrome" : /Firefox|FxiOS/.test(u) ? "Firefox" : "Safari"; return `${os} · ${br}`; };
// what this phone or laptop needs before it can ring, in plain steps
function alertBlocker() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (ios && !standalone) return "On iPhone, alerts only work from the Home Screen app: tap the Share button in Safari, choose \u201cAdd to Home Screen\u201d, open OVA from the new icon, sign in, then tap Turn on alerts.";
  if (ios && !("PushManager" in window)) return "This iPhone needs iOS 16.4 or newer for alerts: update it from Settings \u2192 General \u2192 Software Update.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return /FBAN|FBAV|Instagram|WhatsApp/.test(navigator.userAgent) ? "This in-app browser can't show alerts: open the dashboard in Chrome or Safari." : "This browser can't show alerts: open the dashboard in Chrome (Android, laptop) or as a Home Screen app (iPhone).";
  if (Notification.permission === "denied") return ios ? "Notifications were blocked: open iPhone Settings \u2192 Notifications \u2192 OVA, turn on Allow Notifications and Sounds, then come back and tap Turn on alerts." : "Notifications were blocked for this site: tap the lock icon next to the address \u2192 Permissions (Site settings) \u2192 Notifications \u2192 Allow, then tap Turn on alerts.";
  return "";
}
async function alertNudge() {
  if ($("#nudge") || await alertsState().catch(() => false)) return;
  const go = h("button", { class: "btn btn--cream", type: "button" }, h("span", {}, "Turn on alerts"));
  const msg = h("p", {}), x = h("button", { class: "nudge__x", type: "button", "aria-label": "Hide", onclick: () => bar.remove() }, "\u00d7");
  const bar = h("div", { class: "nudge", id: "nudge" }, msg, go, x);
  const paint = (err) => {
    const why = err || alertBlocker();
    msg.replaceChildren(h("b", {}, "New order alerts are off on this device. "), why ? h("span", { class: "nudge__why" }, why) : "Turn them on to get a loud notification for every order, even with the dashboard closed.");
  };
  paint();
  go.addEventListener("click", async () => {
    go.disabled = true; go.classList.add("is-busy");
    try { await alertsOn(); bar.remove(); toast("Alerts are on. Every new order will ring here."); }
    catch (e) { paint(alertBlocker() || `It did not work: ${e.message || e}. Send this message to your developer.`); }
    finally { go.disabled = false; go.classList.remove("is-busy"); }
  });
  document.body.append(bar);
}
async function refreshBadges() {
  try {
    const [orders, leads] = await Promise.all([api("admin/orders?status=new"), api("admin/leads")]);
    badges.orders = orders.length || null; badges.abandoned = leads.length || null;
    nav();
  } catch { /* the badges are a nicety */ }
}
const VIEWS = {};
async function route() {
  $("#app").classList.remove("is-menu");
  const [name, ...rest] = (location.hash.slice(1) || "overview").split("/");
  nav();
  const view = $("#view");
  view.replaceChildren(h("div", { class: "skeleton" }));
  try {
    const node = await (VIEWS[name] || VIEWS.overview)(...rest.map(decodeURIComponent));
    if ((location.hash.slice(1) || "overview").split("/")[0] !== name) return;
    view.replaceChildren(...[].concat(node).filter((n) => n != null && n !== false));
    scrollTo({ top: 0, behavior: "instant" });
  } catch (e) {
    if (e.message !== "Signed out") view.replaceChildren(h("div", { class: "card empty" }, e.message));
  }
}
const head = (title, sub, ...tools) => h("div", { class: "head" }, h("div", {}, h("h1", {}, title), sub ? h("p", {}, sub) : null), tools.length ? h("div", { class: "head__tools" }, ...tools) : null);

// ---------- charts (plain SVG) ----------
function lineChart(labels, series, { money = true, height = 260 } = {}) {
  const W = 760, H = height, L = 54, B = 26, T = 12, R = 10;
  const top = Math.max(...series.flatMap((s) => s.data), 0), max = top <= 0 ? (money ? 1000 : 4) : top < 4 ? 4 : top * 1.12;
  const x = (i) => L + (labels.length < 2 ? (W - L - R) / 2 : i * (W - L - R) / (labels.length - 1));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const svg = [`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`];
  for (let k = 0; k <= 4; k++) {
    const v = max * k / 4, yy = y(v);
    svg.push(`<line class="axis" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${v >= 1000 ? `${Math.round(v / 1000)}K` : Math.round(v)}</text>`);
  }
  const step = Math.ceil(labels.length / 7);
  labels.forEach((l, i) => { if (i % step === 0 || i === labels.length - 1) svg.push(`<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${l}</text>`); });
  for (const s of series) {
    const pts = s.data.map((v, i) => [x(i), y(v)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const len = pts.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0) + 10;
    if (s.area) svg.push(`<path class="area" fill="${s.color}" d="${d} L${x(s.data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z"/>`);
    svg.push(`<path class="ln" stroke="${s.color}" style="--len:${len}" d="${d}"/>`);
  }
  svg.push(`<line class="hover" stroke="#360a1b" stroke-dasharray="3 4" y1="${T}" y2="${H - B}" x1="-10" x2="-10"/></svg>`);
  const box = h("div", { class: "chart", html: svg.join("") });
  const tip = h("div", { class: "chart__tip" });
  box.append(tip);
  box.addEventListener("pointermove", (e) => {
    const r = box.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * W;
    const i = Math.max(0, Math.min(labels.length - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, labels.length - 1)))));
    const line = $(".hover", box); line.setAttribute("x1", x(i)); line.setAttribute("x2", x(i));
    tip.innerHTML = `${labels[i]}${series.map((s) => `<b style="color:${s.tipColor || "#fff"}">${s.name}: ${money && s.money !== false ? egp(s.data[i]) : num(s.data[i])}</b>`).join("")}`;
    tip.style.left = `${x(i) / W * 100}%`; tip.style.top = `${y(Math.max(...series.map((s) => s.data[i]))) / H * 100}%`; tip.style.opacity = 1;
  });
  box.addEventListener("pointerleave", () => { tip.style.opacity = 0; });
  return box;
}
function barChart(labels, data, color = "#360a1b", height = 200) {
  const W = 760, H = height, B = 24, T = 10, max = Math.max(1, ...data) * 1.1, bw = (W - 20) / Math.max(1, data.length);
  const step = Math.ceil(labels.length / 7);
  const bars = data.map((v, i) => {
    const hh = (H - T - B) * v / max;
    return `<rect class="bar" style="animation-delay:${i * 18}ms" x="${10 + i * bw + bw * .18}" y="${H - B - hh}" width="${bw * .64}" height="${Math.max(0, hh)}" rx="4" fill="${color}"><title>${labels[i]}: ${num(v)}</title></rect>`
      + (i % step === 0 ? `<text x="${10 + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${labels[i]}</text>` : "");
  });
  return h("div", { class: "chart", html: `<svg viewBox="0 0 ${W} ${H}">${bars.join("")}</svg>` });
}
function donut(parts) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1, C = 2 * Math.PI * 52;
  let at = 0;
  const rings = parts.filter((p) => p.value > 0).map((p) => { const len = p.value / total * C; const c = `<circle r="52" cx="75" cy="75" stroke="${p.color}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-at}"/>`; at += len; return c; });
  return h("div", { class: "donut" },
    h("div", { html: `<svg viewBox="0 0 150 150"><circle r="52" cx="75" cy="75" stroke="#f4ebe0"/>${rings.join("")}</svg>` }),
    h("ul", {}, parts.map((p) => h("li", {}, h("i", { style: `background:${p.color}` }), p.label, h("b", {}, num(p.value))))));
}
function spark(data, color) {
  const max = Math.max(1, ...data), W = 90, H = 34;
  const d = data.map((v, i) => `${i ? "L" : "M"}${(i * W / Math.max(1, data.length - 1)).toFixed(1)} ${(H - 2 - (H - 4) * v / max).toFixed(1)}`).join(" ");
  return h("div", { class: "spark", html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:100%"><path d="${d}" stroke="${color}" stroke-width="2" fill="none"/></svg>` });
}
function countUp(node, to, fmt) {
  const t0 = performance.now(), dur = 1100;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); node.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function stat({ label, value, money, icon, delta, trend, wine }) {
  const n = h("div", { class: `stat__num${money ? " is-money" : ""}` }, "0");
  countUp(n, value, money ? egp : (v) => (typeof value === "string" ? value : num(v)));
  if (typeof value === "string") n.textContent = value;
  const d = delta == null ? null : h("span", { class: `delta ${delta > 0 ? "up" : delta < 0 ? "down" : "flat"}` }, `${delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} ${Math.abs(delta).toFixed(1)}%`, h("span", { style: "font-weight:400;color:var(--muted)" }, " vs last period"));
  return h("div", { class: `card stat${wine ? " stat--wine" : ""}` }, h("div", { class: "stat__ico" }, ico(icon)), h("div", { class: "stat__label" }, label), n, d, trend ? spark(trend, money ? "#138a4b" : "#360a1b") : null);
}
const change = (now, prev) => (prev ? (now - prev) / prev * 100 : now ? 100 : 0);
const pill = (status) => h("span", { class: `pill s-${status}` }, STATUS[status] || status);

// ---------- Overview ----------
VIEWS.overview = async (range = "30") => {
  const d = await api(`admin/overview?days=${range}`);
  const pick = h("select", { class: "pick", onchange: (e) => { location.hash = `overview/${e.target.value}`; } },
    [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"]].map(([v, t]) => h("option", { value: v, selected: v === range }, t)));
  const labels = d.byDay.map((r) => new Date(r.day).toLocaleDateString("en-GB", { day: "numeric", month: "short" }));
  const conv = d.visits.visitors ? d.now.orders / d.visits.visitors * 100 : 0;
  const by = Object.fromEntries(d.byStatus.map((s) => [s.status, s.n]));
  return [
    head("Overview", "What is happening in your store", pick),
    h("div", { class: "grid g4" },
      stat({ label: "Money collected", value: d.now.collected, money: true, icon: "money", delta: change(d.now.collected, d.prev.collected), trend: d.byDay.map((r) => r.collected), wine: true }),
      stat({ label: "Orders value (not cancelled)", value: d.now.booked, money: true, icon: "cart", delta: change(d.now.booked, d.prev.booked), trend: d.byDay.map((r) => r.booked) }),
      stat({ label: "Orders", value: d.now.orders, icon: "orders", delta: change(d.now.orders, d.prev.orders), trend: d.byDay.map((r) => r.orders) }),
      stat({ label: "Visitors", value: d.visits.visitors, icon: "eye", trend: d.byDay.map((r) => r.visitors) })),
    h("div", { class: "grid g4", style: "margin-top:16px" },
      stat({ label: "Confirmed orders", value: d.now.confirmed, icon: "check" }),
      stat({ label: "Delivered & paid", value: d.now.done, icon: "truck" }),
      stat({ label: "Conversion rate", value: `${conv.toFixed(2)}%`, icon: "pct" }),
      stat({ label: "Abandoned checkouts", value: d.leads.n, icon: "abandoned" })),
    h("div", { class: "grid g21", style: "margin-top:16px" },
      h("div", { class: "card" }, h("h2", {}, "Revenue", h("small", {}, "money collected vs orders value")),
        lineChart(labels, [
          { name: "Orders value", data: d.byDay.map((r) => r.booked), color: "#360a1b", area: true, tipColor: "#f4ebe0" },
          { name: "Collected", data: d.byDay.map((r) => r.collected), color: "#138a4b", tipColor: "#8ff0b8" },
        ]),
        h("div", { class: "legend" }, h("span", {}, h("i", { style: "background:#360a1b" }), "Orders value"), h("span", {}, h("i", { style: "background:#138a4b" }), "Collected"))),
      h("div", { class: "card" }, h("h2", {}, "Orders by status"),
        donut([
          { label: "New", value: by.new || 0, color: "#2b5fb8" }, { label: "Confirmed", value: by.confirmed || 0, color: "#b86b00" },
          { label: "On its way", value: by.shipped || 0, color: "#6b3fb8" }, { label: "Delivered", value: by.delivered || 0, color: "#138a4b" },
          { label: "Cancelled", value: by.cancelled || 0, color: "#d1203a" },
        ]))),
    h("div", { class: "grid g2", style: "margin-top:16px" },
      h("div", { class: "card" }, h("h2", {}, "Recent orders", h("small", {}, h("a", { href: "#orders" }, "View all →"))),
        d.recent.length ? h("div", { class: "table-wrap", style: "border:0" }, h("table", {}, h("tbody", {}, d.recent.map((o) =>
          h("tr", { class: "is-link", onclick: () => openOrder(o.id) }, h("td", {}, h("b", {}, o.id), h("br"), h("small", { style: "color:var(--muted)" }, ago(o.created))), h("td", {}, o.name), h("td", {}, pill(o.status)), h("td", { class: "num money" }, egp(o.total))))))) : h("p", { class: "empty" }, "No orders yet")),
      h("div", { class: "card" }, h("h2", {}, "Best sellers"),
        d.top.length ? h("ul", { class: "list" }, d.top.map((t, i) => h("li", {}, h("span", { class: "rank" }, i + 1), h("img", { class: "thumb", src: `../assets/thumbs/${t.id}.webp?v=15`, alt: "" }), h("div", {}, h("b", {}, t.name), h("br"), h("small", { style: "color:var(--muted)" }, `${t.qty} sold`)), h("span", { class: "r money" }, egp(t.revenue))))) : h("p", { class: "empty" }, "Nothing sold in this period"))),
    h("div", { class: "grid g2", style: "margin-top:16px" },
      h("div", { class: "card" }, h("h2", {}, "Visitors per day"), barChart(labels, d.byDay.map((r) => r.visitors))),
      h("div", { class: "card" }, h("h2", {}, "Low stock", h("small", {}, h("a", { href: "#inventory" }, "Inventory →"))),
        d.lowStock.length ? h("ul", { class: "list" }, d.lowStock.map((s) => h("li", {}, h("img", { class: "thumb", src: `../assets/thumbs/${s.id}.webp?v=15`, alt: "" }), h("div", {}, h("b", {}, s.name), h("br"), h("small", {}, `${s.ml} ml`)), h("span", { class: `r pill ${s.stock ? "s-confirmed" : "s-out"}` }, s.stock ? `${s.stock} left` : "Out of stock")))) : h("p", { class: "empty" }, "Every bottle is well stocked"))),
  ];
};

// ---------- Orders ----------
VIEWS.orders = async (status = "all") => {
  const all = await api("admin/orders");
  const count = (s) => all.filter((o) => s === "all" || o.status === s).length;
  const rows = all.filter((o) => status === "all" || o.status === status);
  const tabs = h("div", { class: "tabs" }, ["all", "new", "confirmed", "shipped", "delivered", "cancelled"].map((s) =>
    h("button", { class: s === status ? "is-on" : "", onclick: () => { location.hash = `orders/${s}`; } }, s === "all" ? "All" : STATUS[s], h("span", {}, count(s)))));
  return [
    head("Orders", `${all.length} orders in total`),
    tabs,
    h("div", { class: "table-wrap", style: "margin-top:16px" }, rows.length ? h("table", {},
      h("thead", {}, h("tr", {}, ["Order", "Customer", "Items", "Payment", "Status", "Total"].map((t, i) => h("th", { class: i === 5 ? "num" : "" }, t)))),
      h("tbody", {}, rows.map((o) => h("tr", { class: "is-link", onclick: () => openOrder(o.id) },
        h("td", {}, h("b", {}, o.id), h("br"), h("small", { style: "color:var(--muted)" }, when(o.created))),
        h("td", {}, h("b", {}, o.customer.name), h("br"), h("small", { style: "color:var(--muted)" }, `${o.customer.city} · 0${String(o.customer.phone).replace(/^0/, "")}`)),
        h("td", {}, `${o.items.reduce((s, i) => s + i.qty, 0)} bottles`),
        h("td", {}, { cod: "Cash on delivery", instapay: "InstaPay", wallet: "Wallet" }[o.payment.method] || o.payment.method, o.payment.hasProof ? h("small", { style: "display:block;color:var(--green)" }, "Screenshot attached") : null),
        h("td", {}, pill(o.status), o.paid ? h("span", { class: "pill s-paid", style: "margin-left:6px" }, "Paid") : null),
        h("td", { class: "num money" }, egp(o.totals.total)))))) : h("p", { class: "empty" }, "No orders here yet")),
  ];
};
async function openOrder(id) {
  const panel = drawer(h("div", { class: "skeleton" }));
  const o = await api(`admin/order?id=${encodeURIComponent(id)}`);
  const flow = ["new", "confirmed", "shipped", "delivered"];
  const at = flow.indexOf(o.status);
  const set = async (patch, btn) => busy(btn, async () => { await api("admin/order-status", { id, ...patch }); toast("Order updated"); openOrder(id); route(); refreshBadges(); });
  const c = o.customer;
  panel.replaceChildren(
    h("div", { class: "drawer__head" }, h("h2", {}, o.id), pill(o.status), h("button", { class: "icon-btn", onclick: closeDrawer, "aria-label": "Close" }, ico("close"))),
    h("p", { style: "color:var(--muted);margin:-10px 0 16px" }, when(o.created)),
    h("div", { class: "steps" }, flow.map((s, i) => h("button", { class: i <= at ? "is-done" : "", onclick: (e) => set({ status: s }, e.currentTarget) }, STATUS[s]))),
    h("div", { style: "display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px" },
      h("label", { class: "switch" }, h("input", { type: "checkbox", checked: o.paid, onchange: (e) => set({ paid: e.target.checked }, e.target) }), h("i"), "Money received"),
      h("a", { class: "btn btn--sm btn--ghost", href: waLink(c.phone, `Hello ${c.name.split(" ")[0]}, this is OVA about your order ${o.id}.`), target: "_blank" }, ico("wa"), h("span", {}, "WhatsApp")),
      o.status !== "cancelled" ? h("button", { class: "btn btn--sm btn--danger", onclick: (e) => { if (confirm("Cancel this order? The bottles go back into stock.")) set({ status: "cancelled" }, e.currentTarget); } }, h("span", {}, "Cancel order")) : h("button", { class: "btn btn--sm btn--ghost", onclick: (e) => set({ status: "new" }, e.currentTarget) }, h("span", {}, "Restore order"))),
    h("div", { class: "card", style: "margin-bottom:14px" }, h("h2", {}, "Items"),
      h("ul", { class: "list" }, o.items.map((i) => h("li", {}, h("img", { class: "thumb", src: `../assets/thumbs/${i.id}.webp?v=15`, alt: "" }), h("div", {}, h("b", {}, i.name), h("br"), h("small", { style: "color:var(--muted)" }, `${i.ml} ${i.set ? "pieces" : "ml"}${i.box ? " · WITH BOX" : ""} · ${i.qty} × ${egp(i.price)}`), i.was ? h("small", { class: "price-was" }, egp(i.was)) : null), h("span", { class: "r" }, egp(i.qty * i.price))))),
      h("hr", { style: "border:0;border-top:1px solid var(--line);margin:14px 0" }),
      h("dl", { class: "kv" },
        h("dt", {}, "Subtotal"), h("dd", {}, egp(o.totals.gross)),
        o.totals.gift ? [h("dt", {}, "Offer gift"), h("dd", { class: "neg" }, `− ${egp(o.totals.gift)}`)] : null,
        o.totals.coupon ? [h("dt", {}, `Coupon ${o.coupon || ""}`), h("dd", { class: "neg" }, `− ${egp(o.totals.coupon)}`)] : null,
        h("dt", {}, h("b", {}, "Total")), h("dd", { class: "money" }, egp(o.totals.total)))),
    h("div", { class: "card", style: "margin-bottom:14px" }, h("h2", {}, "Customer"),
      h("dl", { class: "kv" }, h("dt", {}, "Name"), h("dd", {}, c.name), h("dt", {}, "Phone"), h("dd", {}, h("a", { href: `tel:0${String(c.phone).replace(/^0/, "")}` }, `0${String(c.phone).replace(/^0/, "")}`)),
        h("dt", {}, "Address"), h("dd", {}, `${c.address}, ${c.area}, ${c.city}`), c.notes ? [h("dt", {}, "Notes"), h("dd", {}, c.notes)] : null,
        o.extras?.gift ? [h("dt", {}, "Gift wrap"), h("dd", {}, "Yes")] : null, o.extras?.note ? [h("dt", {}, "Order note"), h("dd", {}, o.extras.note)] : null)),
    h("div", { class: "card", style: "margin-bottom:14px" }, h("h2", {}, "Payment"),
      h("dl", { class: "kv" }, h("dt", {}, "Method"), h("dd", {}, { cod: "Cash on delivery", instapay: "InstaPay", wallet: "Mobile wallet" }[o.payment.method]),
        o.payment.from ? [h("dt", {}, "Sent from"), h("dd", {}, o.payment.from)] : null, o.payment.amount ? [h("dt", {}, "Amount sent"), h("dd", {}, `${o.payment.amount} EGP`)] : null),
      o.proof ? [h("p", { style: "margin:14px 0 8px;font-weight:500" }, "Transfer screenshot"), h("img", { class: "proof", src: o.proof, alt: "Transfer screenshot", onclick: () => zoom(o.proof) })] : o.payment.method !== "cod" ? h("p", { class: "note", style: "margin-top:12px" }, "No screenshot") : null),
    h("button", { class: "btn btn--sm btn--danger", onclick: async (e) => { if (!confirm("Delete this order for good?")) return; await busy(e.currentTarget, () => api("admin/order-delete", { id })); closeDrawer(); route(); } }, h("span", {}, "Delete order")),
  );
}
function drawer(content) {
  const d = $("#drawer"), p = $("#drawerPanel");
  d.hidden = false; p.replaceChildren(content);
  d.onclick = (e) => { if (e.target === d) closeDrawer(); };
  return p;
}
function closeDrawer() { $("#drawer").hidden = true; }
addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDrawer(); $("#zoom").hidden = true; } });
function zoom(src) { const z = $("#zoom"); $("img", z).src = src; z.hidden = false; z.onclick = () => { z.hidden = true; }; }

// ---------- Products ----------
let cache = {};
async function load(key, path, fresh) { if (fresh || !cache[key]) cache[key] = await api(path); return cache[key]; }
const fresh = () => { cache = {}; };
VIEWS.products = async (q = "") => {
  const [list, brands] = await Promise.all([load("products", "admin/products", true), load("brands", "admin/brands")]);
  const B = Object.fromEntries(brands.map((b) => [b.key, b.title]));
  const search = h("input", { class: "pick", type: "search", placeholder: "Search products", value: q });
  const brandPick = h("select", { class: "pick" }, h("option", { value: "" }, "All brands"), brands.map((b) => h("option", { value: b.key }, b.title)));
  const showPick = h("select", { class: "pick" }, [["all", "All"], ["on", "Live"], ["off", "Hidden"], ["out", "Out of stock"], ["sale", "On sale"]].map(([v, t]) => h("option", { value: v }, t)));
  const body = h("tbody");
  const paint = () => {
    const s = search.value.trim().toLowerCase();
    const rows = list.filter((p) => (!s || p.name.toLowerCase().includes(s) || String(p.id) === s) && (!brandPick.value || p.brand === brandPick.value)
      && ({ all: true, on: p.active, off: !p.active, out: p.sizes.filter((z) => z.active).every((z) => z.stock <= 0), sale: p.sale > 0 || p.sizes.some((z) => z.active && z.sale) }[showPick.value]));
    body.replaceChildren(...rows.map((p) => {
      const on = p.sizes.filter((z) => z.active), stock = on.reduce((a, z) => a + z.stock, 0);
      return h("tr", { class: "is-link", onclick: () => { location.hash = `product/${p.id}`; } },
        h("td", {}, h("div", { class: "who" }, h("img", { class: "thumb", src: imgOf(p), alt: "", loading: "lazy" }), h("div", {}, h("b", {}, p.name), h("small", {}, `#${p.id} · ${B[p.brand] || p.brand}`)))),
        h("td", {}, on.map((z) => `${z.ml}`).join(" · ") + " ml"),
        h("td", { class: "num" }, on.length ? (() => { const z = on[0], pct = Math.max(z.sale, p.sale); return pct ? [h("span", { class: "price-now" }, egp(z.price * (100 - pct) / 100)), h("span", { class: "price-was" }, egp(z.price))] : egp(z.price); })() : "—"),
        h("td", { class: "num" }, h("span", { class: `pill ${stock <= 0 ? "s-out" : stock <= 2 ? "s-confirmed" : "s-on"}` }, stock <= 0 ? "Out of stock" : `${stock} in stock`)),
        h("td", {}, h("span", { class: `pill ${p.active ? "s-on" : "s-off"}` }, p.active ? "Live" : "Hidden")));
    }));
  };
  for (const n of [search, brandPick, showPick]) n.addEventListener("input", paint);
  paint();
  return [
    head("Products", `${list.filter((p) => p.active).length} live · ${list.length} in total`, search, brandPick, showPick, h("a", { class: "btn", href: "#product/new" }, ico("plus"), h("span", {}, "Add product"))),
    h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Product"), h("th", {}, "Sizes"), h("th", { class: "num" }, "Price"), h("th", { class: "num" }, "Stock"), h("th", {}, "Status"))), body)),
  ];
};

// image files are shrunk in the browser before upload: small files, small bills
async function shrink(file, max = 1400) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = h("canvas", { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", .84);
}
const readAs = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
async function upload(file) {
  if (file.type.startsWith("image/")) return (await api("admin/media", { data: await shrink(file) })).url;
  if (file.type === "video/mp4") {
    if (file.size > 3e6) throw new Error("Videos must be MP4 under 3 MB. For longer films, paste a link instead.");
    return (await api("admin/media", { data: await readAs(file) })).url;
  }
  throw new Error("Use an image or an MP4 video");
}

VIEWS.product = async (id) => {
  const [list, brands] = await Promise.all([load("products", "admin/products"), load("brands", "admin/brands", true)]);
  const isNew = id === "new";
  const p = isNew
    ? { id: 0, name: "", brand: brands[0]?.key, gender: "unisex", origin: "designer", notes: [], pyramid: {}, is_new: true, active: true, description: "", image: null, media: [], sale: 0, sizes: [] }
    : structuredClone(list.find((x) => String(x.id) === String(id)));
  if (!p) throw new Error("That product was not found");
  const sizes = [...new Set([...(p.pieces ? [] : SIZES), ...p.sizes.map((z) => z.ml)])].sort((a, b) => a - b).map((ml) => p.sizes.find((z) => z.ml === ml) || { ml, active: false, price: p.sizes[0]?.price || 0, stock: 0, sale: 0 });
  let media = [...(p.media || [])], image = p.image;

  const mainImg = h("img", { src: image || (isNew ? "" : bigOf(p)), alt: "" });
  const mainFile = h("input", { class: "file", type: "file", accept: "image/*" });
  mainFile.addEventListener("change", async () => {
    const f = mainFile.files[0]; if (!f) return;
    try { toast("Uploading…"); image = await upload(f); mainImg.src = image; toast("Main photo ready, save to publish"); } catch (e) { toast(e.message, true); }
  });
  const gallery = h("div", { class: "gallery" });
  const paintGallery = () => {
    const tiles = media.map((m, i) => {
      const fig = h("figure", { draggable: true, "data-i": i },
        m.type === "video" ? (/\.(mp4|webm)(\?|$)|\/api\/media/.test(m.url) ? h("video", { src: m.url, muted: true, playsInline: true }) : h("div", { style: "display:grid;place-items:center;height:100%;font-size:11px;padding:6px;text-align:center" }, "Video link")) : h("img", { src: m.url, alt: "" }),
        h("em", {}, m.type === "video" ? "Video" : `Photo ${i + 1}`),
        h("button", { type: "button", "aria-label": "Remove", onclick: () => { media.splice(i, 1); paintGallery(); } }, "×"));
      fig.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", i));
      fig.addEventListener("dragover", (e) => e.preventDefault());
      fig.addEventListener("drop", (e) => { e.preventDefault(); const from = Number(e.dataTransfer.getData("text/plain")); const [m2] = media.splice(from, 1); media.splice(i, 0, m2); paintGallery(); });
      return fig;
    });
    const add = h("label", { class: "add-tile" }, ico("upload"), "Add photos or video", h("input", { class: "file", type: "file", accept: "image/*,video/mp4", multiple: true, onchange: async (e) => {
      for (const f of e.target.files) { try { toast("Uploading…"); media.push({ type: f.type.startsWith("video") ? "video" : "image", url: await upload(f) }); paintGallery(); } catch (x) { toast(x.message, true); } }
      toast("Added, save to publish");
    } }));
    const link = h("button", { type: "button", class: "add-tile", onclick: () => { const url = prompt("Paste a video link (MP4 or YouTube)"); if (url) { media.push({ type: "video", url: url.trim() }); paintGallery(); } } }, ico("plus"), "Video link");
    gallery.replaceChildren(...tiles, add, link);
  };
  paintGallery();

  const f = (label, input) => h("label", { class: "f" }, h("span", {}, label), input);
  const name = h("input", { value: p.name, required: true });
  const brand = h("select", {}, brands.map((b) => h("option", { value: b.key, selected: b.key === p.brand }, b.title)));
  const gender = h("select", {}, [["men", "Men"], ["women", "Women"], ["unisex", "Unisex (Men & Women)"]].map(([v, t]) => h("option", { value: v, selected: v === p.gender }, t)));
  const origin = h("select", {}, [["designer", "Niche & Designer"], ["east", "Middle Eastern"]].map(([v, t]) => h("option", { value: v, selected: v === p.origin }, t)));
  const desc = h("textarea", { value: p.description || "", placeholder: "Optional: shown on the product page" });
  const chipInput = (values) => {
    const box = h("div", { class: "chips" }), input = h("input", { placeholder: "Type and press Enter" });
    const paint = () => box.replaceChildren(...values.map((v, i) => h("span", {}, v, h("button", { type: "button", onclick: () => { values.splice(i, 1); paint(); } }, "×"))), input);
    input.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === ",") && input.value.trim()) { e.preventDefault(); values.push(input.value.trim()); input.value = ""; paint(); input.focus(); } });
    paint();
    return box;
  };
  const notes = [...(p.notes || [])], top = [...(p.pyramid?.top || [])], mid = [...(p.pyramid?.middle || [])], base = [...(p.pyramid?.base || [])];
  const isNewArr = h("input", { type: "checkbox", checked: p.is_new }), live = h("input", { type: "checkbox", checked: p.active });
  const sale = h("input", { type: "number", min: 0, max: 90, value: p.sale || 0 });
  const boxOn = h("input", { type: "checkbox", checked: !!p.box }), boxPrice = h("input", { type: "number", min: 0, value: p.box_price || 0 });
  const pieces = h("input", { type: "number", min: 0, value: p.pieces || "", placeholder: "Empty for a single perfume" }), was = h("input", { type: "number", min: 0, value: p.was || "", placeholder: "Optional" });

  const sizeRows = sizes.map((z) => {
    const on = h("input", { type: "checkbox", checked: z.active }), price = h("input", { type: "number", min: 0, value: z.price }), stock = h("input", { type: "number", min: 0, value: z.stock }), s = h("input", { type: "number", min: 0, max: 90, value: z.sale || 0 });
    const shown = h("td", { class: "num" });
    const tr = h("tr", { class: z.active ? "" : "is-off" }, h("td", {}, h("span", { class: "ml" }, z.ml, h("small", {}, "ML"))), h("td", {}, h("label", { class: "switch" }, on, h("i"))), h("td", {}, price), h("td", {}, stock), h("td", {}, s), shown);
    const sync = () => {
      tr.classList.toggle("is-off", !on.checked);
      const pct = Math.max(Number(s.value) || 0, Number(sale.value) || 0);
      shown.replaceChildren(...(pct ? [h("span", { class: "price-now" }, egp(price.value * (100 - pct) / 100)), h("span", { class: "price-was" }, egp(price.value))] : [egp(price.value)]));
    };
    for (const n of [on, price, s, sale]) n.addEventListener("input", sync);
    sync();
    z.read = () => ({ ml: z.ml, active: on.checked, price: Number(price.value) || 0, stock: Number(stock.value) || 0, sale: Number(s.value) || 0 });
    return tr;
  });

  const save = h("button", { class: "btn", type: "button" }, h("span", {}, isNew ? "Create product" : "Save changes"));
  save.addEventListener("click", () => busy(save, async () => {
    const payload = {
      id: p.id, name: name.value.trim(), brand: brand.value, gender: gender.value, origin: origin.value, description: desc.value,
      notes, pyramid: top.length || mid.length || base.length ? { top, middle: mid, base } : p.pyramid?.all ? { all: p.pyramid.all } : {},
      longevity: p.longevity, sillage: p.sillage, isNew: isNewArr.checked, active: live.checked, image, media, sale: Number(sale.value) || 0, pieces: Number(pieces.value) || 0, was: Number(was.value) || 0, box: boxOn.checked, boxPrice: Number(boxPrice.value) || 0,
      sizes: sizes.map((z) => z.read()),
    };
    if (!payload.sizes.some((z) => z.active)) throw new Error("Turn on at least one size");
    if (isNew && !image) throw new Error("Add the main photo first");
    const r = await api("admin/product", payload);
    fresh(); toast("Saved. The store updates within a minute.");
    if (isNew) location.hash = `product/${r.id}`; else route();
  }));
  const del = isNew ? null : h("button", { class: "btn btn--danger", type: "button", onclick: (e) => { if (confirm("Hide this product from the store?")) busy(e.currentTarget, async () => { await api("admin/product-delete", { id: p.id }); fresh(); location.hash = "products"; }); } }, h("span", {}, "Hide product"));

  return [
    head(isNew ? "New product" : p.name, isNew ? "Add a perfume to the store" : `#${p.id}`, h("a", { class: "btn btn--ghost", href: "#products" }, h("span", {}, "← All products")), isNew ? null : h("a", { class: "btn btn--ghost", href: `../product.html?id=${p.id}`, target: "_blank" }, h("span", {}, "Open in store"))),
    h("div", { class: "ed" },
      h("div", { class: "ed__media" },
        h("div", { class: "ed__main" }, mainImg, h("label", { class: "btn btn--sm" }, ico("upload"), h("span", {}, "Change photo"), mainFile)),
        h("p", { style: "font-size:12px;color:var(--muted)" }, "Extra photos and videos show on the product page under the main photo. Drag to reorder."),
        gallery),
      h("div", { class: "form" },
        h("div", { class: "card form" }, h("h2", {}, "Details"),
          f("Name", name),
          h("div", { class: "row2" }, f("Brand", brand), f("For", gender)),
          h("div", { class: "row2" }, f("Category", origin), h("div", { class: "f" }, h("span", {}, "Visibility"), h("div", { style: "display:flex;gap:18px;flex-wrap:wrap;padding-top:8px" }, h("label", { class: "switch" }, live, h("i"), "Live in store"), h("label", { class: "switch" }, isNewArr, h("i"), "New arrival")))),
          h("div", { class: "row2" }, h("div", { class: "f" }, h("span", {}, "Box"), h("label", { class: "switch", style: "padding-top:8px" }, boxOn, h("i"), "Sell with box too"), h("small", { style: "color:var(--muted)" }, "Off: sold without box only. On: the customer chooses with or without box.")), f("Extra for the box (EGP)", boxPrice)),
          h("div", { class: "row2" }, f("Gift set: pieces inside", pieces), f("Old price shown crossed out (EGP)", was)),
          f("Description", desc)),
        h("div", { class: "card form" }, h("h2", {}, "Sizes, prices & stock", h("small", {}, "turn a size on to sell it")),
          h("div", { class: "table-wrap" }, h("table", { class: "sizes-t" }, h("thead", {}, h("tr", {}, ["Size", "On", "Price (EGP)", "Stock", "Sale %", "Customer pays"].map((t) => h("th", {}, t)))), h("tbody", {}, sizeRows))),
          h("div", { class: "row2" }, f("Sale on the whole product (%)", sale), h("p", { class: "note", style: "align-self:end" }, "A sale shows the new price in red and the old one crossed out, on the card and the product page. The biggest sale wins (size, product or whole store)."))),
        h("div", { class: "card form" }, h("h2", {}, "Notes"),
          f("Card notes", chipInput(notes)),
          h("div", { class: "row3" }, f("Top", chipInput(top)), f("Heart", chipInput(mid)), f("Base", chipInput(base)))),
        h("div", { class: "savebar" }, del, save))),
  ];
};

// ---------- Arrange: drag and drop the order products appear in ----------
function sortable(list, onChange) {
  let drag = null;
  list.addEventListener("pointerdown", (e) => {
    const li = e.target.closest("li"); if (!li || e.button) return;
    e.preventDefault();
    drag = li; li.classList.add("is-drag"); li.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("li");
      if (over && over !== drag && over.parentNode === list) {
        const r = over.getBoundingClientRect(), after = (list.classList.contains("handle-list") ? ev.clientY > r.top + r.height / 2 : ev.clientX > r.left + r.width / 2 || ev.clientY > r.bottom - 6);
        over[after ? "after" : "before"](drag);
        onChange?.();
      }
      if (ev.clientY < 80) scrollBy(0, -12); if (ev.clientY > innerHeight - 60) scrollBy(0, 12);
    };
    const up = () => { drag?.classList.remove("is-drag"); drag = null; li.removeEventListener("pointermove", move); li.removeEventListener("pointerup", up); li.removeEventListener("pointercancel", up); onChange?.(true); };
    li.addEventListener("pointermove", move); li.addEventListener("pointerup", up); li.addEventListener("pointercancel", up);
  });
}
VIEWS.arrange = async (which = "home:arrivals") => {
  const [list, brands, cats, places] = await Promise.all([load("products", "admin/products", true), load("brands", "admin/brands"), load("cats", "admin/categories"), api("admin/placements")]);
  const live = list.filter((p) => p.active);
  const TESTS = { "home:arrivals": (p) => p.is_new, "cat:all": () => true, "cat:men": (p) => p.gender !== "women", "cat:women": (p) => p.gender !== "men", "cat:designer": (p) => p.origin === "designer", "cat:east": (p) => p.origin === "east" };
  const test = TESTS[which] || ((p) => p.brand === which.slice(6));
  const saved = places.filter((x) => x.list === which).map((x) => x.product_id);
  const items = live.filter(test).sort((a, b) => { const ia = saved.indexOf(a.id), ib = saved.indexOf(b.id); return (ia < 0 ? 1e6 + a.id : ia) - (ib < 0 ? 1e6 + b.id : ib); });
  const pick = h("select", { class: "pick", onchange: (e) => { location.hash = `arrange/${e.target.value}`; } },
    h("optgroup", { label: "Home" }, h("option", { value: "home:arrivals", selected: which === "home:arrivals" }, "New arrivals")),
    h("optgroup", { label: "Categories" }, h("option", { value: "cat:all", selected: which === "cat:all" }, "All perfumes"), cats.map((c) => h("option", { value: `cat:${c.key}`, selected: which === `cat:${c.key}` }, c.title))),
    h("optgroup", { label: "Brands" }, brands.filter((b) => b.count).map((b) => h("option", { value: `brand:${b.key}`, selected: which === `brand:${b.key}` }, b.title))));
  const ul = h("ul", { class: "arrange" }, items.map((p) => h("li", { "data-id": p.id, tabindex: 0 }, h("span"), h("img", { src: imgOf(p), alt: "" }), h("b", {}, p.name))));
  const number = () => $$("li", ul).forEach((li, i) => { $("span", li).textContent = i + 1; });
  number();
  const save = h("button", { class: "btn" }, h("span", {}, "Save order"));
  // tap one bottle, then another: they swap places
  const tip = h("p", { class: "swap-tip" }, "Tap a bottle, then tap the one you want it to swap with.");
  let picked = null;
  const swap = (a, b) => {
    const first = new Map([a, b].map((li) => [li, li.getBoundingClientRect()]));
    const mark = document.createComment("");
    a.replaceWith(mark); b.replaceWith(a); mark.replaceWith(b);
    for (const li of [a, b]) {
      const was = first.get(li), now = li.getBoundingClientRect();
      li.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(1.08)`, zIndex: 5 }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    number();
    save.classList.add("is-dirty");
  };
  ul.addEventListener("click", (e) => {
    const li = e.target.closest("li"); if (!li) return;
    if (!picked) { picked = li; li.classList.add("is-picked"); ul.classList.add("is-picking"); tip.textContent = `Now tap the bottle to swap with ${$("b", li).textContent}`; return; }
    if (picked !== li) swap(picked, li);
    picked.classList.remove("is-picked"); ul.classList.remove("is-picking"); picked = null;
    tip.textContent = "Swapped. Tap Save order when you are done.";
  });
  save.addEventListener("click", () => busy(save, async () => { await api("admin/placements", { list: which, ids: $$("li", ul).map((li) => Number(li.dataset.id)) }); save.classList.remove("is-dirty"); toast("Order saved. The store updates within a minute."); }));
  const reset = h("button", { class: "btn btn--ghost", onclick: (e) => busy(e.currentTarget, async () => { await api("admin/placements", { list: which, ids: [] }); route(); }) }, h("span", {}, "Reset"));
  return [head("Arrange", "Tap two bottles to swap their places", pick, reset, save), tip,
    which === "home:arrivals" ? h("p", { class: "note", style: "margin-bottom:14px" }, "Only products marked “New arrival” show here. Turn it on or off in each product.") : null,
    items.length ? ul : h("div", { class: "card empty" }, "No products in this list")];
};

// ---------- Inventory ----------
VIEWS.inventory = async (show = "all") => {
  const list = await load("products", "admin/products", true);
  const rows = list.filter((p) => p.active).flatMap((p) => p.sizes.filter((z) => z.active).map((z) => ({ p, z })))
    .filter(({ z }) => show === "all" || (show === "low" ? z.stock > 0 && z.stock <= 2 : z.stock <= 0))
    .sort((a, b) => a.z.stock - b.z.stock || a.p.name.localeCompare(b.p.name));
  const tabs = h("div", { class: "tabs" }, [["all", "All"], ["low", "Running low"], ["out", "Out of stock"]].map(([v, t]) => h("button", { class: v === show ? "is-on" : "", onclick: () => { location.hash = `inventory/${v}`; } }, t)));
  const stepper = ({ p, z }) => {
    const input = h("input", { class: "pick", type: "number", min: 0, value: z.stock, style: "width:90px;text-align:center" });
    const tag = h("span", { class: `pill ${z.stock <= 0 ? "s-out" : z.stock <= 2 ? "s-confirmed" : "s-on"}` }, z.stock <= 0 ? "Out" : z.stock <= 2 ? "Low" : "OK");
    const push = async () => {
      const v = Math.max(0, Number(input.value) || 0);
      try { await api("admin/stock", { id: p.id, ml: z.ml, stock: v }); z.stock = v; tag.className = `pill ${v <= 0 ? "s-out" : v <= 2 ? "s-confirmed" : "s-on"}`; tag.textContent = v <= 0 ? "Out" : v <= 2 ? "Low" : "OK"; toast(`${p.name} ${z.ml} ml: ${v} in stock`); } catch (e) { toast(e.message, true); }
    };
    input.addEventListener("change", push);
    const btn = (d) => h("button", { class: "icon-btn", type: "button", onclick: () => { input.value = Math.max(0, (Number(input.value) || 0) + d); push(); } }, d > 0 ? "+" : "−");
    return h("div", { style: "display:flex;gap:6px;align-items:center;justify-content:flex-end" }, btn(-1), input, btn(1), tag);
  };
  return [head("Inventory", "Stock goes down by itself with every order and back up when an order is cancelled"), tabs,
    h("div", { class: "table-wrap", style: "margin-top:16px" }, rows.length ? h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Product"), h("th", {}, "Size"), h("th", { class: "num" }, "Stock"))),
      h("tbody", {}, rows.map((r) => h("tr", {}, h("td", {}, h("div", { class: "who" }, h("img", { class: "thumb", src: imgOf(r.p), alt: "", loading: "lazy" }), h("a", { href: `#product/${r.p.id}` }, h("b", {}, r.p.name)))), h("td", {}, `${r.z.ml} ml`), h("td", { class: "num" }, stepper(r)))))) : h("p", { class: "empty" }, "Nothing here"))];
};

// ---------- Brands & categories ----------
const BUILT_IN = { men: (p) => p.gender !== "women", women: (p) => p.gender !== "men", designer: (p) => p.origin === "designer", east: (p) => p.origin === "east" };
const CAT_IMG = { men: "../assets/categories/men.webp", women: "../assets/categories/women.webp", designer: "../assets/categories/designer.webp", east: "../assets/categories/east.webp" };
const brandImg = (b) => b.logo ? (b.logo.startsWith("/") ? b.logo : `../${b.logo}`) : null;

// a grid of bottles: tap one, tap another, they swap; optional remove button on each
function swapGrid(items, { removable = () => false, onRemove } = {}) {
  const save = h("button", { class: "btn" }, h("span", {}, "Save order"));
  const tip = h("p", { class: "swap-tip" }, "Tap a bottle, then tap the one you want it to swap with.");
  const ul = h("ul", { class: "arrange" }, items.map((p) => h("li", { "data-id": p.id, tabindex: 0 }, h("span"), h("img", { src: imgOf(p), alt: "" }), h("b", {}, p.name),
    removable(p) ? h("button", { class: "arrange__x", type: "button", title: "Remove from here", onclick: (e) => { e.stopPropagation(); onRemove(p, e.currentTarget.closest("li")); } }, "×") : null)));
  const number = () => $$("li", ul).forEach((li, i) => { $("span", li).textContent = i + 1; });
  number();
  let picked = null;
  ul.addEventListener("click", (e) => {
    const li = e.target.closest("li"); if (!li) return;
    if (!picked) { picked = li; li.classList.add("is-picked"); ul.classList.add("is-picking"); tip.textContent = `Now tap the bottle to swap with ${$("b", li).textContent}`; return; }
    if (picked !== li) {
      const first = new Map([picked, li].map((x) => [x, x.getBoundingClientRect()]));
      const mark = document.createComment("");
      picked.replaceWith(mark); li.replaceWith(picked); mark.replaceWith(li);
      for (const x of [picked, li]) { const was = first.get(x), now = x.getBoundingClientRect(); x.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(1.08)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" }); }
      number(); save.classList.add("is-dirty");
      tip.textContent = "Swapped. Tap Save order when you are done.";
    } else tip.textContent = "Tap a bottle, then tap the one you want it to swap with.";
    picked.classList.remove("is-picked"); ul.classList.remove("is-picking"); picked = null;
  });
  return { ul, tip, save, ids: () => $$("li", ul).map((li) => Number(li.dataset.id)), number };
}
const sortBy = (list, ids) => [...list].sort((a, b) => { const ia = ids.indexOf(a.id), ib = ids.indexOf(b.id); return (ia < 0 ? 1e6 + a.id : ia) - (ib < 0 ? 1e6 + b.id : ib); });

// pick products from a list (search + tick), returns the chosen ids
function picker(title, list, onDone) {
  const chosen = new Set();
  const search = h("input", { class: "pick", type: "search", placeholder: "Search products", style: "width:100%" });
  const ul = h("ul", { class: "list picker" });
  const paint = () => {
    const q = search.value.trim().toLowerCase();
    ul.replaceChildren(...list.filter((p) => !q || p.name.toLowerCase().includes(q)).slice(0, 80).map((p) => h("li", { class: chosen.has(p.id) ? "is-on" : "", onclick: (e) => { chosen.has(p.id) ? chosen.delete(p.id) : chosen.add(p.id); e.currentTarget.classList.toggle("is-on"); go.querySelector("span").textContent = `Add ${chosen.size || ""}`.trim(); } },
      h("img", { class: "thumb", src: imgOf(p), alt: "" }), h("b", {}, p.name), h("span", { class: "r picker__tick" }, "✓"))));
  };
  search.addEventListener("input", paint);
  const go = h("button", { class: "btn" }, h("span", {}, "Add"));
  go.addEventListener("click", () => busy(go, async () => { if (!chosen.size) throw new Error("Tick at least one product"); await onDone([...chosen]); closeDrawer(); }));
  drawer(h("div", { class: "form" }, h("div", { class: "drawer__head" }, h("h2", {}, title), h("button", { class: "icon-btn", onclick: closeDrawer }, ico("close"))), search, ul, h("div", { class: "savebar" }, go)));
  paint();
}

VIEWS.brands = async () => {
  const [brands, cats] = await Promise.all([load("brands", "admin/brands", true), load("cats", "admin/categories", true)]);
  const ul = h("ul", { class: "handle-list" }, brands.map((b) => h("li", { "data-key": b.key, style: "cursor:pointer", onclick: () => { location.hash = `brand/${b.key}`; } },
    brandImg(b) ? h("img", { class: "thumb", src: brandImg(b), alt: "", style: "object-fit:contain" }) : h("span", { class: "side__avatar", style: "width:44px;height:44px" }, b.title[0]),
    h("div", {}, h("b", {}, b.title), h("br"), h("small", { style: "color:var(--muted)" }, `${b.count} products · ${b.origin === "east" ? "Middle Eastern" : "Designer"}`)),
    h("span", { class: "r", style: "color:var(--wine)" }, "Open →"))));
  const catCards = cats.map((c) => h("a", { class: "catcard", href: `#category/${c.key}` },
    h("img", { src: c.image || CAT_IMG[c.key] || "../assets/lineup.webp", alt: "" }), h("span", {}, h("b", {}, c.title), h("small", {}, c.custom ? "Your collection" : "Main category"))));
  return [head("Brands & categories", "Open one to add products to it and arrange them",
      h("button", { class: "btn btn--ghost", onclick: () => editCategory() }, ico("plus"), h("span", {}, "New category")),
      h("button", { class: "btn", onclick: () => editBrand() }, ico("plus"), h("span", {}, "New brand"))),
    h("div", { class: "card" }, h("h2", {}, "Categories"), h("div", { class: "catgrid" }, catCards)),
    h("div", { class: "card", style: "margin-top:16px" }, h("h2", {}, "Brands", h("small", {}, `${brands.length} brands`)), ul)];
};

VIEWS.brand = async (key) => {
  const [brands, list, places] = await Promise.all([load("brands", "admin/brands", true), load("products", "admin/products", true), api("admin/placements")]);
  const b = brands.find((x) => x.key === key);
  if (!b) throw new Error("That brand was not found");
  const mine = sortBy(list.filter((p) => p.brand === key && p.active), places.filter((x) => x.list === `brand:${key}`).map((x) => x.product_id));
  const g = swapGrid(mine);
  g.save.addEventListener("click", () => busy(g.save, async () => { await api("admin/placements", { list: `brand:${key}`, ids: g.ids() }); g.save.classList.remove("is-dirty"); toast("Order saved. The store updates within a minute."); }));
  const add = h("button", { class: "btn btn--ghost", onclick: () => picker(`Move products to ${b.title}`, list.filter((p) => p.brand !== key && p.active), async (ids) => { await api("admin/product-brand", { brand: key, ids }); fresh(); toast(`${ids.length} moved to ${b.title}`); route(); }) }, ico("plus"), h("span", {}, "Add products"));
  return [head(b.title, `${mine.length} products · tap two bottles to swap them`, h("a", { class: "btn btn--ghost", href: "#brands" }, h("span", {}, "← Back")), h("button", { class: "btn btn--ghost", onclick: () => editBrand(b) }, h("span", {}, "Edit name & logo")), add, g.save),
    g.tip, mine.length ? g.ul : h("div", { class: "card empty" }, "No products yet. Tap Add products.")];
};

VIEWS.category = async (key) => {
  const [cats, list, places] = await Promise.all([load("cats", "admin/categories", true), load("products", "admin/products", true), api("admin/placements")]);
  const c = cats.find((x) => x.key === key);
  if (!c) throw new Error("That category was not found");
  const extra = new Set(c.items || []);
  const live = list.filter((p) => p.active);
  const test = (p) => (BUILT_IN[key]?.(p)) || extra.has(p.id);
  const members = sortBy(live.filter(test), places.filter((x) => x.list === `cat:${key}`).map((x) => x.product_id));
  const g = swapGrid(members, { removable: (p) => extra.has(p.id), onRemove: async (p, li) => { extra.delete(p.id); await api("admin/cat-items", { cat: key, ids: [...extra] }); li.remove(); g.number(); toast(`${p.name} removed`); } });
  g.save.addEventListener("click", () => busy(g.save, async () => { await api("admin/placements", { list: `cat:${key}`, ids: g.ids() }); g.save.classList.remove("is-dirty"); toast("Order saved. The store updates within a minute."); }));
  const add = h("button", { class: "btn btn--ghost", onclick: () => picker(`Add to ${c.title}`, live.filter((p) => !test(p)), async (ids) => { for (const id of ids) extra.add(id); await api("admin/cat-items", { cat: key, ids: [...extra] }); fresh(); toast(`${ids.length} added to ${c.title}`); route(); }) }, ico("plus"), h("span", {}, "Add products"));
  const del = c.custom ? h("button", { class: "btn btn--danger", onclick: (e) => { if (confirm(`Delete the category ${c.title}?`)) busy(e.currentTarget, async () => { await api("admin/category-delete", { key }); fresh(); location.hash = "brands"; }); } }, h("span", {}, "Delete")) : null;
  return [head(c.title, `${members.length} products · tap two bottles to swap them`, h("a", { class: "btn btn--ghost", href: "#brands" }, h("span", {}, "← Back")), h("button", { class: "btn btn--ghost", onclick: () => editCategory(c) }, h("span", {}, "Edit name & picture")), del, add, g.save),
    BUILT_IN[key] ? h("p", { class: "note", style: "margin-bottom:12px" }, key === "men" || key === "women" ? "Products made for this audience (and unisex ones) are here by themselves. Add any other product with Add products." : "Products from this kind of house are here by themselves. Add any other product with Add products.") : null,
    g.tip, members.length ? g.ul : h("div", { class: "card empty" }, "No products yet. Tap Add products.")];
};

function imageField(current, label) {
  let url = current || null;
  const img = h("img", { src: url || "", alt: "", style: `width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;background:var(--beige);${url ? "" : "display:none"}` });
  const input = h("input", { class: "file", type: "file", accept: "image/*" });
  input.addEventListener("change", async () => { const f = input.files[0]; if (!f) return; try { toast("Uploading…"); url = await upload(f); img.src = url; img.style.display = ""; toast("Picture ready"); } catch (e) { toast(e.message, true); } });
  return { node: h("div", { class: "f" }, h("span", {}, label), img, h("label", { class: "btn btn--ghost btn--sm", style: "width:max-content" }, ico("upload"), h("span", {}, url ? "Change picture" : "Upload picture"), input)), get: () => url };
}
function editBrand(b = { key: "", title: "", origin: "designer", pos: 999, logo: null }) {
  const title = h("input", { value: b.title }), origin = h("select", {}, [["designer", "Niche & Designer"], ["east", "Middle Eastern"]].map(([v, t]) => h("option", { value: v, selected: v === b.origin }, t)));
  const logo = imageField(brandImg(b), "Logo (optional)");
  const save = h("button", { class: "btn" }, h("span", {}, "Save"));
  save.addEventListener("click", () => busy(save, async () => { const l = logo.get(); const r = await api("admin/brand", { key: b.key, title: title.value, origin: origin.value, pos: b.pos, logo: l && !l.startsWith("../") ? l : null }); fresh(); closeDrawer(); toast("Brand saved"); location.hash = `brand/${r.key}`; route(); }));
  drawer(h("div", { class: "form" }, h("div", { class: "drawer__head" }, h("h2", {}, b.key ? "Edit brand" : "New brand"), h("button", { class: "icon-btn", onclick: closeDrawer }, ico("close"))),
    h("label", { class: "f" }, h("span", {}, "Name"), title), h("label", { class: "f" }, h("span", {}, "Category"), origin), logo.node, save));
}
function editCategory(c = { key: "", title: "", image: null, pos: 99 }) {
  const title = h("input", { value: c.title, placeholder: "e.g. Summer picks" });
  const pic = imageField(c.image || CAT_IMG[c.key], "Picture (shown on the home page)");
  const save = h("button", { class: "btn" }, h("span", {}, "Save"));
  save.addEventListener("click", () => busy(save, async () => { const i = pic.get(); const r = await api("admin/category", { key: c.key, title: title.value, image: i && !i.startsWith("../") ? i : null, pos: c.pos }); fresh(); closeDrawer(); toast("Category saved"); location.hash = `category/${r.key}`; route(); }));
  drawer(h("div", { class: "form" }, h("div", { class: "drawer__head" }, h("h2", {}, c.key ? "Edit category" : "New category"), h("button", { class: "icon-btn", onclick: closeDrawer }, ico("close"))),
    h("label", { class: "f" }, h("span", {}, "Name"), title), pic.node, save));
}

// ---------- Sales, the offer, coupons ----------
VIEWS.discounts = async () => {
  const [set, coupons] = await Promise.all([api("admin/settings"), api("admin/coupons")]);
  const offer = set.offer || { on: true, buy: 2, get: 1 }, sale = set.sale || { on: false, pct: 0 };
  const oOn = h("input", { type: "checkbox", checked: offer.on }), buy = h("input", { type: "number", min: 1, max: 10, value: offer.buy }), get = h("input", { type: "number", min: 1, max: 5, value: offer.get });
  const preview = h("p", { class: "note" });
  const sync = () => { preview.textContent = oOn.checked ? `The store shows “Buy ${buy.value} get ${get.value} free” everywhere: banner, cards, cart and checkout. In every ${Number(buy.value) + Number(get.value)} bottles, the ${get.value === "1" ? "cheapest is" : `${get.value} cheapest are`} free.` : "The offer is off: no free bottles, and the offer text is hidden."; };
  for (const n of [oOn, buy, get]) n.addEventListener("input", sync);
  sync();
  const saveOffer = h("button", { class: "btn" }, h("span", {}, "Save offer"));
  saveOffer.addEventListener("click", () => busy(saveOffer, async () => { await api("admin/settings", { offer: { on: oOn.checked, buy: buy.value, get: get.value } }); toast("Offer saved. The store updates within a minute."); }));
  const sOn = h("input", { type: "checkbox", checked: sale.on }), pct = h("input", { type: "number", min: 0, max: 90, value: sale.pct });
  const saveSale = h("button", { class: "btn" }, h("span", {}, "Save store sale"));
  saveSale.addEventListener("click", () => busy(saveSale, async () => { await api("admin/settings", { sale: { on: sOn.checked, pct: pct.value } }); toast("Store sale saved. The store updates within a minute."); }));

  const code = h("input", { placeholder: "e.g. OVA10" }), cPct = h("input", { type: "number", min: 0, max: 90, placeholder: "%" }), cAmt = h("input", { type: "number", min: 0, placeholder: "EGP" }), cMin = h("input", { type: "number", min: 0, placeholder: "0" }), cMax = h("input", { type: "number", min: 1, placeholder: "No limit" }), cExp = h("input", { type: "date" });
  const addC = h("button", { class: "btn" }, ico("plus"), h("span", {}, "Add coupon"));
  addC.addEventListener("click", () => busy(addC, async () => { await api("admin/coupon-save", { code: code.value, pct: cPct.value, amount: cAmt.value, min_total: cMin.value, max_uses: cMax.value, expires: cExp.value || null }); toast("Coupon added"); route(); }));
  const f = (l, i) => h("label", { class: "f" }, h("span", {}, l), i);
  return [head("Sales & coupons", "Everything here goes live on the store by itself"),
    h("div", { class: "grid g2" },
      h("div", { class: "card form" }, h("h2", {}, "The offer", h("small", {}, "Buy N get M free")), h("label", { class: "switch" }, oOn, h("i"), "Offer is on"), h("div", { class: "row2" }, f("Buy", buy), f("Get free", get)), preview, saveOffer),
      h("div", { class: "card form" }, h("h2", {}, "Sale on the whole store"), h("label", { class: "switch" }, sOn, h("i"), "Store sale is on"), f("Discount on every perfume (%)", pct), h("p", { class: "note" }, "Every card and product page shows the sale price in red with the old price crossed out. A bigger sale set on one product or size still wins."), saveSale)),
    h("div", { class: "card form", style: "margin-top:16px" }, h("h2", {}, "Coupons"),
      h("div", { class: "row3" }, f("Code", code), f("Percent off", cPct), f("Or amount off", cAmt), f("Minimum order", cMin), f("Max uses", cMax), f("Expires", cExp)), h("div", {}, addC),
      coupons.length ? h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, ["Code", "Discount", "Minimum", "Used", "Expires", "Status", ""].map((t) => h("th", {}, t)))),
        h("tbody", {}, coupons.map((c) => h("tr", {}, h("td", {}, h("b", {}, c.code)), h("td", {}, c.pct ? `${c.pct}%` : egp(c.amount)), h("td", {}, c.min_total ? egp(c.min_total) : "—"), h("td", {}, `${c.uses}${c.max_uses ? ` / ${c.max_uses}` : ""}`), h("td", {}, c.expires ? new Date(c.expires).toLocaleDateString("en-GB") : "—"),
          h("td", {}, h("label", { class: "switch" }, h("input", { type: "checkbox", checked: c.active, onchange: async (e) => { await api("admin/coupon-save", { ...c, active: e.target.checked }); toast(e.target.checked ? "Coupon on" : "Coupon off"); } }), h("i"))),
          h("td", {}, h("button", { class: "icon-btn", onclick: async () => { if (confirm(`Delete ${c.code}?`)) { await api("admin/coupon-delete", { code: c.code }); route(); } } }, ico("trash")))))))) : h("p", { class: "empty" }, "No coupons yet"))];
};

// ---------- Customers, abandoned checkouts, subscribers ----------
const csv = (name, rows) => {
  const text = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = h("a", { href: URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" })), download: name });
  a.click();
};
VIEWS.customers = async () => {
  const rows = await api("admin/customers");
  return [head("Customers", `${rows.length} people have ordered`, h("button", { class: "btn btn--ghost", onclick: () => csv("ova-customers.csv", [["Name", "Phone", "City", "Orders", "Spent", "Last order"], ...rows.map((r) => [r.name, `0${String(r.phone).replace(/^0/, "")}`, r.city, r.orders, r.spent, r.last])]) }, h("span", {}, "Export CSV"))),
    h("div", { class: "table-wrap" }, rows.length ? h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Customer"), h("th", {}, "City"), h("th", { class: "num" }, "Orders"), h("th", { class: "num" }, "Spent"), h("th", {}, "Last order"), h("th", {}))),
      h("tbody", {}, rows.map((r) => h("tr", {}, h("td", {}, h("div", { class: "who" }, h("span", { class: "side__avatar", style: "width:34px;height:34px;font-size:13px" }, (r.name || "?")[0]), h("div", {}, h("b", {}, r.name), h("small", {}, `0${String(r.phone).replace(/^0/, "")}`)))),
        h("td", {}, r.city), h("td", { class: "num" }, r.orders), h("td", { class: "num money" }, egp(r.spent)), h("td", {}, ago(r.last)), h("td", {}, h("a", { class: "icon-btn", href: waLink(r.phone), target: "_blank", title: "WhatsApp" }, ico("wa"))))))) : h("p", { class: "empty" }, "No customers yet"))];
};
VIEWS.abandoned = async () => {
  const rows = await api("admin/leads");
  return [head("Abandoned checkouts", "People who filled in the checkout and did not order"),
    h("div", { class: "table-wrap" }, rows.length ? h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Person"), h("th", {}, "In the bag"), h("th", { class: "num" }, "Value"), h("th", {}, "When"), h("th", {}))),
      h("tbody", {}, rows.map((r) => h("tr", {}, h("td", {}, h("b", {}, r.name || "No name"), h("br"), h("small", { style: "color:var(--muted)" }, [r.phone && `0${String(r.phone).replace(/\D/g, "").replace(/^0/, "")}`, r.city].filter(Boolean).join(" · "))),
        h("td", {}, (r.cart || []).map((c) => `${c.name} ${c.ml ? `${c.ml} ml ` : ""}× ${c.qty}`).join(", ") || "—"), h("td", { class: "num money" }, egp(r.total)), h("td", {}, ago(r.updated)),
        h("td", {}, h("div", { style: "display:flex;gap:6px;justify-content:flex-end" }, r.phone ? h("a", { class: "btn btn--sm", href: waLink(r.phone, `Hello ${(r.name || "").split(" ")[0]}, this is OVA. Your perfumes are still waiting in your bag. Can we help you finish your order?`), target: "_blank" }, ico("wa"), h("span", {}, "Follow up")) : null,
          h("button", { class: "icon-btn", onclick: async () => { await api("admin/lead-delete", { sid: r.sid }); route(); refreshBadges(); } }, ico("trash")))))))) : h("p", { class: "empty" }, "No abandoned checkouts"))];
};
VIEWS.subscribers = async () => {
  const rows = await api("admin/subscribers");
  return [head("Stay in the know", `${rows.length} people signed up in the footer`, h("button", { class: "btn btn--ghost", onclick: () => csv("ova-subscribers.csv", [["Email", "Signed up"], ...rows.map((r) => [r.email, r.created])]) }, h("span", {}, "Export CSV"))),
    h("div", { class: "table-wrap" }, rows.length ? h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Email"), h("th", {}, "Signed up"))), h("tbody", {}, rows.map((r) => h("tr", {}, h("td", {}, h("a", { href: `mailto:${r.email}` }, r.email)), h("td", {}, when(r.created)))))) : h("p", { class: "empty" }, "No sign-ups yet"))];
};

// ---------- Analytics ----------
VIEWS.analytics = async (range = "30") => {
  const d = await api(`admin/analytics?days=${range}`);
  const pick = h("select", { class: "pick", onchange: (e) => { location.hash = `analytics/${e.target.value}`; } }, [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"]].map(([v, t]) => h("option", { value: v, selected: v === range }, t)));
  const t = d.total, labels = d.byDay.map((r) => new Date(r.day).toLocaleDateString("en-GB", { day: "numeric", month: "short" }));
  const bounce = t.visitors ? t.bounced / t.visitors * 100 : 0, conv = t.visitors ? t.buyers / t.visitors * 100 : 0;
  const top = (title, rows, key, valKey) => { const max = Math.max(1, ...rows.map((r) => r[valKey])); return h("div", { class: "card" }, h("h2", {}, title), rows.length ? h("ul", { class: "list" }, rows.map((r) => h("li", { style: "display:grid;gap:4px" }, h("div", { style: "display:flex" }, h("span", {}, prettyPath(r[key])), h("b", { style: "margin-left:auto" }, num(r[valKey]))), h("div", { class: "meter" }, h("i", { style: `width:${r[valKey] / max * 100}%` }))))) : h("p", { class: "empty" }, "No data yet")); };
  return [head("Analytics", "Visits counted once per visit, without cookies", pick),
    h("div", { class: "grid g4" },
      stat({ label: "Visitors", value: t.visitors, icon: "eye" }), stat({ label: "Page views", value: t.views, icon: "analytics" }),
      stat({ label: "Left after one page", value: `${bounce.toFixed(1)}%`, icon: "abandoned" }), stat({ label: "Visitors who ordered", value: `${conv.toFixed(2)}%`, icon: "pct" })),
    h("div", { class: "card", style: "margin-top:16px" }, h("h2", {}, "Visitors & page views", h("small", {}, `average visit ${Math.floor(t.seconds / 60)}m ${t.seconds % 60}s`)),
      lineChart(labels.length ? labels : ["—"], [{ name: "Page views", data: d.byDay.length ? d.byDay.map((r) => r.views) : [0], color: "#360a1b", area: true, money: false, tipColor: "#f4ebe0" }, { name: "Visitors", data: d.byDay.length ? d.byDay.map((r) => r.visitors) : [0], color: "#138a4b", money: false, tipColor: "#8ff0b8" }], { money: false })),
    h("div", { class: "grid g3", style: "margin-top:16px" }, top("Most viewed pages", d.pages, "path", "views"), top("Where people came in", d.entries, "path", "n"), top("Where people left", d.exits, "path", "n")),
    h("div", { class: "grid g2", style: "margin-top:16px" }, top("Devices", d.devices, "device", "n"), top("Came from", d.refs, "ref", "n"))];
};
function prettyPath(p = "") {
  if (!p.startsWith("/")) return p;
  const u = new URL(p, location.origin), id = u.searchParams.get("id"), c = u.searchParams.get("c"), b = u.searchParams.get("b");
  const name = (cache.products || []).find((x) => String(x.id) === id)?.name;
  if (u.pathname.includes("product")) return `Product: ${name || `#${id}`}`;
  if (u.pathname.includes("category")) return `Category: ${c || b || "all"}`;
  if (u.pathname === "/" || u.pathname.endsWith("index.html")) return "Home";
  return u.pathname.replace(/^\/|\.html$/g, "") || "Home";
}

// ---------- Settings ----------
VIEWS.settings = async () => {
  const set = await api("admin/settings");
  const s = set.store || {};
  const fields = { name: h("input", { value: s.name || "OVA Perfume" }), whatsapp: h("input", { value: s.whatsapp || "201151446372" }), instapay: h("input", { value: s.instapay || "" }), wallet: h("input", { value: s.wallet || "" }) };
  const save = h("button", { class: "btn" }, h("span", {}, "Save settings"));
  save.addEventListener("click", () => busy(save, async () => { await api("admin/settings", { store: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.value])) }); toast("Settings saved"); }));
  const f = (l, i) => h("label", { class: "f" }, h("span", {}, l), i);
  const on = await alertsState();
  const enable = h("button", { class: "btn" }, h("span", {}, on ? "Alerts are on on this device ✓" : "Turn on alerts on this device"));
  enable.addEventListener("click", () => busy(enable, async () => { await alertsOn(); enable.firstChild.textContent = "Alerts are on on this device ✓"; toast("Alerts are on. Every new order will ring here."); }));
  const test = h("button", { class: "btn btn--ghost" }, h("span", {}, "Send a test alert"));
  test.addEventListener("click", () => busy(test, async () => { audio(); const r = await api("admin/push-test", {}); toast(`Test sent: ${r.sent} device${r.sent === 1 ? "" : "s"}${r.ntfy ? " + ntfy app" : ""}${r.failed.length ? `, failed: ${r.failed.join("; ")}` : ""}`, !!r.failed.length); paintDevices(); }));
  const al = await api("admin/alerts");
  const devList = h("ul", { class: "list" });
  const paintDevices = async () => { const d = (await api("admin/alerts")).devices; devList.replaceChildren(...(d.length ? d.map((x) => h("li", {}, h("b", {}, x.device || "Device"), h("small", { style: "color:var(--muted)" }, ` · on since ${when(x.created)}`), h("span", { class: "r" }, x.last_error ? h("span", { class: "pill s-cancelled" }, "Not reaching") : x.last_ok ? h("span", { class: "pill s-delivered" }, `Rang ${ago(x.last_ok)}`) : h("span", { class: "pill s-new" }, "Waiting for first order")))) : [h("li", {}, h("span", { style: "color:var(--muted)" }, "No device has alerts on yet."))])); };
  paintDevices();
  const ntfyLink = `https://ntfy.sh/${al.topic}`;
  const copy = h("button", { class: "btn btn--ghost", type: "button", onclick: () => { navigator.clipboard?.writeText(al.topic); toast("Copied"); } }, h("span", {}, "Copy code"));
  const ringNow = h("button", { class: "btn btn--ghost" }, h("span", {}, "Hear the sound"));
  ringNow.addEventListener("click", () => alarm({ id: "TEST", title: "12,450 EGP", body: "Test · Cairo · 3 items" }));
  const demo = (await api("admin/demo")).on;
  const demoBtn = h("button", { class: demo ? "btn btn--ghost" : "btn" }, h("span", {}, demo ? "Remove sample data" : "Fill with sample data"));
  demoBtn.addEventListener("click", () => busy(demoBtn, async () => { await api("admin/demo", { on: !demo }); fresh(); toast(demo ? "Sample data removed" : "Sample data added: 64 orders, 900 visits, 11 abandoned checkouts, 24 subscribers"); route(); refreshBadges(); }));
  return [head("Settings", "Store details"),
    h("div", { class: "card form", style: "max-width:720px;margin-bottom:18px" }, h("h2", {}, "New order alerts"),
      h("p", { class: "note" }, "Turn this on once on your phone and once on your laptop. Every new order then shows as a notification that stays on screen until you tap it, even when the dashboard is closed. With the dashboard open it fills the screen and rings loudly until you dismiss it. On iPhone, first add the dashboard to the Home Screen (Share → Add to Home Screen) and open it from there."),
      h("div", { class: "head__tools", style: "flex-wrap:wrap" }, enable, test, ringNow)),
    h("div", { class: "card form", style: "max-width:720px;margin-bottom:18px" }, h("h2", {}, "Devices that get alerts"), devList),
    h("div", { class: "card form", style: "max-width:720px;margin-bottom:18px" }, h("h2", {}, "Loudest alert on any phone: the ntfy app"),
      h("p", { class: "note" }, "Works on every iPhone and Android, even when the browser is closed, and can ring through silent mode. Set it up once on the owner's phone:"),
      h("ol", { class: "steps" },
        h("li", {}, "Install the free app ", h("b", {}, "ntfy"), " (App Store or Google Play)."),
        h("li", {}, "Open it, tap ", h("b", {}, "+"), ", and paste this code as the topic, keep the server as ntfy.sh, then Subscribe:", h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px" }, h("code", { class: "topic" }, al.topic), copy)),
        h("li", {}, "In the app, open the topic → Settings → turn on ", h("b", {}, "Instant delivery"), " and set the ", h("b", {}, "Notification sound"), " you like. On Android also allow it to ", h("b", {}, "override Do Not Disturb"), "."),
        h("li", {}, "Tap ", h("b", {}, "Send a test alert"), " above: the phone should ring.")),
      h("p", { class: "note" }, "Only the order amount and number are sent through ntfy, never customer names or phone numbers. Keep this code private.")),
    h("div", { class: "card form", style: "max-width:720px;margin-bottom:18px" }, h("h2", {}, "Sample data"),
      h("p", { class: "note" }, demo ? "The dashboard is showing sample orders, visitors, abandoned checkouts and subscribers (orders start with DEMO-). Products and stock are untouched. Remove them before going live." : "Fill the dashboard with sample orders, visitors, abandoned checkouts and subscribers to see how it looks. Products and stock are not touched, and it all comes off with one tap."),
      h("div", {}, demoBtn)),
    h("div", { class: "card form", style: "max-width:720px" }, f("Store name", fields.name), h("div", { class: "row2" }, f("WhatsApp for orders (with 20)", fields.whatsapp), f("InstaPay address", fields.instapay)), f("Wallet number", fields.wallet),
      h("p", { class: "note" }, "To change the dashboard password, set DASH_PASSWORD in the Vercel project settings."), h("div", {}, save))];
};

// ---------- search ----------
VIEWS.search = async (q = "") => {
  const s = q.toLowerCase();
  const [orders, products] = await Promise.all([api("admin/orders"), load("products", "admin/products")]);
  const os = orders.filter((o) => o.id.toLowerCase().includes(s) || o.customer.name.toLowerCase().includes(s) || String(o.customer.phone).includes(s.replace(/^0/, ""))).slice(0, 20);
  const ps = products.filter((p) => p.name.toLowerCase().includes(s)).slice(0, 20);
  return [head(`Results for “${q}”`),
    h("div", { class: "grid g2" },
      h("div", { class: "card" }, h("h2", {}, "Orders"), os.length ? h("ul", { class: "list" }, os.map((o) => h("li", { style: "cursor:pointer", onclick: () => openOrder(o.id) }, h("b", {}, o.id), o.customer.name, h("span", { class: "r" }, pill(o.status))))) : h("p", { class: "empty" }, "No orders")),
      h("div", { class: "card" }, h("h2", {}, "Products"), ps.length ? h("ul", { class: "list" }, ps.map((p) => h("li", {}, h("img", { class: "thumb", src: imgOf(p), alt: "" }), h("a", { href: `#product/${p.id}` }, p.name)))) : h("p", { class: "empty" }, "No products")))];
};


// ---------- new-order alarm: full screen, loud, on every device ----------
const VAPID = "BK3xkLDqId25CK2NrOTiUIdGuChegHPBJtyneV2jWo23HkzQQ2yxAmVYk2uSg_d5tbTZdUnUl23YQsgIlNg6FXM";
let ac, siren, lastOrder = localStorage.getItem("ova-last-order");
const audio = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac?.state === "suspended") ac.resume(); return ac; };
addEventListener("pointerdown", audio, { once: true });
function ring() {
  const c = audio(); if (!c || siren) return;
  const gain = c.createGain(); gain.gain.value = 1; gain.connect(c.destination);
  let on = true;
  // a soft two-note chime, then two seconds of quiet, again and again until dismissed
  const beep = () => {
    if (!on) return;
    const t = c.currentTime;
    [[784, 0], [1047, .28]].forEach(([f, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(f, t + d);
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.35, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + .9);
      o.connect(g); g.connect(gain); o.start(t + d); o.stop(t + d + .95);
    });
    setTimeout(beep, 1250 + 2000);
  };
  beep();
  navigator.vibrate?.([300, 150, 300]);
  siren = () => { on = false; gain.disconnect(); siren = null; };
}
function alarm(o) {
  $("#alarmTotal").textContent = o.title || (o.total ? egp(o.total) : "New order");
  $("#alarmWho").textContent = o.body || o.name || "";
  $("#alarm").hidden = false;
  ring();
  const stop = () => { $("#alarm").hidden = true; siren?.(); };
  $("#alarmClose").onclick = stop;
  $("#alarmOpen").onclick = () => { stop(); location.hash = "orders"; if (o.id && o.id !== "TEST") openOrder(o.id); };
  refreshBadges();
}
navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.type === "order") { if (e.data.id) { lastOrder = e.data.id; localStorage.setItem("ova-last-order", e.data.id); } alarm(e.data); } });
async function watchOrders() {
  if (document.hidden) return;
  try {
    const o = await api("admin/latest");
    if (o.id && lastOrder && o.id !== lastOrder) alarm({ ...o, title: egp(o.total), body: o.name });
    lastOrder = o.id || "none"; // "none": no orders yet, so the very first one rings too
    localStorage.setItem("ova-last-order", lastOrder);
  } catch { /* try again next round */ }
}
const b64 = (s) => Uint8Array.from(atob((s + "=".repeat((4 - s.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function alertsOn() {
  const block = alertBlocker();
  if (block && window.Notification?.permission !== "denied") throw new Error(block);
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(alertBlocker() || "Notifications were not allowed. Tap Turn on alerts again and choose Allow.");
  const reg = await navigator.serviceWorker.register("sw.js", { scope: "./" });
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
  await api("admin/push-sub", { sub: sub.toJSON(), device: deviceName() });
  audio();
}
async function alertsState() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("./");
  return !!(await reg?.pushManager.getSubscription());
}

// ---------- boot ----------
api("me").then((me) => start(me.name)).catch(() => showGate());
