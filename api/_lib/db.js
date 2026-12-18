// One tiny query helper over Neon's HTTP driver: no open connections, nothing to keep warm.
// Locally (no DATABASE_URL) the same SQL runs on PGlite, a real Postgres in WebAssembly.
import { readFileSync } from "node:fs";
import { join } from "node:path";

let run;
async function driver() {
  if (run) return run;
  if (process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    run = (text, params = []) => sql.query(text, params);
  } else if (process.env.LOCAL_PGLITE) {
    const { PGlite } = await import(process.env.LOCAL_PGLITE);
    const db = new PGlite(process.env.LOCAL_PGDATA || undefined);
    run = async (text, params = []) => (await db.query(text, params)).rows;
  } else {
    throw Object.assign(new Error("Database is not connected yet"), { status: 503 });
  }
  return run;
}

export async function q(text, params) {
  const r = await driver();
  return r(text, params);
}

// ---------- schema: created on first use, seeded once from the static catalog ----------
const SCHEMA = `
create table if not exists brands (key text primary key, title text not null, origin text not null default 'designer', logo text, pos int not null default 0);
create table if not exists products (
  id int primary key, name text not null, brand text not null, gender text not null default 'unisex', origin text not null default 'designer',
  notes jsonb not null default '[]', pyramid jsonb not null default '{}', longevity text, sillage text, is_new boolean not null default false,
  active boolean not null default true, description text, image text, media jsonb not null default '[]', sale int not null default 0,
  created timestamptz not null default now());
create table if not exists sizes (product_id int not null, ml int not null, active boolean not null default false, price int not null, stock int not null default 0, sale int not null default 0, primary key (product_id, ml));
create table if not exists placements (list text not null, product_id int not null, pos int not null, primary key (list, product_id));
create table if not exists categories (key text primary key, title text not null, pos int not null default 0);
create table if not exists settings (key text primary key, value jsonb not null);
create table if not exists coupons (code text primary key, pct int not null default 0, amount int not null default 0, min_total int not null default 0, max_uses int, uses int not null default 0, active boolean not null default true, expires date, created timestamptz not null default now());
create table if not exists orders (
  id text primary key, created timestamptz not null default now(), status text not null default 'new', customer jsonb not null, items jsonb not null,
  totals jsonb not null, payment jsonb not null, extras jsonb not null default '{}', coupon text, sid text, paid boolean not null default false);
create table if not exists proofs (order_id text primary key, mime text not null, data text not null);
create table if not exists leads (sid text primary key, name text, phone text, city text, address text, cart jsonb, total int, updated timestamptz not null default now(), converted boolean not null default false);
create table if not exists subscribers (email text primary key, created timestamptz not null default now());
create table if not exists media (id text primary key, mime text not null, data bytea not null, created timestamptz not null default now());
create table if not exists visits (sid text not null, day date not null, started timestamptz not null, ended timestamptz not null, pages jsonb not null, device text, ref text, primary key (sid, day));
alter table categories add column if not exists image text;
alter table categories add column if not exists custom boolean not null default false;
alter table products add column if not exists pieces int;
alter table products add column if not exists was int;
alter table products add column if not exists box boolean not null default false;
alter table products add column if not exists box_price int not null default 0;
create table if not exists cat_items (cat text not null, product_id int not null, primary key (cat, product_id));
create table if not exists push_subs (endpoint text primary key, sub jsonb not null, created timestamptz not null default now());
alter table push_subs add column if not exists device text;
alter table push_subs add column if not exists last_ok timestamptz;
alter table push_subs add column if not exists last_error text;
create index if not exists orders_created on orders (created desc);
create index if not exists visits_day on visits (day);
`;

const SIZES = [30, 40, 50, 100, 150, 200];
export const mlOf = (name) => Number(/(\d+)\s*ml/i.exec(name || "")?.[1]) || 100;

// Bump when SCHEMA changes. A cold start then costs one tiny query instead of ~30.
const SCHEMA_V = "2026-12-18";
let ready;
export function ensure() {
  ready ||= (async () => {
    const v = await q("select value #>> '{}' as v from settings where key = 'schema_v'").catch(() => []);
    if (v[0]?.v === SCHEMA_V) return;
    for (const stmt of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) await q(stmt);
    await q("insert into settings (key, value) values ('schema_v', $1::jsonb) on conflict (key) do update set value = excluded.value", [JSON.stringify(SCHEMA_V)]);
    const [{ n }] = await q("select count(*)::int as n from products");
    if (n) return;
    const cat = JSON.parse(readFileSync(join(process.cwd(), "assets/catalog.json"), "utf8"));
    const J = (rows) => [JSON.stringify(rows)];
    await q(`insert into brands (key, title, origin, logo, pos) select key, title, origin, logo, pos from jsonb_to_recordset($1::jsonb) as t(key text, title text, origin text, logo text, pos int) on conflict do nothing`,
      J(cat.brands.map((b, i) => ({ key: b.key, title: b.title, origin: b.origin || "designer", logo: b.logo || null, pos: i }))));
    await q(`insert into products (id, name, brand, gender, origin, notes, pyramid, longevity, sillage, is_new)
      select id, name, brand, gender, origin, notes, pyramid, longevity, sillage, is_new from jsonb_to_recordset($1::jsonb)
      as t(id int, name text, brand text, gender text, origin text, notes jsonb, pyramid jsonb, longevity text, sillage text, is_new boolean) on conflict do nothing`,
      J(cat.products.map((p) => ({ id: p.id, name: p.name, brand: p.brand, gender: p.gender, origin: p.origin, notes: p.notes || [], pyramid: p.pyramid || {}, longevity: p.longevity ?? null, sillage: p.sillage ?? null, is_new: !!p.isNew }))));
    // every bottle gets the six sizes; only its own size is on, with 5 in stock
    await q(`insert into sizes (product_id, ml, active, price, stock) select product_id, ml, active, price, stock from jsonb_to_recordset($1::jsonb)
      as t(product_id int, ml int, active boolean, price int, stock int) on conflict do nothing`,
      J(cat.products.flatMap((p) => SIZES.map((ml) => ({ product_id: p.id, ml, active: ml === (p.ml || mlOf(p.name)), price: p.price, stock: ml === (p.ml || mlOf(p.name)) ? 5 : 0 })))));
    await q(`insert into categories (key, title, pos) values ('men','Men',0),('women','Women',1),('designer','Designer',2),('east','Middle Eastern',3) on conflict do nothing`);
    await q(`insert into settings (key, value) values ('offer', '{"on":true,"buy":2,"get":1}'), ('sale', '{"on":false,"pct":0}') on conflict do nothing`);
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

