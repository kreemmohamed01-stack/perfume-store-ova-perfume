// Two home sections: the scent finder (three questions, three matches) and the gift box builder
// (pick three bottles, the lid closes, the third is the gift).
import { $, $$, el, money, thumb, products, brandOf, cart } from "./shop.js";

const notesOf = (p) => [...(p.notes || []), ...["top", "middle", "base"].flatMap((k) => (Array.isArray(p.pyramid?.[k]) ? p.pyramid[k] : []))].join(" ").toLowerCase();
const FAMILY = {
  fresh: ["bergamot", "lemon", "grapefruit", "mandarin", "orange", "tangerine", "mint", "lavender", "neroli", "basil", "marine", "sea", "aquatic", "green", "apple", "pineapple", "citrus", "ginger", "lime"],
  sweet: ["vanilla", "caramel", "sugar", "tonka", "praline", "cupcake", "marshmallow", "cocoa", "chocolate", "honey", "almond", "pistachio", "coffee", "strawberry", "raspberry", "cherry", "rum", "pear", "peach"],
  floral: ["rose", "jasmine", "iris", "peony", "tuberose", "blossom", "magnolia", "ylang", "gardenia", "lily", "violet", "hyacinth", "freesia", "floral", "orchid"],
  warm: ["saffron", "oud", "agarwood", "amber", "cinnamon", "cardamom", "pepper", "nutmeg", "tobacco", "leather", "patchouli", "sandalwood", "cedar", "vetiver", "incense", "labdanum", "spice", "wood"],
};
const hits = (text, fam) => FAMILY[fam].reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);

// ---------- scent finder ----------
(function finder() {
  const root = $("#finder");
  if (!root) return;
  const Q = [
    { key: "who", title: "Who is it for?", options: [
      ["men", "For him", "Bold, clean, magnetic"], ["women", "For her", "Soft, radiant, unforgettable"], ["any", "For anyone", "Shared, unisex, free"]] },
    { key: "family", title: "Which world draws you in?", options: [
      ["fresh", "Fresh", "Citrus, sea air, green leaves"], ["sweet", "Sweet", "Vanilla, caramel, ripe fruit"],
      ["floral", "Floral", "Rose, jasmine, white petals"], ["warm", "Warm & oud", "Saffron, amber, smoked woods"]] },
    { key: "when", title: "When will you wear it?", options: [
      ["day", "By day", "Office, sun, everyday ease"], ["night", "By night", "Dinners, evenings, a trail behind you"], ["always", "Always", "One scent, every moment"]] },
  ];
  const answers = {};
  const stage = $(".finder__stage", root), bar = $(".finder__bar i", root), step = $(".finder__step", root);

  const ask = (i) => {
    const q = Q[i];
    step.textContent = `0${i + 1} / 0${Q.length}`;
    bar.style.width = `${(i / Q.length) * 100}%`;
    const opts = q.options.map(([val, label, line], n) => {
      const b = el("button", { type: "button", className: "finder__opt" },
        el("span", { className: "finder__num", textContent: `0${n + 1}` }),
        el("span", { className: "finder__label", textContent: label }),
        el("span", { className: "finder__line", textContent: line }),
        el("span", { className: "finder__arrow", textContent: "→" }));
      b.style.setProperty("--n", n);
      b.addEventListener("click", () => {
        answers[q.key] = val;
        b.classList.add("is-picked");
        setTimeout(() => (i + 1 < Q.length ? ask(i + 1) : reveal()), 380);
      });
      return b;
    });
    const back = i ? el("button", { type: "button", className: "finder__back", textContent: "← Back", onclick: () => ask(i - 1) }) : null;
    swap(el("div", { className: "finder__q" }, el("h3", { className: "finder__title", textContent: q.title }),
      el("div", { className: `finder__opts finder__opts--${q.options.length}` }, ...opts), back));
  };

  const swap = (node) => {
    const old = stage.firstElementChild;
    if (old) { old.classList.add("is-out"); setTimeout(() => old.remove(), 350); }
    node.classList.add("is-in");
    stage.append(node);
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove("is-in")));
  };

  const pick = () => {
    const pool = products.filter((p) => answers.who === "any" || p.gender === answers.who || p.gender === "unisex");
    const boost = answers.when === "day" ? ["fresh", "floral"] : answers.when === "night" ? ["sweet", "warm"] : [];
    const scored = pool.map((p) => {
      const t = notesOf(p);
      const s = hits(t, answers.family) * 3 + boost.reduce((n, f) => n + hits(t, f), 0) + (brandOf[p.brand]?.count || 0) / 30 + (answers.who !== "any" && p.gender === answers.who ? 1 : 0);
      return { p, s };
    }).sort((a, b) => b.s - a.s);
    const out = [], seen = new Set();
    for (const { p } of scored) { if (!seen.has(p.brand)) { out.push(p); seen.add(p.brand); } if (out.length === 3) break; }
    return out;
  };

  const reveal = () => {
    bar.style.width = "100%";
    step.textContent = "Your match";
    const [hero, ...more] = pick();
    const chips = [...hero.notes].slice(0, 4).map((n) => el("li", { textContent: n }));
    const addBtn = (p, img) => el("button", { type: "button", className: "btn finder__add", textContent: "Add to bag", onclick: (e) => cart.add(p.id, img || e.currentTarget) });
    const heroImg = el("img", { src: thumb(hero), alt: hero.name, decoding: "async" });
    const side = more.map((p) => {
      const img = el("img", { src: thumb(p), alt: p.name, loading: "lazy" });
      return el("li", { className: "finder__alt" },
        el("a", { href: `product.html?id=${p.id}`, className: "finder__alt-img" }, img),
        el("div", {}, el("small", { textContent: brandOf[p.brand].title }), el("a", { href: `product.html?id=${p.id}`, textContent: p.name }), el("span", { textContent: money(p.price) })),
        el("button", { type: "button", className: "finder__plus", ariaLabel: `Add ${p.name} to bag`, textContent: "+", onclick: () => cart.add(p.id, img) }));
    });
    swap(el("div", { className: "finder__result" },
      el("div", { className: "finder__hero" }, el("span", { className: "finder__halo" }), el("a", { href: `product.html?id=${hero.id}` }, heroImg)),
      el("div", { className: "finder__copy" },
        el("p", { className: "eyebrow", textContent: "Your signature scent" }),
        el("small", { className: "finder__brand", textContent: brandOf[hero.brand].title }),
        el("h3", { className: "finder__name", textContent: hero.name }),
        el("ul", { className: "finder__notes" }, ...chips),
        el("p", { className: "finder__price", textContent: money(hero.price) }),
        el("div", { className: "finder__ctas" }, addBtn(hero, heroImg),
          el("a", { className: "finder__more", href: `product.html?id=${hero.id}`, textContent: "Discover it" })),
        side.length ? el("p", { className: "finder__also", textContent: "Also made for you" }) : null,
        el("ul", { className: "finder__alts" }, ...side),
        el("button", { type: "button", className: "finder__again", textContent: "↺ Start again", onclick: () => ask(0) }))));
  };

  ask(0);
})();

// ---------- gift box ----------
(function giftBox() {
  const root = $("#giftbox");
  if (!root) return;
  const slots = $$(".gift__slot", root), list = $(".gift__list", root), box = $(".gift__box", root);
  const sum = $(".gift__sum", root), go = $(".gift__go", root), hint = $(".gift__hint", root);
  let chosen = [], filter = "all";
  const byPop = [...products].sort((a, b) => (brandOf[b.brand]?.count || 0) - (brandOf[a.brand]?.count || 0) || b.price - a.price);

  const paint = () => {
    slots.forEach((s, i) => {
      const p = chosen[i];
      s.replaceChildren();
      s.classList.toggle("is-full", !!p);
      s.classList.toggle("is-gift", i === 2);
      if (p) {
        s.append(el("img", { src: thumb(p), alt: p.name }), el("button", { type: "button", className: "gift__x", ariaLabel: `Remove ${p.name}`, textContent: "×", onclick: () => toggle(p) }));
      } else s.append(el("span", { textContent: i === 2 ? "Gift" : `0${i + 1}` }));
    });
    for (const li of $$("li", list)) li.classList.toggle("is-on", chosen.some((p) => String(p.id) === li.dataset.id));
    box.classList.toggle("is-closed", chosen.length === 3);
    const sorted = [...chosen].sort((a, b) => b.price - a.price);
    const gross = sorted.reduce((s, p) => s + p.price, 0), free = chosen.length === 3 ? sorted[2].price : 0;
    sum.replaceChildren(...[
      el("span", { textContent: `${chosen.length} / 3 chosen` }),
      chosen.length === 3 ? el("s", { textContent: money(gross) }) : null,
      el("strong", { textContent: money(gross - free) })].filter(Boolean));
    hint.textContent = chosen.length === 3 ? `Box sealed: you save ${money(free)}` : chosen.length === 2 ? "One more, and it is our gift" : "Choose three bottles, the third is on us";
    go.disabled = chosen.length < 3;
  };
  const toggle = (p) => {
    const i = chosen.findIndex((c) => c.id === p.id);
    if (i >= 0) chosen.splice(i, 1);
    else if (chosen.length < 3) chosen.push(p);
    else { box.classList.remove("is-shake"); void box.offsetWidth; box.classList.add("is-shake"); return; }
    // the most expensive first, so the gift slot always holds the free bottle
    chosen.sort((a, b) => b.price - a.price);
    paint();
  };
  const fill = () => {
    const items = byPop.filter((p) => filter === "all" || p.gender === filter);
    list.replaceChildren(...items.map((p) => {
      const li = el("li", { className: "gift__pick" }, el("button", { type: "button", onclick: () => toggle(p), ariaLabel: `Choose ${p.name}` },
        el("span", { className: "gift__pick-img" }, el("img", { src: thumb(p), alt: "", loading: "lazy", decoding: "async" }), el("i", { textContent: "✓" })),
        el("small", { textContent: brandOf[p.brand].title }), el("b", { textContent: p.name }), el("span", { textContent: money(p.price) })));
      li.dataset.id = p.id;
      return li;
    }));
    list.scrollLeft = 0;
    paint();
  };
  for (const chip of $$(".gift__chips button", root)) chip.addEventListener("click", () => {
    filter = chip.dataset.f;
    for (const c of $$(".gift__chips button", root)) c.setAttribute("aria-pressed", c === chip);
    fill();
  });
  go.addEventListener("click", () => {
    if (chosen.length < 3) return;
    const imgs = $$(".gift__slot img", root);
    chosen.forEach((p, i) => setTimeout(() => cart.add(p.id, imgs[i]), i * 250));
    setTimeout(() => { chosen = []; paint(); }, 1200);
  });
  // drag the row with a mouse
  let from = null;
  list.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") from = { x: e.clientX, s: list.scrollLeft, moved: false }; });
  addEventListener("pointermove", (e) => { if (from) { const d = e.clientX - from.x; if (Math.abs(d) > 5) from.moved = true; list.scrollLeft = from.s - d; } });
  addEventListener("pointerup", () => { if (from?.moved) list.addEventListener("click", (e) => e.stopPropagation(), { capture: true, once: true }); from = null; });
  list.addEventListener("dragstart", (e) => e.preventDefault());
  fill();
})();
