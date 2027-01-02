// The gift box builder on the home page: pick three bottles, the lid closes, the third is the gift.
import { $, $$, el, money, products, brandOf, cart, offer, offerOn, group, priceOf, soldOut, sizeOf, offerName } from "./shop.js?v=100";

// the bottles cut out of their white backdrop, so they float on the page
const cut = (p) => `assets/cut/${p.id}.webp?v=15`;

// ---------- gift box ----------
(function giftBox() {
  const root = $("#giftbox");
  if (!root) return;
  if (!offerOn) { root.hidden = true; return; }
  // one slot per bottle of the offer: buy N, get M, the last M slots are the gift
  const N = group, FREE = Number(offer.get) || 1;
  $(".gift__base", root).replaceChildren(...Array.from({ length: N }, () => el("div", { className: "gift__slot" })));
  $(".gift__base", root).style.setProperty("--n", N);
  const price = (p) => priceOf(p).now;
  const slots = $$(".gift__slot", root), list = $(".gift__list", root), box = $(".gift__box", root);
  const sum = $(".gift__sum", root), go = $(".gift__go", root), hint = $(".gift__hint", root);
  let chosen = [], filter = "all";
  // the best-loved perfumes in the world first, then every other bottle by how much of its house we carry
  const ICONS = [151, 16, 136, 145, 157, 27, 12, 7, 118, 17, 123, 63, 60, 64, 103, 102, 1, 135, 134, 22, 25, 47, 130, 120, 14, 124, 149, 68, 111, 158, 104, 29, 122, 15, 107, 51, 153, 156, 155];
  const rank = (p) => { const i = ICONS.indexOf(p.id); return i < 0 ? 999 : i; };
  const byPop = products.filter((p) => !p.pieces && !soldOut(p, sizeOf(p).ml)).sort((a, b) => rank(a) - rank(b) || (brandOf[b.brand]?.count || 0) - (brandOf[a.brand]?.count || 0) || price(b) - price(a));

  const paint = () => {
    slots.forEach((s, i) => {
      const p = chosen[i];
      s.replaceChildren();
      s.classList.toggle("is-full", !!p);
      s.classList.toggle("is-gift", i >= N - FREE);
      if (p) {
        s.append(el("img", { src: cut(p), alt: p.name }), el("button", { type: "button", className: "gift__x", ariaLabel: `Remove ${p.name}`, textContent: "×", onclick: () => toggle(p) }));
      } else s.append(el("span", { textContent: i >= N - FREE ? "Gift" : `0${i + 1}` }));
    });
    for (const li of $$("li", list)) li.classList.toggle("is-on", chosen.some((p) => String(p.id) === li.dataset.id));
    box.classList.toggle("is-closed", chosen.length === N);
    const sorted = [...chosen].sort((a, b) => price(b) - price(a));
    const gross = sorted.reduce((s, p) => s + price(p), 0), free = chosen.length === N ? sorted.slice(N - FREE).reduce((s, p) => s + price(p), 0) : 0;
    sum.replaceChildren(...[
      el("span", { textContent: `${chosen.length} / ${N} chosen` }),
      chosen.length === N ? el("s", { textContent: money(gross) }) : null,
      el("strong", { textContent: money(gross - free) })].filter(Boolean));
    hint.textContent = chosen.length === N ? `Box sealed: you save ${money(free)}` : chosen.length >= N - FREE ? `${N - chosen.length === 1 ? "One more" : `${N - chosen.length} more`}, and it is our gift` : `Choose ${N} bottles, ${FREE === 1 ? "the cheapest is" : `${FREE} are`} on us`;
    go.disabled = chosen.length < N;
  };
  const toggle = (p) => {
    const i = chosen.findIndex((c) => c.id === p.id);
    if (i >= 0) chosen.splice(i, 1);
    else if (chosen.length < N) chosen.push(p);
    else { box.classList.remove("is-shake"); void box.offsetWidth; box.classList.add("is-shake"); return; }
    // the most expensive first, so the gift slot always holds the free bottle
    chosen.sort((a, b) => price(b) - price(a));
    paint();
  };
  const fill = () => {
    const items = byPop.filter((p) => filter === "all" || p.gender === filter);
    list.replaceChildren(...items.map((p) => {
      const li = el("li", { className: "gift__pick" }, el("button", { type: "button", onclick: () => toggle(p), ariaLabel: `Choose ${p.name}` },
        el("span", { className: "gift__pick-img" }, el("img", { src: cut(p), alt: "", loading: "lazy", decoding: "async" }), el("i", { textContent: "✓" })),
        el("small", { textContent: brandOf[p.brand].title }), el("b", { textContent: p.name }), el("span", { textContent: money(price(p)) })));
      li.dataset.id = p.id;
      li.style.setProperty("--d", (Math.random() * 5).toFixed(2)); // each bottle floats on its own beat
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
    if (chosen.length < N) return;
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
  $(".gift__head .eyebrow", root).textContent = `${offerName(",")} free`;
  paint();
  // the row of bottles is built only when the box comes near the screen, not during page load
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fill(); } }, { rootMargin: "1000px 0px" });
  io.observe(root);
})();
