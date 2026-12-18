import { $, $$, el, fine, brands, products, brandOf, logo, card, rail, chrome, motionKit, ordered, live, categories, inCategory } from "./shop.js?v=95";

// hand the browser back control between sections, so start-up never freezes the page in one long task
const breathe = () => new Promise((r) => setTimeout(r, 0));
// ---------- content ----------
const arrivals = ordered(products.filter((p) => p.isNew), "home:arrivals");
$("#count").textContent = arrivals.length;
$("#grid").append(...arrivals.map(card));
rail($("#grid"));

// the houses under the categories, set as names: most stocked first, drifting to the right on a loop
// (the list is doubled so the loop has no seam)
const houseName = (b, hidden) => el("li", hidden ? { ariaHidden: "true" } : {},
  el("a", { href: `category.html?b=${b.key}`, className: "bname", tabIndex: hidden ? -1 : 0, textContent: b.title }));
const HOUSES = live ? [...brands] : [...brands].sort((x, y) => y.count - x.count);
const badgeRow = $(".logos__grid");
badgeRow.append(...HOUSES.map((b) => houseName(b)), ...HOUSES.map((b) => houseName(b, true)));
// The row scrolls by hand (swipe, wheel, mouse drag) and drifts to the right by itself when left alone.
// It holds two copies of the list, so when it reaches one end it jumps by one copy without a visible seam.
(() => {
  let held = false, rest = 0, from = null, x = 0;
  const half = () => badgeRow.scrollWidth / 2;
  const wrap = () => { const h = half(); if (badgeRow.scrollLeft <= 1) badgeRow.scrollLeft += h; else if (badgeRow.scrollLeft >= h * 1.5) badgeRow.scrollLeft -= h; };
  requestAnimationFrame(() => { badgeRow.scrollLeft = half(); x = badgeRow.scrollLeft; });
  const pause = () => { held = true; rest = performance.now(); };
  badgeRow.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") held = true; });
  badgeRow.addEventListener("pointerleave", () => { held = false; rest = performance.now(); });
  badgeRow.addEventListener("touchstart", pause, { passive: true });
  badgeRow.addEventListener("touchend", () => { held = false; rest = performance.now(); }, { passive: true });
  badgeRow.addEventListener("wheel", () => { rest = performance.now(); }, { passive: true });
  badgeRow.addEventListener("scroll", () => { wrap(); if (Math.abs(badgeRow.scrollLeft - x) > 2) x = badgeRow.scrollLeft; }, { passive: true }); // our own sub-pixel steps are kept in x
  badgeRow.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") from = { x: e.clientX, s: badgeRow.scrollLeft, moved: false }; });
  addEventListener("pointermove", (e) => { if (!from) return; const d = e.clientX - from.x; if (Math.abs(d) > 4) from.moved = true; badgeRow.scrollLeft = from.s - d; });
  addEventListener("pointerup", () => { if (from?.moved) badgeRow.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true }); from = null; });
  badgeRow.addEventListener("dragstart", (e) => e.preventDefault());
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(badgeRow);
  let last = performance.now();
  (function drift(now) {
    requestAnimationFrame(drift);
    const dt = Math.min(50, now - last); last = now;
    if (!seen || held || from || now - rest < 1500) return;
    x -= dt * .04; // to the right: the badges move left to right
    badgeRow.scrollLeft = x;
    if (badgeRow.scrollLeft <= 1) { badgeRow.scrollLeft += half(); x = badgeRow.scrollLeft; }
  })(last);
})();

// the houses, each with its own row
const FEATURED = ["assaf", "lattafa", "valentino", "kayali", "armani"];
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  $("#houses").append(...FEATURED.map((k) => brandOf[k]).filter(Boolean).map((b) => {
    const list = el("ul", { className: "rail" }, ...ordered(products.filter((p) => p.brand === b.key), `brand:${b.key}`).map(card));
    const house = el("article", { className: "house", id: `brand-${b.key}` },
      el("header", { className: "house__head" },
        el("a", { className: "house__logo", href: `category.html?b=${b.key}`, ariaLabel: b.title }, logo(b)),
        el("p", { className: "house__count", textContent: `${b.count} ${b.count === 1 ? "fragrance" : "fragrances"}` }),
        el("a", { className: "btn btn--line", href: `category.html?b=${b.key}` }, el("span", { "data-roll": "", textContent: "View all" }))),
      list);
    return house;
  }));
  for (const list of $$("#houses .rail")) rail(list);
}, { rootMargin: "1200px 0px" }).observe($("#houses"));

chrome({ isStuck: () => $(".marquee").getBoundingClientRect().top < 90 });

// snow over the winter scene
for (const sky of $$(".snow")) {
  sky.append(...Array.from({ length: 36 }, () => {
    const flake = el("i"), size = 1 + Math.random() * 3;
    flake.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${.25 + Math.random() * .6};animation-duration:${7 + Math.random() * 10}s;animation-delay:${-Math.random() * 17}s`;
    return flake;
  }));
}

await breathe();
// ---------- hero carousel: swipe it, or it moves on every five seconds ----------
(function carousel() {
  const hero = $(".hero"), track = $(".hero__track"), slides = $$(".slide", track);
  let order = 0;
  for (const line of $$("[data-letters]", hero)) {
    line.setAttribute("aria-label", line.textContent);
    line.replaceChildren(...line.textContent.split(" ").flatMap((word, i) => [
      i ? " " : "",
      el("span", { className: "ch", ariaHidden: "true" }, ...[...word].map((c) => {
        const ch = el("span", { className: "ch", textContent: c });
        ch.style.setProperty("--i", order++);
        return ch;
      })),
    ]));
  }
  const numbers = slides.map((slide, i) => {
    const button = el("button", { type: "button", textContent: `0${i + 1}`, ariaLabel: `Show ${slide.dataset.title}` });
    button.addEventListener("click", () => go(i));
    $(".hero__nums").append(el("li", {}, button));
    return button;
  });
  let current = -1, timer, held = false;
  const go = (i) => track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
  const wait = () => {
    clearTimeout(timer);
    if (!held && !document.hidden) timer = setTimeout(() => go((current + 1) % slides.length), 5000);
  };
  const show = (i) => {
    if (i === current) return;
    current = i;
    slides.forEach((slide, n) => { slide.classList.toggle("is-on", n === i); slide.inert = n !== i; });
    numbers.forEach((button, n) => button.setAttribute("aria-current", n === i));
    wait();
  };
  const hold = (on) => {
    if (held === on) return;
    held = on;
    hero.classList.toggle("is-held", on);
    if (!on && current >= 0) {
      const button = numbers[current];
      button.setAttribute("aria-current", "false");
      void button.offsetWidth; // restart the line that counts the seconds
      button.setAttribute("aria-current", "true");
    }
    wait();
  };
  track.addEventListener("scroll", () => show(Math.round(track.scrollLeft / track.clientWidth)), { passive: true });
  track.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); go((current + step + slides.length) % slides.length); }
  });
  let from = null;
  track.addEventListener("pointerdown", (e) => {
    hold(true);
    if (e.pointerType !== "mouse") return;
    from = { x: e.clientX, left: track.scrollLeft, at: current };
    track.classList.add("is-dragging");
  });
  addEventListener("pointermove", (e) => { if (from) track.scrollLeft = from.left - (e.clientX - from.x); });
  const release = (e) => {
    if (from) {
      const moved = e.clientX - from.x;
      track.classList.remove("is-dragging");
      go(Math.max(0, Math.min(slides.length - 1, from.at + (Math.abs(moved) > 50 ? -Math.sign(moved) : 0))));
      from = null;
    }
    hold(false);
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("touchend", () => hold(false), { passive: true });
  addEventListener("resize", () => track.scrollTo({ left: current * track.clientWidth }));
  document.addEventListener("visibilitychange", () => hold(document.hidden));
  show(0);
})();

const words = ["New arrivals", "Buy 2 get 1 free", "Mirror quality", "Value", "Aroma"];
const run = () => words.map((w) => el("span", { textContent: w }));
$(".marquee__row").append(...run(), ...run(), ...run(), ...run());

// category row: a bar shows how far you are, and the pictures drift as the row moves
const catRow = $(".cats__grid"), catBar = el("div", { className: "cats-bar", ariaHidden: "true" }, el("i"));
catRow.after(catBar);
const paintCats = () => {
  const share = catRow.clientWidth / catRow.scrollWidth;
  $("i", catBar).style.width = `${share * 100}%`;
  $("i", catBar).style.transform = `translateX(${(catRow.scrollLeft / catRow.clientWidth) * 100}%)`;
  for (const tile of $$(".cat", catRow)) {
    const r = tile.getBoundingClientRect(), row = catRow.getBoundingClientRect();
    const off = (r.left + r.width / 2 - (row.left + row.width / 2)) / row.width; // -1 .. 1
    tile.style.setProperty("--drift", `${off * -8}%`);
    tile.classList.toggle("is-near", Math.abs(off) < .3);
  }
};
catRow.addEventListener("scroll", paintCats, { passive: true });
addEventListener("resize", paintCats);
requestAnimationFrame(paintCats);
let catFrom = null;
catRow.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") catFrom = e.clientX + catRow.scrollLeft; });
addEventListener("pointermove", (e) => { if (catFrom !== null) { catRow.style.scrollSnapType = "none"; catRow.scrollLeft = catFrom - e.clientX; } });
addEventListener("pointerup", () => { catFrom = null; catRow.style.scrollSnapType = ""; });
catRow.addEventListener("dragstart", (e) => e.preventDefault());

// collections made in the dashboard join the four tiles, and a new picture replaces the old one
for (const c of categories) {
  const tile = $(`.cats__grid .cat[href="category.html?c=${c.key}"]`);
  if (tile && c.image) $("img", tile).src = c.image;
  if (!tile && c.custom) $(".cats__grid").append(el("li", {}, el("a", { className: "cat cat--own", href: `category.html?c=${c.key}` },
    el("img", { src: c.image || "assets/lineup-sm.webp", alt: c.title, loading: "lazy" }), el("span", { className: "cat__title", textContent: c.title }), el("span", { className: "cat__go", textContent: `Shop ${c.title}` }))));
}
// category tiles get a number, a count of bottles and an arrow laid over the picture
$$(".cats__grid .cat").forEach((tile, i) => {
  const key = new URL(tile.href).searchParams.get("c");
  const n = products.filter((p) => inCategory(p, key)).length;
  // the pictures carry their own title, at the bottom (men, women) or the top (the other two): the marks take the other edge
  if (key === "designer" || key === "east") tile.classList.add("cat--low");
  tile.append(
    el("span", { className: "cat__tag" }, el("span", { className: "cat__num", textContent: `0${i + 1}` }), el("span", { className: "cat__count", textContent: `${n} scents` })),
    el("span", { className: "cat__arrow", ariaHidden: "true", textContent: "→" }),
    el("span", { className: "cat__shine", ariaHidden: "true" }));
});

// category tiles: the picture leans toward the pointer
for (const tile of $$(".cat")) {
  tile.addEventListener("pointermove", (e) => {
    if (!fine) return;
    const r = tile.getBoundingClientRect();
    tile.style.setProperty("--px", `${((e.clientX - r.left) / r.width - .5) * 2}`);
    tile.style.setProperty("--py", `${((e.clientY - r.top) / r.height - .5) * 2}`);
  });
  tile.addEventListener("pointerleave", () => { tile.style.removeProperty("--px"); tile.style.removeProperty("--py"); });
}


await breathe();
// ---------- reviews: the customers' own WhatsApp messages, on a turning 3D ring ----------
(function reviews() {
  const REVIEWS = [
    { img: "assets/reviews/1.webp", quote: "الحاجة حلوة جدا وعجبتني طبعا 👌 ولو الحاجة معجبتنيش لازم هتعجبني علشان منك 🥰 تسلم لزوقك وتعبك" },
    { img: "assets/reviews/2.webp", quote: "الراجل وصل واستلمت. أنا كان عندي الأصلي منها، مفيش اختلاف بسم الله ماشاء الله ❤️ هي هي مفيش فرق، وشكرا على التعامل الراقي" },
    { img: "assets/reviews/3.webp", quote: "شوفي كده وقوليلي رأيك 💕" },
    { img: "assets/reviews/4.webp", quote: "التغليف والبرفانات خطيرة 😍 إن شاء الله هاكمل معاكو باقي أنواع عساف. انتم ناس محترمين جدا، شكرا جدا على الذوق والمصداقية والسرعة 🥰" },
  ];
  // a full ring needs enough faces: the messages repeat round it
  const faces = [...REVIEWS, ...REVIEWS];
  const spin = $(".ring__spin"), ring = $(".ring"), quote = $(".reviews__quote p");
  const step = 360 / faces.length;
  const cards = faces.map((r, i) => {
    const c = el("figure", { className: "ring__card" }, el("img", { src: r.img, alt: "A customer's WhatsApp message to OVA", loading: "lazy", draggable: false }));
    c.style.setProperty("--a", `${i * step}deg`);
    spin.append(c);
    return c;
  });
  const dots = REVIEWS.map((_, i) => {
    const b = el("button", { type: "button", ariaLabel: `Review ${i + 1}` });
    b.addEventListener("click", () => turnTo(i));
    $(".reviews__dots").append(el("li", {}, b));
    return b;
  });
  let angle = 0, target = 0, velocity = 0, dragging = null, front = -1, idle = 0;
  const radius = () => Math.max(300, ring.clientWidth * (innerWidth < 700 ? .62 : .38));
  const turnTo = (i) => { const k = Math.round((-target) / step); const base = k - (((k % REVIEWS.length) + REVIEWS.length) % REVIEWS.length); target = -(base + i) * step; idle = 0; };
  for (const b of $$(".reviews__nav button")) b.addEventListener("click", () => { target -= Number(b.dataset.dir) * step; idle = 0; });
  ring.addEventListener("pointerdown", (e) => { dragging = { x: e.clientX, start: target }; ring.setPointerCapture(e.pointerId); idle = 0; });
  ring.addEventListener("pointermove", (e) => { if (dragging) target = dragging.start + (e.clientX - dragging.x) * .35; });
  const drop = () => { if (!dragging) return; dragging = null; target = Math.round(target / step) * step; };
  ring.addEventListener("pointerup", drop);
  ring.addEventListener("pointercancel", drop);

  let typing;
  function show(i) {
    if (i === front) return;
    front = i;
    const r = REVIEWS[i % REVIEWS.length];
    dots.forEach((d, n) => d.setAttribute("aria-current", n === i % REVIEWS.length));
    // the quote is typed in, word by word
    clearInterval(typing);
    const words = r.quote.split(" ");
    quote.textContent = "";
    let w = 0;
    typing = setInterval(() => { quote.textContent = words.slice(0, ++w).join(" "); if (w >= words.length) clearInterval(typing); }, 70);
  }

  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(ring);
  let last = performance.now(), lastScroll = scrollY;
  (function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(50, now - last); last = now;
    if (!seen) return;
    // it turns by itself; the page scroll no longer pushes it, so scrolling past stays calm
    if (!dragging && (idle += dt) > 3200) { target -= step; idle = 0; }
    target -= velocity;
    angle += (target - angle) * .08;
    spin.style.transform = `translateZ(${-radius()}px) rotateY(${angle}deg)`;
    const r = radius();
    let best = 0, bestCos = -2;
    cards.forEach((c, i) => {
      const a = ((i * step + angle) % 360 + 360) % 360, cos = Math.cos((a * Math.PI) / 180);
      c.style.transform = `rotateY(${i * step}deg) translateZ(${r}px) scale(${.82 + Math.max(0, cos) * .28})`;
      c.style.opacity = .25 + Math.max(0, cos) * .75;
      c.classList.toggle("is-front", cos > .96);
      if (cos > bestCos) { bestCos = cos; best = i; }
    });
    show(best % REVIEWS.length);
  })(last);
})();

await breathe();
// ---------- motion: decoration only, the page is complete without it ----------
const kit = motionKit();
if (kit) {
  const { gsap, ScrollTrigger, letters, cards } = kit;
  const intro = gsap.timeline({ paused: true })
    .to(".loader__video", { scale: 1.08, opacity: 0, duration: .6, ease: "power2.in" })
    .to(".loader", { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut" }, "-=.25")
    .set(".loader", { display: "none" })
    .addLabel("page")
    .from(".hero__track", { scale: .9, opacity: 0, duration: 1.4, ease: "expo.out", clearProps: "transform,opacity" }, "-=1")
    .from(".announce", { yPercent: -100, duration: .9, ease: "expo.out" }, "-=1.6")
    .from(".header", { opacity: 0, duration: .9, ease: "expo.out", clearProps: "opacity" }, "-=1.3")
    .from(".header__nav a, .header__logo, .header__cta > *", { y: 20, opacity: 0, stagger: .06, duration: .8, ease: "expo.out", clearProps: "all" }, "-=.8")
    .from(".hero__bar > *", { y: 40, opacity: 0, stagger: .12, duration: 1, ease: "expo.out", clearProps: "transform,opacity" }, "-=1");
  const film = $(".loader__video");
  let started = false;
  const go = () => { if (!started) { started = true; intro.play(); } };
  film.addEventListener("ended", go);
  film.addEventListener("error", go, true);
  // the film plays once per visit; coming back home goes straight to the page
  if (document.documentElement.classList.contains("seen")) { started = true; intro.play("page"); }
  else {
    // Streaming made it stutter on phones (play, stall, play). The film is small, so it is
    // downloaded whole first and only then played, which runs it smoothly start to finish.
    const src = matchMedia("(orientation: portrait)").matches ? "assets/intro/intro-mobile.mp4" : "assets/intro/intro-desktop.mp4";
    const giveUp = setTimeout(go, 6000); // a very slow connection skips the film rather than waiting on it
    fetch(src).then((r) => r.blob()).then((blob) => {
      if (started) return;
      film.replaceChildren();
      film.src = URL.createObjectURL(blob);
      film.addEventListener("canplaythrough", () => {
        clearTimeout(giveUp);
        film.play().then(() => setTimeout(go, (film.duration || 2.4) * 1000 + 800)).catch(go);
      }, { once: true });
      film.load();
    }).catch(go);
  }
  $(".loader").addEventListener("click", () => { go(); intro.progress(1); });

  // marquees drift, and hurry with the scroll
  // the marquee runs as a CSS animation on the compositor: no script work per frame

  await breathe();
  for (const title of $$(".section-title")) {
    gsap.from(letters(title), { yPercent: 110, rotate: 10, opacity: 0, stagger: .035, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: title, start: "top 85%" } });
  }

  // Hero, as on thepinkroomeg.com: it stays in place while the page slides up over it.
  // The picture eases closer, the buttons drift up and fade, and a dark shade falls on it.
  const hero = $(".hero"), shade = el("div", { className: "hero__shade", ariaHidden: "true" });
  hero.append(shade);
  document.documentElement.classList.add("hero-stack");
  const pinHero = () => { hero.style.top = `${Math.min(0, innerHeight - hero.offsetHeight)}px`; };
  pinHero();
  addEventListener("resize", pinHero);
  const smooth = (p) => p * p * (3 - 2 * p);
  ScrollTrigger.create({
    trigger: ".marquee", start: "top bottom", end: () => `+=${hero.offsetHeight}`,
    onUpdate: (self) => {
      const p = self.progress, e = smooth(p);
      $(".hero__track").style.transform = p ? `scale(${1 + e * .08})` : "";
      const bar = $(".hero__bar");
      bar.style.transform = p ? `translateY(${-e * hero.offsetHeight * .18}px) scale(${1 - e * .06})` : "";
      bar.style.opacity = p ? Math.max(0, 1 - p * 1.6) : "";
      shade.style.opacity = e * .72;
    },
  });
  // the marquee leans with the speed of the scroll


  await breathe();
  // Categories, tied to the scroll as on vonder.ai / jeppesen.dev: each picture is uncovered from
  // the bottom with rounded corners that straighten, the second one a beat behind the first.
  // The pictures end whole and still, so nothing is cropped once they arrive.
  // the tiles are uncovered from the bottom as they arrive; nothing moves outside its own box
  // categories: each tile opens from the bottom with soft corners and its picture settles from close up;
  // then, tied to the scroll, the tiles drift at different speeds and their pictures move inside them
  gsap.timeline({ scrollTrigger: { trigger: ".cats__grid", start: "top 85%" }, onComplete: () => $(".cats__grid").classList.add("is-in") })
    .fromTo(".cats__grid .cat", { clipPath: "inset(100% 0% 0% 0% round 40px)", rotateX: 18, transformPerspective: 900 }, { clipPath: "inset(0% 0% 0% 0% round 0px)", rotateX: 0, duration: 1.3, stagger: .12, ease: "expo.out" })
    .fromTo(".cats__grid .cat__tag, .cats__grid .cat__arrow", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .9, stagger: .05, ease: "expo.out" }, .5);
  $$(".cats__grid li").forEach((li, i) => {
    const two = innerWidth < 701, lag = two ? (i % 2) : i % 2; // the second column runs a beat behind the first
    gsap.fromTo(li, { y: 40 + lag * 50 }, { y: -(lag * 30), ease: "none", scrollTrigger: { trigger: ".cats__grid", start: "top bottom", end: "bottom top", scrub: .6 } });
    gsap.fromTo($("img", li), { yPercent: -2.5 }, { yPercent: 2.5, ease: "none", scrollTrigger: { trigger: li, start: "top bottom", end: "bottom top", scrub: true } });
  });
  gsap.from(".cats .section-head > *", { y: 30, opacity: 0, stagger: .1, duration: 1, ease: "expo.out", scrollTrigger: { trigger: ".cats", start: "top 85%" } });
  // the houses slide in from the right, one after another

  // the line-up opens from a slit and the bottles pass by as you scroll
  gsap.fromTo(".lineup__frame", { clipPath: "inset(8% 5% 8% 5% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: ".lineup", start: "top bottom", end: "center center", scrub: true } });
  gsap.fromTo(".lineup img", { scale: 1.35, xPercent: 6 }, { scale: 1, xPercent: -6, ease: "none", scrollTrigger: { trigger: ".lineup", start: "top bottom", end: "bottom top", scrub: true } });

  await breathe();
  // Sections arrive the way they do on flyward.com: each one grows from a rounded card to full
  // width as it rises into view, tied to the scroll.
  for (const sec of $$(".arrivals, .lineup, .gift, .reviews")) {
    sec.classList.add("rise");
    gsap.fromTo(sec, { scale: .93, borderRadius: 40, y: 60 }, { scale: 1, borderRadius: 0, y: 0, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "top 35%", scrub: .6 } });
  }
  // a silk line draws itself through the reviews as you scroll
  const rv = $(".reviews");
  if (rv) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "silk-line"); svg.setAttribute("viewBox", "0 0 1000 1000"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<path d="M-20 120 C 220 40, 380 260, 520 200 S 820 40, 1020 180 M -20 860 C 200 760, 420 980, 620 880 S 880 720, 1020 820"/>';
    rv.prepend(svg);
    const path = $("path", svg), len = path.getTotalLength();
    gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: rv, start: "top 70%", end: "bottom 60%", scrub: true } });
  }

  for (const house of $$(".house")) {
    gsap.from($$(".house__head > *", house), { y: 30, opacity: 0, stagger: .1, duration: 1, ease: "expo.out", scrollTrigger: { trigger: house, start: "top 85%" } });
  }
}
