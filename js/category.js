import { $, $$, el, brands, products, brandOf, logo, card, chrome, motionKit, breathe, ordered, catOf, inCategory } from "./shop.js?v=100";

// ?c=men | women | designer | east | all     or     ?b=<brand key>
const query = new URLSearchParams(location.search);
const house = brandOf[query.get("b")];
const SETS = {
  men: { title: "Men", line: "Bold, warm and fresh, for him", test: (p) => p.gender === "men" || p.gender === "unisex" },
  women: { title: "Women", line: "Floral, sweet and radiant, for her", test: (p) => p.gender === "women" || p.gender === "unisex" },
  designer: { title: "Niche & Designer", line: "The great European and American houses", test: (p) => p.origin === "designer" },
  east: { title: "Middle Eastern", line: "Oud, amber and the art of Arabian perfumery", test: (p) => p.origin === "east" },
  all: { title: "All perfumes", line: "Every fragrance we carry", test: () => true },
};
// a name or a collection made in the dashboard
for (const [k, v] of Object.entries(SETS)) { const c = catOf(k); if (c && c.title) v.title = c.title; v.test = ((t) => (p) => t(p) || inCategory(p, k))(v.test); }
const own = catOf(query.get("c"));
if (own?.custom) SETS[own.key] = { title: own.title, line: "A collection chosen by OVA", test: (p) => inCategory(p, own.key) };
const set = house
  ? { title: house.title, line: `${house.count} ${house.count === 1 ? "fragrance" : "fragrances"} from the house`, test: (p) => p.brand === house.key }
  : SETS[query.get("c")] ?? SETS.all;
const list = ordered(products.filter(set.test), house ? `brand:${house.key}` : `cat:${SETS[query.get("c")] ? query.get("c") : "all"}`);

document.title = `${set.title} perfumes in Egypt | OVA`;
document.querySelector('meta[name="description"]').content = `${set.title}: ${set.line}. Original perfumes from OVA Egypt, cash on delivery to all governorates.`;
document.head.append(Object.assign(document.createElement("link"), { rel: "canonical", href: "https://ovaperfume.com/category.html" + (house ? `?b=${house.key}` : SETS[query.get("c")] ? `?c=${encodeURIComponent(query.get("c"))}` : "") }));
$(".cat-title h1").textContent = set.title;
$(".cat-title p").textContent = set.line;
$(".crumbs b").textContent = set.title;
if (house) $(".cat-title h1").before(logo(house));
for (const link of $$(".header__nav a")) {
  const href = link.getAttribute("href");
  if (href === `category.html?c=${query.get("c")}`) link.setAttribute("aria-current", "page");
}

// filters: the houses present in this set (or the four categories on a house page)
const state = { filter: "all", sort: "featured" };
const chips = house
  ? [["all", "All"], ["men", "Men"], ["women", "Women"], ["unisex", "Unisex"]].filter(([k]) => k === "all" || list.some((p) => p.gender === k))
  : [["all", "All"], ...brands.filter((b) => list.some((p) => p.brand === b.key)).map((b) => [b.key, b.title])];
$(".chips").append(...chips.map(([key, label]) => {
  const chip = el("button", { className: "chip", type: "button", textContent: label });
  chip.setAttribute("aria-pressed", key === "all");
  chip.addEventListener("click", () => {
    state.filter = key;
    for (const c of $$(".chip")) c.setAttribute("aria-pressed", c === chip);
    paint(true);
  });
  return chip;
}));
$(".sort").addEventListener("change", (e) => { state.sort = e.target.value; paint(true); });

const made = new Map();
const cardFor = (p) => { if (!made.has(p.id)) made.set(p.id, card(p)); return made.get(p.id); };
let shownList = [], drawn = 0;
const STEP = 24;
const more = () => {
  const next = shownList.slice(drawn, drawn + STEP).map(cardFor);
  $("#grid").append(...next);
  drawn += next.length;
};
// a marker under the grid: when it comes near, the next batch is drawn
const sentinel = Object.assign(document.createElement("div"), { className: "listing__more" });
$(".listing").append(sentinel);
new IntersectionObserver(([e]) => { if (e.isIntersecting && drawn < shownList.length) more(); }, { rootMargin: "900px 0px" }).observe(sentinel);
// keep drawing while the marker stays in reach (an observer only fires on change)
setInterval(() => { if (drawn < shownList.length && sentinel.getBoundingClientRect().top < innerHeight + 900) more(); }, 400);
function paint(animate) {
  let shown = list.filter((p) => state.filter === "all" || p.brand === state.filter || p.gender === state.filter);
  if (state.sort === "low") shown = [...shown].sort((a, b) => a.price - b.price);
  if (state.sort === "high") shown = [...shown].sort((a, b) => b.price - a.price);
  if (state.sort === "name") shown = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  shownList = shown; drawn = 0;
  $("#grid").replaceChildren();
  more();
  // arriving at a particular bottle: make sure its card exists
  const want = Number(location.hash.replace("#p-", ""));
  while (want && drawn < shownList.length && !shownList.slice(0, drawn).some((p) => p.id === want)) more();
  $(".listing__empty").hidden = shown.length > 0;
  $(".count").textContent = `${shown.length} ${shown.length === 1 ? "fragrance" : "fragrances"}`;
}

chrome({ isStuck: () => true });
await breathe();
const kit = motionKit();
paint(false);

// arriving from a search or a cart link: go to that bottle
const target = location.hash && $(location.hash);
if (target) setTimeout(() => { target.scrollIntoView({ block: "center" }); target.classList.add("is-on"); }, 500);

if (kit) {
  const { gsap, letters, cards: reveal } = kit;
  // calm, sn2-like: things fade up a little, one after another
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".cat-hero img", { opacity: 0, scale: 1.04, duration: 1.2 })
    .from([".crumbs", ".cat-title .logo", ".cat-title h1", ".cat-title p"].filter((s) => $(s)), { opacity: 0, y: 18, stagger: .08, duration: .8 }, "-=.7")
    .from(".tools-bar", { opacity: 0, y: 12, duration: .6, clearProps: "all" }, "-=.4");
}
