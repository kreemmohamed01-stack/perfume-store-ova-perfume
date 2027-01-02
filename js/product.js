import { $, $$, el, products, brandOf, money, photo, card, rail, cart, chrome, motionKit, breathe, offerLine, offerProgress, priceOf, sizeOf, settings, stockOf, notice, mlChips } from "./shop.js?v=100";
import { salePct, finalPrice } from "./pricing.js?v=3";

const product = products.find((p) => p.id === Number(new URLSearchParams(location.search).get("id"))) ?? products[0];
const house = brandOf[product.brand];
const who = { men: "for Men", women: "for Women", unisex: "for Women and Men" }[product.gender];
const py = product.pyramid;
const list = (a) => (a || []).join(", ");
const all = [...(py.top || []), ...(py.middle || []), ...(py.base || []), ...(py.all || [])];

document.title = `${product.name} by ${house.title} | OVA Perfume Egypt`;
// what search engines read: this bottle's own address, words and price
{
  const url = `https://ovaperfume.com/product.html?id=${product.id}`;
  const words = product.description || `${product.name} by ${house.title}: original perfume in Egypt from OVA. Cash on delivery to all governorates.`;
  document.querySelector('meta[name="description"]').content = words.slice(0, 160);
  document.head.append(Object.assign(document.createElement("link"), { rel: "canonical", href: url }));
  const z = sizeOf(product);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: product.name, brand: { "@type": "Brand", name: house.title }, description: words,
    image: new URL(photo(product), location.origin + "/").href, sku: String(product.id),
    offers: { "@type": "Offer", url, priceCurrency: "EGP", price: finalPrice(z.price, salePct(product, z, settings.sale)), availability: `https://schema.org/${z.stock === 0 ? "OutOfStock" : "InStock"}` } };
  document.head.append(Object.assign(document.createElement("script"), { type: "application/ld+json", textContent: JSON.stringify(ld) }));
}
for (const a of [$(".pdp__brand"), $(".pdp__crumb-brand")]) { a.href = `category.html?b=${house.key}`; a.textContent = house.title; }
$(".pdp__crumbs b").textContent = product.name;
$(".pdp__name").textContent = product.name;
$(".pdp__name").after(mlChips(product));
$(".pdp__kind").textContent = `Mirror Eau de Parfum ${who}`;
Object.assign($("#photo"), { srcset: product.image ? "" : `assets/thumbs/${product.id}.webp?v=15 380w, ${photo(product)} 1000w`, sizes: "(max-width: 860px) 300px, 540px", src: photo(product), alt: `${product.name} by ${house.title}`, fetchPriority: "high" });
// bottle sizes: the ones the dashboard switched on can be chosen, the rest wait
const ml = sizeOf(product).ml;
const open = new Set((product.sizes || []).map((z) => z.ml));
let chosen = ml;
let withBox = false; // packaging choice
// price, sale and stock follow the chosen size
function paintSize() {
  const base = priceOf(product, chosen), extra = withBox ? product.boxPrice || 0 : 0, pr = { ...base, now: base.now + extra, was: base.was ? base.was + extra : null }, left = stockOf(product, chosen), out = left !== null && left <= 0;
  $(".pdp__price").replaceChildren(...(pr.was ? [el("ins", { textContent: money(pr.now) }), " ", el("s", { textContent: money(pr.was) }), el("em", { className: "pdp__off", textContent: `−${pr.pct}%` })] : [money(pr.now)]));
  $(".pdp__price").classList.toggle("is-sale", !!pr.was);
  const st = $(".pdp__stock");
  st.className = `pdp__stock${out ? " is-out" : left !== null && left <= 3 ? " is-low" : ""}`;
  st.replaceChildren(el("i"), out ? "Out of stock" : left !== null && left <= 3 ? `Only ${left} left` : "In stock");
  for (const b of [$("#add"), $("#buy")]) { b.disabled = out; b.classList.toggle("is-out", out); }
  $("#add span").textContent = out ? "Out of stock" : "Add to cart";
  $("#buy").hidden = out;
  qty.max = left ?? 20;
  if (left !== null && Number(qty.value) > left) qty.value = Math.max(1, left);
}
const sizeBox = $(".sizes");
for (const s of product.pieces ? [...open].sort((a, b) => b - a) : [30, 40, 50, 100, 150, 200]) {
  const on = open.has(s);
  const b = el("button", { type: "button", className: "size" + (s === chosen ? " is-on" : ""), disabled: !on, role: "radio" }, el("b", {}, String(s)), el("small", {}, product.pieces ? "pcs" : "ml"));
  b.setAttribute("aria-checked", String(s === chosen));
  if (!on) b.title = "Coming soon";
  b.addEventListener("click", () => {
    chosen = s;
    for (const x of sizeBox.children) { const me = x === b; x.classList.toggle("is-on", me); x.setAttribute("aria-checked", String(me)); }
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    $(".pdp__kind").textContent = product.pieces ? `Mirror gift set · ${s} pieces` : `Mirror Eau de Parfum ${who} · ${s} ml`;
    paintSize();
  });
  sizeBox.append(b);
}
$(".pdp__kind").textContent += ` · ${ml} ml`;
// packaging: without box by default; with box only where the dashboard switched it on (gift sets always come boxed)

if (product.box && !product.pieces) {
  const pack = el("div", { className: "pack", role: "radiogroup", ariaLabel: "Packaging" });
  const opt = (v, t, sub) => { const b = el("button", { type: "button", className: "pack__opt" + (v === withBox ? " is-on" : ""), role: "radio" }, el("b", { textContent: t }), el("small", { textContent: sub })); b.setAttribute("aria-checked", String(v === withBox)); b.addEventListener("click", () => { withBox = v; for (const x of pack.children) { const me = x === b; x.classList.toggle("is-on", me); x.setAttribute("aria-checked", String(me)); } paintSize(); }); return b; };
  pack.append(opt(false, "Without box", "Bottle only"), opt(true, "With box", product.boxPrice ? `+ ${money(product.boxPrice)}` : "Same price"));
  sizeBox.after(el("p", { className: "pdp__label", textContent: "Packaging" }), pack);
}
// a gift set: no size to choose, just what is inside
if (product.pieces) { $(".pdp .ribbon") && ($(".pdp .ribbon").textContent = "Gift set"); if (open.size < 2) { sizeBox.hidden = true; $(".pdp__label").hidden = true; } else $(".pdp__label").textContent = "Choose your set"; $(".pdp__offer") && ($(".pdp__offer").hidden = true); $(".pdp__kind").textContent = `Mirror gift set · ${chosen} pieces`; }
$(".pdp__badge").hidden = !product.isNew;
const qty = $(".pdp__qty input");
paintSize();

// extra photos and films from the dashboard, under the main photo
if (product.media?.length) {
  const yt = (u) => /(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/.exec(u)?.[1];
  const strip = el("div", { className: "pdp__gallery" }, ...product.media.map((m) => {
    if (m.type === "video") {
      const id = yt(m.url);
      return id ? el("iframe", { src: `https://www.youtube-nocookie.com/embed/${id}`, loading: "lazy", allow: "encrypted-media; picture-in-picture", allowFullscreen: true, title: product.name })
        : el("video", { src: m.url, controls: true, playsInline: true, preload: "none", muted: true });
    }
    const img = el("img", { src: m.url, alt: product.name, loading: "lazy", decoding: "async" });
    img.addEventListener("click", () => { const main = $("#photo"); [main.src, img.src] = [img.src, main.src]; main.removeAttribute("srcset"); });
    return img;
  }));
  $(".pdp__media").after(strip);
}

// words built only from what the catalog records about this bottle
$(".pdp__lead").textContent = all.length
  ? `A ${house.origin === "east" ? "Middle Eastern" : "designer"} fragrance with ${list(all.slice(0, 3)).toLowerCase()}.`
  : `A ${house.origin === "east" ? "Middle Eastern" : "designer"} fragrance by ${house.title}.`;
$(".pdp__story").textContent = py.all
  ? `${product.name} by ${house.title} is built around ${list(py.all)}.`
  : all.length
    ? `${product.name} by ${house.title} opens with ${list(py.top)}. Its heart brings ${list(py.middle)}, and it settles on ${list(py.base)}.`
    : `${product.name} is part of the ${house.title} collection at OVA.`;

if (product.description) $(".pdp__lead").textContent = product.description;

const layers = py.all ? [["Notes", py.all]] : [["Top notes", py.top], ["Heart notes", py.middle], ["Base notes", py.base]].filter(([, n]) => n?.length);
// the same notes as plain text, for screen readers and if 3D is unavailable
$(".notes3d__list").append(...layers.map(([t, n]) => el("li", {}, el("b", { textContent: t }), ` ${list(n)}`)));
if (!layers.length) $(".notes3d").remove();
else {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    import("./notes3d.js?v=100").then(({ mountNotes }) => { mountNotes($(".notes3d"), layers); $(".notes3d").classList.add("is-3d"); }).catch(() => { /* no WebGL: the text list stays */ });
  }, { rootMargin: "600px 0px" });
  // only once the visitor starts moving through the page: a page that is just opened stays light
  const arm = () => { removeEventListener("scroll", arm); removeEventListener("pointerdown", arm); io.observe($(".notes3d")); };
  addEventListener("scroll", arm, { passive: true, once: true });
  addEventListener("pointerdown", arm, { once: true });
}

const icon = (d) => { const s = el("span", { className: "ico" }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`; return s; };
const facts = [
  ["M4 4h16v16H4z M8 9h8M8 13h8M8 17h5", "House", house.title],
  ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6", "For", { men: "Men", women: "Women", unisex: "Women and men" }[product.gender]],
  ["M9 3h6M10 3v5l-4 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-9V3", "Type", "Eau de Parfum, mirror quality"],
  ["M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "Longevity", product.longevity],
  ["M3 12h4l3-7 4 14 3-7h4", "Sillage", product.sillage],
  ["M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z", "Family", house.origin === "east" ? "Middle Eastern" : "Niche & Designer"],
].filter(([, , v]) => v);
$(".pdp__facts").append(...facts.map(([d, k, v]) => el("div", {}, icon(d), el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v })))));

// questions: two about this bottle, from its own record, then the shop's answers (from our policies)
{
  const list = (a) => (a || []).join(", ");
  const smell = py.all ? list(py.all) : [py.top && `it opens with ${list(py.top)}`, py.middle && `the heart is ${list(py.middle)}`, py.base && `it settles on ${list(py.base)}`].filter(Boolean).join("; ");
  const faq = [
    smell && [`What does ${product.name} smell like?`, `${smell[0].toUpperCase()}${smell.slice(1)}.`],
    product.longevity && [`How long does it last?`, `Longevity: ${product.longevity}${product.sillage ? `. Sillage: ${product.sillage}` : ""}. It lasts longer on moisturised skin and on clothes.`],
    ["Is this the original brand bottle?", "No. Our perfumes are high quality mirror versions, made to match the scent of the original fragrance closely. They are not made or sold by the original brands."],
    ["How does Buy 2, get 1 free work?", "Add any three perfumes to your cart and the lowest priced one is free. It repeats for every three bottles, and the discount appears in your cart and at check out."],
    ["Which payment methods can I use?", "Cash on Delivery, InstaPay, or a mobile wallet: Vodafone Cash, Orange Cash, e& cash or WE Pay. For InstaPay and wallets you add the number you sent from, the amount and a screenshot of the transfer."],
    ["How long does delivery take?", "Standard delivery usually takes 3 to 4 days. Timing can change with your location, weekends, public holidays or courier conditions."],
    ["Can I return a perfume?", "Returns are considered when the product arrives damaged, incorrect, defective or different from your order. Because perfumes are personal-use products, opened bottles are not returned for preference reasons."],
    ["How is my order confirmed?", "After you place it, send the order to us on WhatsApp from the confirmation screen and we confirm it with you."],
  ].filter(Boolean);
  $(".faq__list").append(...faq.map(([q, a], i) => {
    const d = el("details", { className: "faq__item" },
      el("summary", {}, el("span", { className: "faq__n", textContent: String(i + 1).padStart(2, "0") }), el("span", { className: "faq__q", textContent: q }), el("i", { ariaHidden: "true" })),
      el("div", { className: "faq__a" }, el("p", { textContent: a })));
    // one answer open at a time
    d.addEventListener("toggle", () => { if (d.open) for (const o of $$(".faq__item")) if (o !== d) o.open = false; });
    return d;
  }));
}

// quantity, cart, buy now, wishlist
for (const b of $$(".pdp__qty .qty__btn")) b.addEventListener("click", () => {
  const max = stockOf(product, chosen) ?? 20, want = Number(qty.value) + Number(b.dataset.step);
  if (want > max) notice(max <= 0 ? "This size is out of stock" : `Only ${max} left of this size`);
  qty.value = Math.min(max, 20, Math.max(1, want));
});
qty.addEventListener("change", () => { const max = stockOf(product, chosen) ?? 20; if (Number(qty.value) > max) { notice(`Only ${max} left of this size`); qty.value = Math.max(1, max); } });
const addAll = (from) => { const n = Math.max(1, Math.min(20, Number(qty.value) || 1)); for (let i = 0; i < n; i++) if (cart.add(product.id, i === 0 ? from : null, chosen, withBox) === false) return false; return true; };
$("#add").addEventListener("click", () => addAll($("#photo")));
$("#buy").addEventListener("click", () => { if (addAll(null) !== false) setTimeout(() => { location.href = "checkout.html"; }, 300); });
const fav = $(".pdp__fav");
let saved = [];
try { saved = JSON.parse(localStorage.getItem("ova-wish")) || []; } catch { /* storage blocked */ }
const paintFav = () => fav.setAttribute("aria-pressed", saved.includes(product.id));
fav.addEventListener("click", () => {
  saved = saved.includes(product.id) ? saved.filter((id) => id !== product.id) : [...saved, product.id];
  try { localStorage.setItem("ova-wish", JSON.stringify(saved)); } catch { /* storage blocked */ }
  paintFav();
});
paintFav();

// related: same house first, then the same audience
const related = [...products.filter((p) => p.brand === product.brand), ...products.filter((p) => p.brand !== product.brand && p.gender === product.gender)]
  .filter((p) => p.id !== product.id).slice(0, 12);
$("#related").append(...related.map(card));
rail($("#related"));
for (const b of $$(".pdp__arrows button")) b.addEventListener("click", () => $("#related").scrollBy({ left: Number(b.dataset.dir) * $("#related").clientWidth * .8, behavior: "smooth" }));

// how close the cart is to the gift
const paintOffer = () => {
  const n = cart.totals().count;
  $(".pdp__offer-line").replaceChildren(...offerLine(n, cart.totals().free));
  $(".pdp__offer .cart__progress i").style.width = `${offerProgress(n) * 100}%`;
};
paintOffer();
for (const b of [$("#add"), $("#buy")]) b.addEventListener("click", () => setTimeout(paintOffer, 50));


chrome({ isStuck: () => true });
await breathe();
const kit = motionKit();
if (kit) {
  const { gsap, cards } = kit;
  const chars = $$(".pdp__brand, .pdp__name").flatMap((node) => kit.letters(node));
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from("#photo", { yPercent: 30, scale: .7, opacity: 0, rotate: -8, duration: 1.6 })
    .from(".pdp__shadow", { scale: .2, opacity: 0, duration: 1.4 }, "<.2")
    .from(chars, { yPercent: 120, opacity: 0, duration: .7, stagger: .012 }, "<")
    .from([".pdp__crumbs", ".pdp__kind", ".pdp__lead", ".pdp__stock", ".pdp__offer", ".pdp__label"], { y: 18, opacity: 0, stagger: .05, duration: .8, clearProps: "transform,opacity" }, "<.2")
    .from([".pdp__qty", "#add", "#buy", ".pay__row", ".pdp__price"], { y: 26, opacity: 0, stagger: .08, duration: .9, clearProps: "transform,opacity" }, "-=.6");
  // the bottle leans toward the pointer
  addEventListener("pointermove", (e) => {
    gsap.to("#photo", { rotateY: (e.clientX / innerWidth - .5) * 18, rotateX: (.5 - e.clientY / innerHeight) * 10, duration: 1, ease: "power3.out" });
  });
  gsap.from(".pdp__trust div", { y: 30, opacity: 0, stagger: .08, duration: 1, scrollTrigger: { trigger: ".pdp__trust", start: "top 90%" } });
  gsap.from(".pdp__card", { y: 50, opacity: 0, stagger: .12, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".pdp__details", start: "top 85%" } });
  if ($(".notes3d")) gsap.from(kit.letters($(".notes3d h2")), { yPercent: 110, opacity: 0, stagger: .03, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".notes3d", start: "top 80%" } });
  gsap.from(".pdp__band > *", { y: 30, opacity: 0, stagger: .12, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".pdp__band", start: "top 90%" } });
}
