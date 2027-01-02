// The whole OVA backend in one Vercel function (one cold start, well under the Hobby function limit).
// /api/<route> is rewritten here as ?r=<route> by vercel.json.
import { createHmac, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";
import { q, ensure } from "./_lib/db.js";
import { cdnCache, purgeStore } from "./_lib/cdn.js";
import { createQueue } from "./_lib/track-queue.js";
import webpush from "web-push";
import { salePct, finalPrice, offerTotals, couponOff, SHIPPING } from "../js/pricing.js";

// ---------- small http helpers ----------
const send = (res, status, data, headers = {}) => {
  res.statusCode = status;
  const base = { "Content-Type": "application/json; charset=utf-8" };
  if (!res.hasHeader("Vercel-CDN-Cache-Control")) base["Cache-Control"] = "no-store"; // unless cdnCache() was called
  for (const [k, v] of Object.entries({ ...base, ...headers })) res.setHeader(k, v);
  res.end(typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data));
};
const fail = (status, message) => Object.assign(new Error(message), { status });

async function body(req) {
  if (req.body !== undefined && typeof req.body !== "string" && !Buffer.isBuffer(req.body)) return req.body || {};
  let raw = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString() : "";
  if (!raw && req.readable) { for await (const c of req) raw += c; }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw fail(400, "Bad JSON"); }
}
const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const clean = (s, n = 200) => String(s ?? "").trim().slice(0, n);
const int = (v, d = 0) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Math.round(Number(v)) : d);

// ---------- owner sign-in ----------
const OWNER = "Salem";
const PASS_SALT = "6a560188c962e89558a4afaf250951b1";
const PASS_HASH = "15dcf37a4ce101d8ae3707cb6f391492e58463c2b9d1fcec3998fcb3de275457"; // scrypt of the owner password
const secret = () => process.env.SESSION_SECRET || createHmac("sha256", "ova-session").update(process.env.DATABASE_URL || "local").digest("hex");
const sign = (v) => createHmac("sha256", secret()).update(v).digest("base64url");
function passwordOk(p) {
  const want = process.env.DASH_PASSWORD
    ? scryptSync(process.env.DASH_PASSWORD, PASS_SALT, 32)
    : Buffer.from(PASS_HASH, "hex");
  const got = scryptSync(String(p || ""), PASS_SALT, 32);
  return timingSafeEqual(want, got);
}
function isOwner(req) {
  const t = cookies(req).ova_dash || "";
  const [exp, mac] = t.split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return good.length === mac.length && timingSafeEqual(Buffer.from(good), Buffer.from(mac));
}
const tries = new Map(); // slows down password guessing on a warm instance

// ---------- the catalog the shop reads ----------
async function settings() {
  const rows = await q("select key, value from settings");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

async function storeData() {
  const [brands, cats, prods, sizes, places, set] = await Promise.all([
    q("select key, title, origin, logo from brands order by pos, title"),
    q("select c.key, c.title, c.image, c.custom, coalesce((select json_agg(product_id) from cat_items i where i.cat = c.key), '[]') as items from categories c order by pos"),
    q("select * from products where active order by id"),
    q("select product_id, ml, price, stock, sale from sizes where active order by ml"),
    q("select list, product_id from placements order by list, pos"),
    settings(),
  ]);
  const byProduct = {};
  for (const s of sizes) (byProduct[s.product_id] ||= []).push({ ml: s.ml, price: s.price, stock: s.stock, sale: s.sale });
  const placements = {};
  for (const p of places) (placements[p.list] ||= []).push(p.product_id);
  const count = {};
  const products = prods.filter((p) => byProduct[p.id]?.length).map((p) => {
    count[p.brand] = (count[p.brand] || 0) + 1;
    const s = byProduct[p.id];
    return {
      id: p.id, name: p.name, brand: p.brand, gender: p.gender, origin: p.origin, notes: p.notes, pyramid: p.pyramid,
      longevity: p.longevity, sillage: p.sillage, isNew: p.is_new, image: p.image || undefined, media: p.media, sale: p.sale,
      description: p.description || undefined, price: s[0].price, sizes: s, pieces: p.pieces || undefined, was: p.was || undefined, box: p.box || undefined, boxPrice: p.box_price || 0,
    };
  });
  return {
    brands: brands.filter((b) => count[b.key]).map((b) => ({ ...b, count: count[b.key] })),
    categories: cats, products, placements, settings: { offer: set.offer, sale: set.sale, store: set.store },
  };
}

// ---------- pricing an order on the server, from the database, never from the browser ----------
async function priceOrder(items, code) {
  const ids = [...new Set(items.map((i) => int(i.id)))];
  if (!ids.length) throw fail(400, "Your bag is empty");
  const [prods, sizes, set] = await Promise.all([
    q("select id, name, sale, active, pieces, box, box_price from products where id = any($1::int[])", [ids]),
    q("select product_id, ml, price, stock, sale, active from sizes where product_id = any($1::int[])", [ids]),
    settings(),
  ]);
  const P = Object.fromEntries(prods.map((p) => [p.id, p]));
  const lines = [], problems = [];
  for (const it of items) {
    const id = int(it.id), ml = int(it.ml), qty = Math.max(1, Math.min(20, int(it.qty, 1)));
    const withBox = !!it.box && !!P[id]?.box; // only where the owner switched the box option on
    const p = P[id], s = sizes.find((x) => x.product_id === id && x.ml === ml && x.active);
    if (!p || !p.active || !s) { problems.push({ id, ml, stock: 0, name: p?.name || "A perfume" }); continue; }
    const sameSize = items.filter((x) => int(x.id) === id && int(x.ml) === ml).reduce((n, x) => n + Math.max(1, Math.min(20, int(x.qty, 1))), 0);
    if (s.stock < sameSize) problems.push({ id, ml, stock: s.stock, name: p.name });
    const pct = salePct(p, s, set.sale);
    lines.push({ id, ml, qty, name: p.name, price: finalPrice(s.price, pct) + (withBox ? p.box_price || 0 : 0), was: pct ? s.price + (withBox ? p.box_price || 0 : 0) : undefined, set: p.pieces ? true : undefined, box: withBox || undefined });
  }
  const t = offerTotals(lines.flatMap((l) => Array(l.qty).fill({ key: `${l.id}:${l.ml}:${l.box ? 1 : 0}`, price: l.price, skip: !!l.set })), set.offer);
  let coupon = null, off = 0;
  if (code) {
    [coupon] = await q("select * from coupons where upper(code) = upper($1)", [clean(code, 40)]);
    if (coupon && (coupon.expires && new Date(coupon.expires) < new Date(new Date().toDateString()) || coupon.max_uses != null && coupon.uses >= coupon.max_uses)) coupon = null;
    off = couponOff(coupon, t.total);
  }
  return { lines, problems, totals: { gross: t.gross, gift: t.free, coupon: off, shipping: lines.length ? SHIPPING : 0, total: t.total - off + (lines.length ? SHIPPING : 0) }, coupon: off ? coupon.code : null, offer: set.offer };
}

// ---------- visits: saved in batches, so visitors don't keep the database awake ----------
// (the dashboard saves what is waiting before it reads; a batch can be sent twice, so pages already there are skipped)
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptimerobot|facebookexternalhit|whatsapp|curl|wget|python-|axios|node-fetch|go-http-client|scrapy|semrush|ahrefs/i;
const cairoDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const visits = createQueue(async (rows) => {
  await ensure();
  const by = new Map(); // several page beacons of one visit become one row
  for (const v of rows) {
    const k = `${v.sid}|${v.day}`, o = by.get(k);
    if (!o) by.set(k, { ...v });
    else { o.pages = [...o.pages, ...v.pages]; if (v.started < o.started) o.started = v.started; if (v.ended > o.ended) o.ended = v.ended; }
  }
  await q(`insert into visits (sid, day, started, ended, pages, device, ref)
    select sid, day, started, ended, pages, device, ref
    from jsonb_to_recordset($1::jsonb) as t(sid text, day date, started timestamptz, ended timestamptz, pages jsonb, device text, ref text)
    on conflict (sid, day) do update set ended = greatest(visits.ended, excluded.ended), started = least(visits.started, excluded.started),
      pages = visits.pages || (select coalesce(jsonb_agg(e order by n), '[]'::jsonb) from jsonb_array_elements(excluded.pages) with ordinality x(e, n) where not visits.pages @> jsonb_build_array(e))`, [JSON.stringify([...by.values()])]);
});

// ---------- routes ----------
const routes = {
  // public
  "GET sitemap": async (req, res) => {
    const { products } = await storeData();
    const site = "https://ovaperfume.com/";
    const paths = ["", ...["men", "women", "designer", "east", "all"].map((c) => `category.html?c=${c}`),
      ...[...new Set(products.map((p) => p.brand))].map((b) => `category.html?b=${encodeURIComponent(b)}`),
      ...products.map((p) => `product.html?id=${p.id}`), "shipping-delivery-policy.html", "return-refund-policy.html"];
    cdnCache(res, { fallback: 86400 });
    send(res, 200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((u) => `<url><loc>${site}${u}</loc></url>`).join("\n")}\n</urlset>`, { "Content-Type": "application/xml; charset=utf-8" });
  },
  "GET store": async (req, res) => { const data = await storeData(); cdnCache(res, { fallback: 600 }); send(res, 200, data); },

  "GET stock": async (req, res, url) => {
    const ids = (url.searchParams.get("ids") || "").split(",").map(Number).filter(Boolean).slice(0, 60);
    const rows = ids.length ? await q("select product_id as id, ml, stock, active from sizes where product_id = any($1::int[])", [ids]) : [];
    cdnCache(res, { fallback: 0 }); // every order and stock edit clears the CDN copy
    send(res, 200, rows);
  },

  "POST quote": async (req, res) => {
    const b = await body(req);
    const r = await priceOrder(b.items || [], b.code);
    send(res, 200, { totals: r.totals, problems: r.problems, coupon: r.coupon });
  },

  "POST order": async (req, res) => {
    const b = await body(req);
    const c = b.customer || {};
    const customer = { name: clean(c.name, 80), phone: clean(c.phone, 20), address: clean(c.address, 200), area: clean(c.area, 80), city: clean(c.city, 40), notes: clean(c.notes, 400) };
    if (customer.name.length < 3 || !/^0?1[0125]\d{8}$/.test(customer.phone.replace(/\D/g, "")) || customer.address.length < 6) throw fail(400, "Please check your delivery details");
    const method = ["cod", "instapay", "wallet"].includes(b.payment?.method) ? b.payment.method : "cod";
    const proof = typeof b.payment?.screenshot === "string" ? b.payment.screenshot : "";
    // a transfer is only accepted with its screenshot
    if (method !== "cod" && !/^data:image\/(jpeg|png|webp);base64,/.test(proof)) throw fail(400, "The transfer screenshot is required");
    if (proof.length > 1_500_000) throw fail(400, "The screenshot is too large");
    const priced = await priceOrder(b.items || [], b.extras?.code);
    if (priced.problems.length) return send(res, 409, { error: "Some items are no longer available in that quantity", problems: priced.problems });
    // take the stock; if another order got there first, give back what was taken and stop
    const want = Object.values(priced.lines.reduce((a, l) => { const k = `${l.id}:${l.ml}`; (a[k] ||= { id: l.id, ml: l.ml, qty: 0 }).qty += l.qty; return a; }, {}));
    const taken = await q(`update sizes s set stock = s.stock - w.qty from jsonb_to_recordset($1::jsonb) as w(id int, ml int, qty int)
      where s.product_id = w.id and s.ml = w.ml and s.active and s.stock >= w.qty returning s.product_id as id, s.ml, w.qty`, [JSON.stringify(want)]);
    if (taken.length !== want.length) {
      if (taken.length) await q(`update sizes s set stock = s.stock + w.qty from jsonb_to_recordset($1::jsonb) as w(id int, ml int, qty int) where s.product_id = w.id and s.ml = w.ml`, [JSON.stringify(taken)]);
      return send(res, 409, { error: "Some items just sold out", problems: want.filter((w) => !taken.some((t) => t.id === w.id && t.ml === w.ml)) });
    }
    const id = `OVA-${Date.now().toString(36).toUpperCase().slice(-6)}${randomBytes(1).toString("hex").toUpperCase()}`;
    const payment = { method, from: clean(b.payment?.from, 60), amount: clean(b.payment?.amount, 20), hasProof: !!proof };
    const extras = { gift: !!b.extras?.gift, note: clean(b.extras?.note, 400) };
    await q(`insert into orders (id, customer, items, totals, payment, extras, coupon, sid) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, JSON.stringify(customer), JSON.stringify(priced.lines), JSON.stringify(priced.totals), JSON.stringify(payment), JSON.stringify(extras), priced.coupon, clean(b.sid, 60) || null]);
    if (proof) await q("insert into proofs (order_id, mime, data) values ($1, $2, $3)", [id, proof.slice(5, proof.indexOf(";")), proof]);
    if (priced.coupon) await q("update coupons set uses = uses + 1 where code = $1", [priced.coupon]);
    if (b.sid) await q("update leads set converted = true, updated = now() where sid = $1", [clean(b.sid, 60)]);
    await notify({ id, ntfy: `Order ${id} · ${priced.lines.reduce((t, l) => t + l.qty, 0)} items`, title: `New order · ${priced.totals.total.toLocaleString("en-US")} EGP`, body: `${customer.name} · ${customer.city || ""} · ${priced.lines.reduce((t, l) => t + l.qty, 0)} items`, url: `/dashboard/#orders` }).catch(() => {});
    send(res, 200, { id, items: priced.lines, totals: priced.totals });
  },

  "POST coupon": async (req, res) => {
    const b = await body(req);
    const r = await priceOrder(b.items || [], b.code);
    send(res, 200, { ok: !!r.coupon, totals: r.totals, code: r.coupon });
  },

  // someone filling the checkout: kept so the owner can follow up if they never finish
  "POST lead": async (req, res) => {
    const b = await body(req);
    const sid = clean(b.sid, 60), phone = clean(b.phone, 20);
    if (!sid || !(phone.replace(/\D/g, "").length >= 10 || clean(b.name).length >= 3)) return send(res, 204, "");
    await q(`insert into leads (sid, name, phone, city, address, cart, total) values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (sid) do update set name = excluded.name, phone = excluded.phone, city = excluded.city, address = excluded.address, cart = excluded.cart, total = excluded.total, updated = now()
      where leads.converted = false`,
      [sid, clean(b.name, 80), phone, clean(b.city, 40), clean(b.address, 200), JSON.stringify((b.cart || []).slice(0, 30)), int(b.total)]);
    send(res, 204, "");
  },

  "POST subscribe": async (req, res) => {
    const b = await body(req);
    const email = clean(b.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(400, "Please enter a valid email");
    await q("insert into subscribers (email) values ($1) on conflict do nothing", [email]);
    send(res, 200, { ok: true });
  },

  // one beacon per visit (sent when the tab is hidden), not one per click: keeps the database asleep more
  "POST track": async (req, res) => {
    const b = await body(req);
    const sid = clean(b.sid, 60);
    const pages = (Array.isArray(b.pages) ? b.pages : []).slice(0, 60).map((p) => ({ p: clean(p.p, 120), t: int(p.t) }));
    if (!sid || !pages.length) return send(res, 204, "");
    if (BOT.test(req.headers["user-agent"] || "bot") || isOwner(req)) return send(res, 204, ""); // real shoppers only
    const end = new Date(), t0 = Math.min(...pages.map((p) => p.t || Date.now()));
    const start = new Date(t0 > end - 864e5 && t0 <= end ? t0 : end); // a phone with a wrong clock doesn't land on another day
    const saved = await visits.push({ at: end.toISOString(), sid, day: cairoDay(start), started: start.toISOString(), ended: end.toISOString(), pages, device: clean(b.device, 10), ref: clean(b.ref, 120) });
    send(res, 204, "", { "X-Stats": saved }); // waiting = in the cache, saved = in the database
  },

  "GET media": async (req, res, url) => {
    const [m] = await q("select mime, encode(data, 'base64') as b64 from media where id = $1", [clean(url.searchParams.get("id"), 40)]);
    if (!m) return send(res, 404, { error: "Not found" });
    send(res, 200, Buffer.from(m.b64, "base64"), { "Content-Type": m.mime, "Cache-Control": "public, max-age=31536000, immutable" });
  },

  // ---------- owner ----------
  "POST login": async (req, res) => {
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0];
    const t = tries.get(ip) || { n: 0, at: 0 };
    if (t.n >= 8 && Date.now() - t.at < 10 * 60e3) throw fail(429, "Too many tries, wait a few minutes");
    const b = await body(req);
    if (!passwordOk(b.password)) { tries.set(ip, { n: t.n + 1, at: Date.now() }); throw fail(401, "Wrong password"); }
    tries.delete(ip);
    const exp = String(Date.now() + 7 * 864e5);
    send(res, 200, { name: OWNER }, { "Set-Cookie": `ova_dash=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * 86400}` });
  },
  "POST logout": async (req, res) => send(res, 200, { ok: true }, { "Set-Cookie": "ova_dash=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" }),
  "GET me": async (req, res) => send(res, isOwner(req) ? 200 : 401, isOwner(req) ? { name: OWNER } : { error: "Sign in" }),
};

// ---------- new-order alerts (web push to every device the owner switched alerts on) ----------
const VAPID_PUBLIC = "BK3xkLDqId25CK2NrOTiUIdGuChegHPBJtyneV2jWo23HkzQQ2yxAmVYk2uSg_d5tbTZdUnUl23YQsgIlNg6FXM";
// two roads, so an order is never missed: browser push to every device that turned alerts on,
// and the ntfy app (a loud, urgent alert on any phone, even with the browser closed)
async function alertTopic() {
  const [row] = await q("select value from settings where key = 'alerts'");
  if (row?.value?.topic) return row.value.topic;
  const topic = `ova-orders-${randomBytes(9).toString("hex")}`;
  await q("insert into settings (key, value) values ('alerts', $1) on conflict (key) do update set value = excluded.value", [JSON.stringify({ topic })]);
  return topic;
}
async function notify(payload) {
  const result = { sent: 0, failed: [], ntfy: false };
  const jobs = [];
  if (process.env.VAPID_PRIVATE) {
    webpush.setVapidDetails("https://ovaperfume.com", VAPID_PUBLIC, process.env.VAPID_PRIVATE);
    const subs = await q("select endpoint, sub, device from push_subs");
    const data = JSON.stringify(payload);
    for (const s of subs) jobs.push(webpush.sendNotification(s.sub, data, { TTL: 86400, urgency: "high" })
      .then(() => { result.sent++; return q("update push_subs set last_ok = now(), last_error = null where endpoint = $1", [s.endpoint]); })
      .catch((e) => {
        result.failed.push(`${s.device || "device"}: ${e.statusCode || ""} ${String(e.body || e.message).slice(0, 80)}`);
        if (e.statusCode === 404 || e.statusCode === 410) return q("delete from push_subs where endpoint = $1", [s.endpoint]);
        return q("update push_subs set last_error = $2 where endpoint = $1", [s.endpoint, String(e.statusCode || e.message).slice(0, 120)]);
      }));
  }
  const topic = await alertTopic();
  // only the amount and the order number go to ntfy: no customer names or phones leave the store
  jobs.push(fetch(`https://ntfy.sh/${topic}`, { method: "POST", body: payload.body ? `${payload.title}\n${payload.ntfy || ""}` : payload.title,
    headers: { Title: "New order - OVA", Priority: "urgent", Tags: "rotating_light,shopping_bags", Click: "https://ovaperfume.com/dashboard/#orders" } })
    .then((r) => { result.ntfy = r.ok; }).catch(() => {}));
  await Promise.race([Promise.allSettled(jobs), new Promise((ok) => setTimeout(ok, 5000))]);
  return result;
}

// ---------- sample data, so the owner can see the dashboard full; all of it is marked and removable ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const NAMES = ["Mariam Adel", "Omar Khaled", "Nour Hassan", "Youssef Samir", "Salma Tarek", "Ahmed Fathy", "Hana Mostafa", "Karim Nabil", "Farida Ashraf", "Mohamed Gamal", "Laila Sherif", "Ziad Wael", "Malak Hisham", "Seif Ayman", "Jana Ibrahim", "Ali Mahmoud"];
const CITIES = ["Cairo", "Giza", "Alexandria", "Mansoura", "Tanta", "Zagazig", "Ismailia", "Port Said", "Hurghada", "Assiut"];
const PAGES = ["/", "/category.html?c=men", "/category.html?c=women", "/category.html?c=all", "/product.html?id=27", "/product.html?id=12", "/product.html?id=40", "/checkout.html", "/order.html"];
async function seedDemo() {
  const prods = await q("select p.id, p.name, s.ml, s.price from products p join sizes s on s.product_id = p.id and s.active where p.active");
  if (!prods.length) return;
  const phone = () => `01${pick(["0", "1", "2", "5"])}${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
  const orders = [], visits = [], leads = [], subs = [];
  for (let i = 0; i < 64; i++) {
    const d = new Date(Date.now() - Math.random() * 30 * 864e5), lines = [];
    for (let k = 0, n = 1 + Math.floor(Math.random() * 3); k < n; k++) { const p = pick(prods), qty = 1 + (Math.random() < .2 ? 1 : 0); lines.push({ id: p.id, name: p.name, ml: p.ml, qty, price: p.price }); }
    const sub = lines.reduce((t, l) => t + l.price * l.qty, 0);
    const age = (Date.now() - d) / 864e5;
    const status = age > 6 ? pick(["delivered", "delivered", "delivered", "shipped", "cancelled"]) : age > 2 ? pick(["confirmed", "shipped", "delivered", "new"]) : pick(["new", "new", "confirmed"]);
    const method = pick(["cod", "cod", "instapay", "wallet"]);
    orders.push({ id: `DEMO-${(1000 + i).toString(36).toUpperCase()}`, created: d.toISOString(), status, paid: status === "delivered" || (method !== "cod" && status !== "cancelled"),
      customer: { name: pick(NAMES), phone: phone(), city: pick(CITIES), address: `${10 + i} Demo Street`, area: "", notes: "" }, items: lines,
      totals: { gross: sub, gift: 0, coupon: 0, total: sub }, payment: { method, hasProof: false }, extras: { demo: true, gift: Math.random() < .2, note: "" } });
  }
  for (let i = 0; i < 900; i++) {
    const d = new Date(Date.now() - Math.random() * 30 * 864e5), n = 1 + Math.floor(Math.random() * 5);
    const pages = Array.from({ length: n }, (_, k) => ({ p: k ? pick(PAGES) : pick(["/", "/", "/category.html?c=all", "/product.html?id=27"]), t: d.getTime() + k * 40000 }));
    visits.push({ sid: `demo-${i}`, day: d.toISOString().slice(0, 10), started: d.toISOString(), ended: new Date(d.getTime() + n * 40000 + Math.random() * 90000).toISOString(), pages, device: pick(["mobile", "mobile", "mobile", "desktop", "tablet"]), ref: pick(["", "", "instagram.com", "tiktok.com", "google.com", "facebook.com", "wa.me"]) });
  }
  for (let i = 0; i < 11; i++) { const p = pick(prods); leads.push({ sid: `demo-lead-${i}`, name: pick(NAMES), phone: phone(), city: pick(CITIES), address: "", cart: [{ id: p.id, name: p.name, ml: p.ml, qty: 1, price: p.price }], total: p.price, updated: new Date(Date.now() - Math.random() * 10 * 864e5).toISOString() }); }
  for (let i = 0; i < 24; i++) subs.push({ email: `${pick(NAMES).split(" ")[0].toLowerCase()}${i}@demo.ova`, created: new Date(Date.now() - Math.random() * 30 * 864e5).toISOString() });
  await q(`insert into orders (id, created, status, paid, customer, items, totals, payment, extras)
    select id, created, status, paid, customer, items, totals, payment, extras from jsonb_to_recordset($1::jsonb) as x(id text, created timestamptz, status text, paid boolean, customer jsonb, items jsonb, totals jsonb, payment jsonb, extras jsonb) on conflict do nothing`, [JSON.stringify(orders)]);
  await q(`insert into visits select sid, day, started, ended, pages, device, ref from jsonb_to_recordset($1::jsonb) as x(sid text, day date, started timestamptz, ended timestamptz, pages jsonb, device text, ref text) on conflict do nothing`, [JSON.stringify(visits)]);
  await q(`insert into leads (sid, name, phone, city, address, cart, total, updated) select sid, name, phone, city, address, cart, total, updated from jsonb_to_recordset($1::jsonb) as x(sid text, name text, phone text, city text, address text, cart jsonb, total int, updated timestamptz) on conflict do nothing`, [JSON.stringify(leads)]);
  await q(`insert into subscribers select email, created from jsonb_to_recordset($1::jsonb) as x(email text, created timestamptz) on conflict do nothing`, [JSON.stringify(subs)]);
}
async function clearDemo() {
  await q("delete from orders where id like 'DEMO-%'");
  await q("delete from visits where sid like 'demo-%'");
  await q("delete from leads where sid like 'demo-%'");
  await q("delete from subscribers where email like '%@demo.ova'");
}

// owner-only routes
const admin = {
  "GET demo": async (req, res) => { const [r] = await q("select count(*)::int as n from orders where id like 'DEMO-%'"); send(res, 200, { on: r.n > 0 }); },
  "POST demo": async (req, res) => { const b = await body(req); await clearDemo(); if (b.on) await seedDemo(); send(res, 200, { ok: true }); },
  "GET latest": async (req, res) => { const [r] = await q("select id, created, customer->>'name' as name, (totals->>'total')::int as total from orders where id not like 'DEMO-%' order by created desc limit 1"); send(res, 200, r || {}); },
  "POST push-sub": async (req, res) => { const b = await body(req); const sub = b.sub; if (!sub?.endpoint) throw fail(400, "No subscription"); await q("insert into push_subs (endpoint, sub, device) values ($1, $2, $3) on conflict (endpoint) do update set sub = excluded.sub, device = excluded.device", [clean(sub.endpoint, 600), JSON.stringify(sub), clean(b.device, 60) || null]); send(res, 200, { ok: true }); },
  "POST push-off": async (req, res) => { const b = await body(req); await q("delete from push_subs where endpoint = $1", [clean(b.endpoint, 600)]); send(res, 200, { ok: true }); },
  "POST push-test": async (req, res) => send(res, 200, await notify({ id: "TEST", title: "Test · 1,280 EGP", ntfy: "This is how a new order alert looks", body: "This is how a new order alert looks", url: "/dashboard/#orders" })),
  "GET alerts": async (req, res) => send(res, 200, { topic: await alertTopic(), devices: await q("select device, created, last_ok, last_error from push_subs order by created desc") }),
  "GET overview": async (req, res, url) => {
    const days = Math.max(1, Math.min(365, int(url.searchParams.get("days"), 30)));
    const day0 = (n) => `((now() at time zone 'Africa/Cairo')::date - ${n})`, at0 = (n) => `(${day0(n)}::timestamp at time zone 'Africa/Cairo')`; // the shop's own days
    const since = at0(days - 1);
    const [[o], [prev], byDay, byStatus, top, visits, [leads], [subs], recent, lowStock] = await Promise.all([
      q(`select count(*)::int as orders,
          count(*) filter (where status in ('confirmed','shipped','delivered'))::int as confirmed,
          count(*) filter (where status = 'delivered' and paid)::int as done,
          count(*) filter (where status = 'cancelled')::int as cancelled,
          coalesce(sum((totals->>'total')::int) filter (where status <> 'cancelled'),0)::int as booked,
          coalesce(sum((totals->>'total')::int) filter (where paid),0)::int as collected,
          count(distinct customer->>'phone')::int as customers
        from orders where created >= ${since}`),
      q(`select count(*)::int as orders, coalesce(sum((totals->>'total')::int) filter (where paid),0)::int as collected,
          coalesce(sum((totals->>'total')::int) filter (where status <> 'cancelled'),0)::int as booked
        from orders where created >= ${at0(days * 2 - 1)} and created < now() - interval '${days} days'`),
      q(`select to_char(d, 'YYYY-MM-DD') as day,
          coalesce((select sum((totals->>'total')::int) from orders where (created at time zone 'Africa/Cairo')::date = d and status <> 'cancelled'),0)::int as booked,
          coalesce((select sum((totals->>'total')::int) from orders where (created at time zone 'Africa/Cairo')::date = d and paid),0)::int as collected,
          coalesce((select count(*) from orders where (created at time zone 'Africa/Cairo')::date = d),0)::int as orders,
          coalesce((select count(*) from visits where day = d),0)::int as visitors
        from generate_series(${day0(days - 1)}, ${day0(0)}, '1 day') d order by d`),
      q(`select status, count(*)::int as n from orders where created >= ${since} group by status`),
      q(`select (i->>'id')::int as id, i->>'name' as name, sum((i->>'qty')::int)::int as qty, sum((i->>'qty')::int * (i->>'price')::int)::int as revenue
        from orders, jsonb_array_elements(items) i where created >= ${since} and status <> 'cancelled' group by 1,2 order by qty desc limit 6`),
      q(`select count(*)::int as visitors, coalesce(sum(jsonb_array_length(pages)),0)::int as views,
          count(*) filter (where jsonb_array_length(pages) = 1)::int as bounced
        from visits where day >= ${day0(days - 1)}`),
      q(`select count(*)::int as n, coalesce(sum(total),0)::int as value from leads where not converted and updated >= ${since}`),
      q(`select count(*)::int as n from subscribers`),
      q(`select id, created, status, paid, customer->>'name' as name, (totals->>'total')::int as total, jsonb_array_length(items) as lines from orders order by created desc limit 6`),
      q(`select p.id, p.name, s.ml, s.stock from sizes s join products p on p.id = s.product_id where s.active and p.active and s.stock <= 2 order by s.stock, p.name limit 8`),
    ]);
    send(res, 200, { days, now: o, prev, byDay, byStatus, top, visits: visits[0], leads, subscribers: subs.n, recent, lowStock });
  },

  "GET orders": async (req, res, url) => {
    const status = url.searchParams.get("status");
    const rows = await q(`select id, created, status, paid, customer, items, totals, payment, extras, coupon from orders ${status ? "where status = $1" : ""} order by created desc limit 500`, status ? [status] : []);
    send(res, 200, rows);
  },
  "GET order": async (req, res, url) => {
    const id = clean(url.searchParams.get("id"), 40);
    const [o] = await q("select * from orders where id = $1", [id]);
    if (!o) throw fail(404, "No such order");
    const [p] = await q("select data from proofs where order_id = $1", [id]);
    send(res, 200, { ...o, proof: p?.data || null });
  },
  "POST order-status": async (req, res) => {
    const b = await body(req);
    const id = clean(b.id, 40);
    const [o] = await q("select status, items from orders where id = $1", [id]);
    if (!o) throw fail(404, "No such order");
    const status = ["new", "confirmed", "shipped", "delivered", "cancelled"].includes(b.status) ? b.status : o.status;
    // cancelling puts the bottles back on the shelf; un-cancelling takes them again
    if (status === "cancelled" && o.status !== "cancelled") await q(`update sizes s set stock = s.stock + w.qty from jsonb_to_recordset($1::jsonb) as w(id int, ml int, qty int) where s.product_id = w.id and s.ml = w.ml`, [JSON.stringify(o.items)]);
    if (o.status === "cancelled" && status !== "cancelled") await q(`update sizes s set stock = greatest(0, s.stock - w.qty) from jsonb_to_recordset($1::jsonb) as w(id int, ml int, qty int) where s.product_id = w.id and s.ml = w.ml`, [JSON.stringify(o.items)]);
    const paid = b.paid === undefined ? null : !!b.paid;
    await q("update orders set status = $2, paid = coalesce($3, paid) where id = $1", [id, status, paid]);
    send(res, 200, { ok: true });
  },
  "POST order-delete": async (req, res) => {
    const b = await body(req);
    await q("delete from proofs where order_id = $1", [clean(b.id, 40)]);
    await q("delete from orders where id = $1", [clean(b.id, 40)]);
    send(res, 200, { ok: true });
  },

  "GET products": async (req, res) => {
    const [prods, sizes] = await Promise.all([q("select * from products order by id"), q("select * from sizes order by ml")]);
    const by = {};
    for (const s of sizes) (by[s.product_id] ||= []).push(s);
    send(res, 200, prods.map((p) => ({ ...p, sizes: by[p.id] || [] })));
  },
  "POST product": async (req, res) => {
    const b = await body(req);
    let id = int(b.id);
    if (!id) [{ id }] = await q("select coalesce(max(id),0) + 1 as id from products");
    if (clean(b.name).length < 2) throw fail(400, "The product needs a name");
    const [brand] = await q("select key from brands where key = $1", [clean(b.brand, 60)]);
    if (!brand) throw fail(400, "Choose a brand");
    const media = (Array.isArray(b.media) ? b.media : []).slice(0, 12).map((m) => ({ type: m.type === "video" ? "video" : "image", url: clean(m.url, 400) })).filter((m) => m.url);
    const pyr = b.pyramid && typeof b.pyramid === "object" ? b.pyramid : {};
    const notes = (Array.isArray(b.notes) ? b.notes : []).map((n) => clean(n, 40)).filter(Boolean).slice(0, 8);
    await q(`insert into products (id, name, brand, gender, origin, notes, pyramid, longevity, sillage, is_new, active, description, image, media, sale, pieces, was, box, box_price)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      on conflict (id) do update set name=excluded.name, brand=excluded.brand, gender=excluded.gender, origin=excluded.origin, notes=excluded.notes, pyramid=excluded.pyramid,
        longevity=excluded.longevity, sillage=excluded.sillage, is_new=excluded.is_new, active=excluded.active, description=excluded.description, image=excluded.image, media=excluded.media, sale=excluded.sale, pieces=excluded.pieces, was=excluded.was, box=excluded.box, box_price=excluded.box_price`,
      [id, clean(b.name, 120), brand.key, ["men", "women", "unisex"].includes(b.gender) ? b.gender : "unisex", b.origin === "east" ? "east" : "designer",
        JSON.stringify(notes), JSON.stringify(pyr), clean(b.longevity, 40) || null, clean(b.sillage, 40) || null, !!b.isNew, b.active !== false,
        clean(b.description, 2000) || null, clean(b.image, 400) || null, JSON.stringify(media), Math.max(0, Math.min(90, int(b.sale))), int(b.pieces) > 0 ? int(b.pieces) : null, int(b.was) > 0 ? int(b.was) : null, !!b.box, Math.max(0, int(b.boxPrice))]);
    for (const s of Array.isArray(b.sizes) ? b.sizes : []) {
      const ml = int(s.ml);
      if (!ml) continue;
      await q(`insert into sizes (product_id, ml, active, price, stock, sale) values ($1,$2,$3,$4,$5,$6)
        on conflict (product_id, ml) do update set active=excluded.active, price=excluded.price, stock=excluded.stock, sale=excluded.sale`,
        [id, ml, !!s.active, Math.max(0, int(s.price)), Math.max(0, int(s.stock)), Math.max(0, Math.min(90, int(s.sale)))]);
    }
    send(res, 200, { id });
  },
  "POST product-delete": async (req, res) => {
    const b = await body(req);
    await q("update products set active = false where id = $1", [int(b.id)]);
    send(res, 200, { ok: true });
  },
  "POST stock": async (req, res) => {
    const b = await body(req);
    await q("update sizes set stock = $3 where product_id = $1 and ml = $2", [int(b.id), int(b.ml), Math.max(0, int(b.stock))]);
    send(res, 200, { ok: true });
  },
  "POST media": async (req, res) => {
    const b = await body(req);
    const m = /^data:(image\/(?:webp|jpeg|png)|video\/mp4);base64,(.+)$/.exec(String(b.data || ""));
    if (!m) throw fail(400, "Upload a WebP, JPEG, PNG or MP4");
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 3_200_000) throw fail(413, "That file is too large (3 MB at most)");
    const id = randomBytes(9).toString("base64url");
    await q("insert into media (id, mime, data) values ($1, $2, decode($3, 'base64'))", [id, m[1], m[2]]);
    send(res, 200, { url: `/api/media?id=${id}` });
  },

  "GET placements": async (req, res) => send(res, 200, await q("select list, product_id, pos from placements order by list, pos")),
  "POST placements": async (req, res) => {
    const b = await body(req);
    const list = clean(b.list, 60);
    if (!/^(home:\w+|cat:[\w-]+|brand:[\w-]+)$/.test(list)) throw fail(400, "Unknown list");
    const ids = (b.ids || []).map(Number).filter(Boolean);
    await q("delete from placements where list = $1", [list]);
    if (ids.length) await q("insert into placements (list, product_id, pos) select $1, id, ord - 1 from unnest($2::int[]) with ordinality as t(id, ord)", [list, ids]);
    send(res, 200, { ok: true });
  },

  "GET brands": async (req, res) => send(res, 200, await q("select b.*, (select count(*) from products p where p.brand = b.key and p.active)::int as count from brands b order by pos, title")),
  "POST brand": async (req, res) => {
    const b = await body(req);
    const title = clean(b.title, 60);
    if (title.length < 2) throw fail(400, "The brand needs a name");
    const key = clean(b.key, 60) || title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await q(`insert into brands (key, title, origin, pos, logo) values ($1,$2,$3,$4,$5) on conflict (key) do update set title = excluded.title, origin = excluded.origin, pos = excluded.pos, logo = coalesce(excluded.logo, brands.logo)`,
      [key, title, b.origin === "east" ? "east" : "designer", int(b.pos), clean(b.logo, 400) || null]);
    send(res, 200, { key });
  },
  "POST brands-order": async (req, res) => {
    const b = await body(req);
    const keys = (b.keys || []).map((k) => clean(k, 60));
    if (keys.length) await q("update brands set pos = t.ord from unnest($1::text[]) with ordinality as t(key, ord) where brands.key = t.key", [keys]);
    send(res, 200, { ok: true });
  },
  "GET categories": async (req, res) => send(res, 200, await q("select c.*, coalesce((select json_agg(product_id) from cat_items i where i.cat = c.key), '[]') as items from categories c order by pos")),
  "POST category": async (req, res) => {
    const b = await body(req);
    const title = clean(b.title, 60);
    if (title.length < 2) throw fail(400, "The category needs a name");
    let key = clean(b.key, 40);
    const isNew = !key;
    if (isNew) {
      key = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `c${Date.now().toString(36)}`;
      if (["all", "men", "women", "designer", "east"].includes(key) || (await q("select 1 from categories where key = $1", [key])).length) key += `-${Date.now().toString(36).slice(-4)}`;
    }
    await q(`insert into categories (key, title, image, pos, custom) values ($1, $2, $3, $4, $5)
      on conflict (key) do update set title = excluded.title, image = coalesce(excluded.image, categories.image), pos = excluded.pos`,
      [key, title, clean(b.image, 400) || null, b.pos == null ? 99 : int(b.pos), isNew]);
    send(res, 200, { key });
  },
  "POST category-delete": async (req, res) => {
    const b = await body(req);
    const key = clean(b.key, 40);
    await q("delete from categories where key = $1 and custom", [key]);
    await q("delete from cat_items where cat = $1", [key]);
    await q("delete from placements where list = $1", [`cat:${key}`]);
    send(res, 200, { ok: true });
  },
  "POST cat-items": async (req, res) => {
    const b = await body(req);
    const cat = clean(b.cat, 40), ids = (b.ids || []).map(Number).filter(Boolean);
    await q("delete from cat_items where cat = $1", [cat]);
    if (ids.length) await q("insert into cat_items (cat, product_id) select $1, unnest($2::int[]) on conflict do nothing", [cat, ids]);
    send(res, 200, { ok: true });
  },
  "POST product-brand": async (req, res) => {
    const b = await body(req);
    const [brand] = await q("select key from brands where key = $1", [clean(b.brand, 60)]);
    if (!brand) throw fail(400, "Unknown brand");
    const ids = (b.ids || [b.id]).map(Number).filter(Boolean);
    await q("update products set brand = $1 where id = any($2::int[])", [brand.key, ids]);
    send(res, 200, { ok: true });
  },

  "GET settings": async (req, res) => send(res, 200, await settings()),
  "POST settings": async (req, res) => {
    const b = await body(req);
    const allowed = {
      offer: (v) => ({ on: !!v.on, buy: Math.max(1, Math.min(10, int(v.buy, 2))), get: Math.max(1, Math.min(5, int(v.get, 1))) }),
      sale: (v) => ({ on: !!v.on, pct: Math.max(0, Math.min(90, int(v.pct))) }),
      store: (v) => ({ name: clean(v.name, 60), whatsapp: clean(v.whatsapp, 20), instapay: clean(v.instapay, 60), wallet: clean(v.wallet, 20) }),
    };
    for (const [k, v] of Object.entries(b)) if (allowed[k] && v && typeof v === "object") {
      await q("insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [k, JSON.stringify(allowed[k](v))]);
    }
    send(res, 200, await settings());
  },

  "GET coupons": async (req, res) => send(res, 200, await q("select * from coupons order by created desc")),
  "POST coupon-save": async (req, res) => {
    const b = await body(req);
    const code = clean(b.code, 40).toUpperCase().replace(/\s+/g, "");
    if (code.length < 3) throw fail(400, "The code needs at least 3 letters");
    await q(`insert into coupons (code, pct, amount, min_total, max_uses, active, expires) values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (code) do update set pct=excluded.pct, amount=excluded.amount, min_total=excluded.min_total, max_uses=excluded.max_uses, active=excluded.active, expires=excluded.expires`,
      [code, Math.max(0, Math.min(90, int(b.pct))), Math.max(0, int(b.amount)), Math.max(0, int(b.min_total)), b.max_uses ? int(b.max_uses) : null, b.active !== false, b.expires || null]);
    send(res, 200, { code });
  },
  "POST coupon-delete": async (req, res) => {
    const b = await body(req);
    await q("delete from coupons where code = $1", [clean(b.code, 40)]);
    send(res, 200, { ok: true });
  },

  "GET customers": async (req, res) => send(res, 200, await q(`select customer->>'phone' as phone, max(customer->>'name') as name, max(customer->>'city') as city,
      count(*)::int as orders, coalesce(sum((totals->>'total')::int) filter (where status <> 'cancelled'),0)::int as spent, max(created) as last
    from orders group by 1 order by last desc limit 1000`)),
  "GET leads": async (req, res) => send(res, 200, await q("select * from leads where not converted order by updated desc limit 500")),
  "POST lead-delete": async (req, res) => { const b = await body(req); await q("delete from leads where sid = $1", [clean(b.sid, 60)]); send(res, 200, { ok: true }); },
  "GET subscribers": async (req, res) => send(res, 200, await q("select * from subscribers order by created desc limit 2000")),
  "GET analytics": async (req, res, url) => {
    const days = Math.max(1, Math.min(365, int(url.searchParams.get("days"), 30)));
    const from = `((now() at time zone 'Africa/Cairo')::date - ${days})`; // days after this one, in the shop's time
    const [byDay, pages, entries, exits, devices, refs, [tot]] = await Promise.all([
      q(`select to_char(day,'YYYY-MM-DD') as day, count(*)::int as visitors, sum(jsonb_array_length(pages))::int as views from visits where day > ${from} group by day order by day`),
      q(`select pg->>'p' as path, count(*)::int as views from visits, jsonb_array_elements(pages) pg where day > ${from} group by 1 order by 2 desc limit 15`),
      q(`select pages->0->>'p' as path, count(*)::int as n from visits where day > ${from} group by 1 order by 2 desc limit 8`),
      q(`select pages->-1->>'p' as path, count(*)::int as n from visits where day > ${from} group by 1 order by 2 desc limit 8`),
      q(`select coalesce(device,'?') as device, count(*)::int as n from visits where day > ${from} group by 1 order by 2 desc`),
      q(`select coalesce(nullif(ref,''),'Direct') as ref, count(*)::int as n from visits where day > ${from} group by 1 order by 2 desc limit 8`),
      q(`select count(*)::int as visitors, coalesce(sum(jsonb_array_length(pages)),0)::int as views,
          count(*) filter (where jsonb_array_length(pages) = 1)::int as bounced,
          coalesce(avg(extract(epoch from ended - started)),0)::int as seconds,
          (select count(distinct sid) from orders where created >= ((${from} + 1)::timestamp at time zone 'Africa/Cairo') and sid is not null)::int as buyers
        from visits where day > ${from}`),
    ]);
    send(res, 200, { days, byDay, pages, entries, exits, devices, refs, total: tot });
  },
};

// ---------- partner API for the owner's CRM: /api/v1/*, protected by a secret key (CRM_API_KEY) ----------
function crmAuth(req) {
  const want = process.env.CRM_API_KEY;
  if (!want || want.length < 16) throw fail(503, "The CRM API is not switched on yet");
  const h = String(req.headers["x-api-key"] || String(req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
  const a = createHmac("sha256", "crm").update(h).digest(), b = createHmac("sha256", "crm").update(want).digest();
  if (!timingSafeEqual(a, b)) throw fail(401, "Invalid API key");
}
const crm = {
  "GET v1/orders": async (req, res, url) => {
    const status = clean(url.searchParams.get("status"), 20), since = clean(url.searchParams.get("since"), 40);
    const limit = Math.max(1, Math.min(500, int(url.searchParams.get("limit"), 100))), offset = Math.max(0, int(url.searchParams.get("offset")));
    const where = [], args = [];
    if (status) { args.push(status); where.push(`status = $${args.length}`); }
    if (since && !Number.isNaN(Date.parse(since))) { args.push(new Date(since).toISOString()); where.push(`created >= $${args.length}`); }
    args.push(limit, offset);
    const rows = await q(`select id, created, status, paid, customer, items, totals, payment, extras, coupon from orders ${where.length ? "where " + where.join(" and ") : ""} order by created asc limit $${args.length - 1} offset $${args.length}`, args);
    send(res, 200, { count: rows.length, limit, offset, orders: rows });
  },
  "GET v1/order": async (req, res, url) => {
    const [o] = await q("select id, created, status, paid, customer, items, totals, payment, extras, coupon from orders where id = $1", [clean(url.searchParams.get("id"), 40)]);
    if (!o) throw fail(404, "No such order");
    send(res, 200, o);
  },
  "GET v1/products": async (req, res) => {
    const [prods, sizes] = await Promise.all([q("select id, name, brand, gender, origin, active from products order by id"), q("select product_id, ml, price, stock, sale, active from sizes order by ml")]);
    const by = {};
    for (const s of sizes) (by[s.product_id] ||= []).push({ ml: s.ml, price: s.price, stock: s.stock, sale: s.sale, active: s.active });
    send(res, 200, { products: prods.map((p) => ({ ...p, sizes: by[p.id] || [] })) });
  },
  "GET v1/stock": async (req, res) => send(res, 200, { stock: await q("select s.product_id as id, p.name, s.ml, s.stock, s.price, s.active from sizes s join products p on p.id = s.product_id order by s.product_id, s.ml") }),
  "GET v1/customers": async (req, res) => send(res, 200, { customers: await q(`select customer->>'phone' as phone, max(customer->>'name') as name, max(customer->>'city') as city,
      count(*)::int as orders, coalesce(sum((totals->>'total')::int) filter (where status <> 'cancelled'),0)::int as spent, max(created) as last
    from orders group by 1 order by last desc limit 1000`) }),
  // body: { "id": 17, "ml": 100, "stock": 25 }
  "POST v1/stock": (req, res, url) => admin["POST stock"](req, res, url),
  // body: { "id": "<order id>", "status": "confirmed|shipped|delivered|cancelled", "paid": true }
  "POST v1/order-status": (req, res, url) => admin["POST order-status"](req, res, url),
};

// a successful save clears the shop's CDN copy before the answer goes out
async function withPurge(on, res, run) {
  if (!on) return run();
  const end = res.end.bind(res);
  let done;
  res.end = (d) => { done = (res.statusCode < 400 ? purgeStore() : Promise.resolve()).then(() => end(d)); return res; };
  try { await run(); await done; } finally { res.end = end; }
}

export default async function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const route = (url.searchParams.get("r") || url.pathname.replace(/^\/api\/?/, "")).replace(/^admin\//, "admin:").replace(/\/$/, "");
  try {
    if (route.startsWith("v1/")) {
      crmAuth(req); // checked before the database is touched, so a wrong key costs nothing
      await ensure();
      const f = crm[`${req.method} ${route}`];
      if (!f) return send(res, 404, { error: "Not found" });
      return await withPurge(req.method === "POST", res, () => f(req, res, url));
    }
    if (!/^(GET me|POST logout|POST track)$/.test(`${req.method} ${route}`)) await ensure(); // these don't touch the database (track saves later)
    const isAdmin = route.startsWith("admin:");
    const key = `${req.method} ${isAdmin ? route.slice(6) : route}`;
    const fn = isAdmin ? admin[key] : routes[key];
    if (!fn) return send(res, 404, { error: "Not found" });
    if (isAdmin && !isOwner(req)) return send(res, 401, { error: "Sign in" });
    if (isAdmin && /^GET (analytics|overview)$/.test(key)) await visits.drain().catch((e) => console.error('waiting visits not saved:', e.message)); // the figures include the visits still waiting
    await withPurge(isAdmin ? req.method === "POST" && !/^POST (push-|lead-|media)/.test(key) : key === "POST order", res, () => fn(req, res, url));
  } catch (e) {
    if (!e.status) console.error(e);
    send(res, e.status || 500, { error: e.status ? e.message : "Something went wrong" });
  }
}
