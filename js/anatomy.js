// "The anatomy of a scent": one bottle in the middle of a pinned stage. As the page scrolls, its
// pyramid opens tier by tier: the top notes rise above it, the heart spreads to its sides and the
// base settles below, each note a small 3D object that flies out of the bottle.
import { $, $$, el, money, products, brandOf, cart } from "./shop.js?v=100";

const root = $("#anatomy");
const HERO_ID = 27; // Khamrah
const hero = products.find((p) => p.id === HERO_ID);

if (root && hero) {
  const pyr = hero.pyramid || {};
  const tiers = [
    { key: "top", title: "Top notes", lead: "The opening", line: "The first minutes: bright, spiced and inviting.", notes: (pyr.top || []).slice(0, 4) },
    { key: "middle", title: "Heart notes", lead: "The heart", line: "After the first hour: the soul of the scent.", notes: (pyr.middle || []).slice(0, 4) },
    { key: "base", title: "Base notes", lead: "The trail", line: "Hours later: what stays on your skin.", notes: (pyr.base || []).slice(0, 4) },
  ].filter((t) => t.notes.length);

  const pin = $(".anat__pin", root), steps = $(".anat__steps", root), dots = $(".anat__dots", root);
  $(".anat__bottle img", root).alt = hero.name;
  // the captions, one per tier; they carry the note names, so the section reads well without WebGL
  const caps = tiers.map((t, k) => {
    const li = el("li", { className: "anat__cap" },
      el("span", { className: "anat__num", textContent: `0${k + 1}` }),
      el("p", { className: "anat__lead", textContent: t.lead }),
      el("h3", { textContent: t.title }),
      el("p", { className: "anat__line", textContent: t.line }),
      el("ul", { className: "anat__names" }, ...t.notes.map((n) => el("li", { textContent: n }))));
    steps.append(li);
    dots.append(el("li", { textContent: t.title.split(" ")[0] }));
    return li;
  });
  const img = $(".anat__bottle img", root);
  const end = $(".anat__end", root);
  end.append(
    el("small", { textContent: brandOf[hero.brand].title }),
    el("h3", { textContent: hero.name }),
    el("p", { className: "anat__price", textContent: money(hero.price) }),
    el("div", { className: "anat__ctas" },
      el("button", { type: "button", className: "btn anat__add", textContent: "Add to bag", onclick: () => cart.add(hero.id, img) }),
      el("a", { className: "anat__link", href: `product.html?id=${hero.id}`, textContent: "Discover" })));

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const START = .12, SPAN = .22; // each tier opens over 22% of the section's scroll
  const progress = () => {
    const r = root.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  // ---- the parts drawn in HTML: intro, captions, pyramid lines, final card ----
  const intro = $(".anat__intro", root), lines = $$(".anat__pyr path", root), bottle = $(".anat__bottle", root);
  let W = 0, H = 0, mobile = false, bh = 0, bw = 0;
  const measure = () => {
    W = pin.clientWidth; H = pin.clientHeight; mobile = W < 760;
    bh = H * (mobile ? .32 : .42); bw = bh * (600 / 750);
    bottle.style.height = `${bh}px`;
    // the pyramid outline: apex above the top notes, base under the base notes
    const svg = $(".anat__pyr", root);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const cx = W / 2, cy = H / 2, top = cy - bh / 2 - H * (mobile ? .2 : .2), bot = cy + bh / 2 + H * (mobile ? .17 : .16);
    const half = mobile ? W * .46 : Math.min(W * .32, 520);
    const at = (y) => half * ((y - top) / (bot - top));
    const y1 = cy - bh / 2 - H * .03, y2 = cy + bh / 2 + H * .03;
    lines[0].setAttribute("d", `M${cx - half} ${bot} L${cx} ${top} L${cx + half} ${bot} Z`);
    lines[1].setAttribute("d", `M${cx - at(y1)} ${y1} L${cx + at(y1)} ${y1}`);
    lines[2].setAttribute("d", `M${cx - at(y2)} ${y2} L${cx + at(y2)} ${y2}`);
    for (const l of lines) { const n = l.getTotalLength(); l.style.strokeDasharray = n; l.dataset.len = n; }
  };
  measure();
  new ResizeObserver(measure).observe(pin);

  const paintHtml = (p) => {
    intro.style.opacity = 1 - clamp(p / .1);
    intro.style.transform = `translateY(${-clamp(p / .1) * 40}px)`;
    const k = p < START ? -1 : Math.min(tiers.length - 1, Math.floor((p - START) / SPAN));
    const done = p > START + SPAN * tiers.length - .02;
    caps.forEach((c, i) => c.classList.toggle("is-on", i === k && !done));
    $$("li", dots).forEach((d, i) => d.classList.toggle("is-on", i <= k));
    dots.classList.toggle("is-shown", p > START * .6 && !done);
    end.classList.toggle("is-on", done);
    root.classList.toggle("is-done", done);
    const draw = clamp((p - START * .5) / (SPAN * tiers.length));
    lines.forEach((l, i) => { const n = +l.dataset.len; l.style.strokeDashoffset = n * (1 - clamp(draw * (i ? 1.4 : 1) - (i ? .3 * i : 0))); });
    bottle.style.transform = `translate(-50%, -50%) scale(${.86 + ease(clamp(p / .12)) * .14})`;
  };

  // ---- the notes, in 3D once three.js is loaded; until then the captions carry them ----
  let three = null;
  const startThree = async () => {
    try {
      const { THREE, build, kindOf } = await import("./notes3d.js?v=100");
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(mobile ? 1.5 : 2, devicePixelRatio));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.domElement.className = "anat__gl";
      pin.insertBefore(renderer.domElement, $(".anat__labels", root));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
      camera.position.set(0, 0, 12);
      scene.add(new THREE.HemisphereLight(0xfff6ec, 0x5a1a2a, 1.5));
      const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 4, 6); scene.add(key);
      const gold = new THREE.DirectionalLight(0xffd9e0, 1.3); gold.position.set(-4, -2, 3); scene.add(gold);
      const labels = $(".anat__labels", root);
      const items = [];
      tiers.forEach((t, k) => t.notes.forEach((name, i) => {
        const obj = build(kindOf(name), name);
        obj.userData = { k, i, n: t.notes.length, seed: Math.random() * 10, spin: .25 + Math.random() * .35 };
        scene.add(obj);
        const label = el("span", { className: "anat__label", textContent: name });
        labels.append(label);
        items.push({ obj, label });
      }));
      let unit = 1;
      const fit = () => {
        renderer.setSize(W, H, false);
        camera.aspect = W / H; camera.updateProjectionMatrix();
        unit = (2 * Math.tan((camera.fov * Math.PI) / 360) * 12) / H; // world units per pixel at z = 0
      };
      fit();
      new ResizeObserver(fit).observe(pin);
      // where each note rests, in pixels from the centre of the stage
      const home = ({ k, i, n }) => {
        if (k === 0) { const s = mobile ? W * .25 : Math.min(W * .1, 150); return [(i - (n - 1) / 2) * s, -(bh / 2 + H * (mobile ? .11 : .1))]; }
        if (k === 2) { const s = mobile ? W * .235 : Math.min(W * .12, 175); return [(i - (n - 1) / 2) * s, bh / 2 + H * (mobile ? .1 : .1)]; }
        const side = i % 2 ? 1 : -1, j = Math.floor(i / 2);
        if (mobile) { const rows = Math.ceil(n / 2); return [side * (bw / 2 + W * .2), (j - (rows - 1) / 2) * H * .13]; }
        return [side * (bw / 2 + W * .065 + j * W * .075), (j ? H * .04 : -H * .02)];
      };
      const v = new THREE.Vector3(), clock = new THREE.Clock();
      let on = false;
      new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(root);
      three = () => {
        if (!on) return;
        const t = clock.getElapsedTime(), p = progress();
        const size = (mobile ? 64 : 108) * unit;
        for (const { obj, label } of items) {
          const d = obj.userData;
          const e = ease(clamp((p - START - d.k * SPAN - d.i * .025) / (SPAN * .7)));
          const [hx, hy] = home(d);
          const x = hx * unit * e, y = -hy * unit * e;
          obj.position.set(x + Math.sin(t * .9 + d.seed) * .06 * e, y + Math.sin(t * 1.2 + d.seed) * .12 * e, -4 * (1 - e) + Math.cos(t * .7 + d.seed) * .2);
          obj.scale.setScalar(Math.max(.001, size * (.2 + .8 * e)));
          obj.rotation.y = d.seed + t * d.spin + (1 - e) * 5;
          obj.rotation.x = Math.sin(t * .5 + d.seed) * .3;
          obj.visible = e > .01;
          v.copy(obj.position); v.y -= size * 1.05; v.project(camera);
          label.style.transform = `translate(${(v.x * .5 + .5) * W}px, ${(-v.y * .5 + .5) * H}px) translate(-50%, 0)`;
          label.style.opacity = clamp(e * 1.4 - .3);
        }
        renderer.render(scene, camera);
      };
      root.classList.add("is-3d");
    } catch { /* no WebGL or no network for three.js: the captions show the notes */ }
  };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); startThree(); } }, { rootMargin: "1200px 0px" }).observe(root);

  // the frame loop runs only while the section is on screen; off screen it costs nothing
  let lastP = -1, near = false, looping = false;
  function frame() {
    if (!near) { looping = false; return; }
    requestAnimationFrame(frame);
    const p = progress();
    if (p !== lastP) { paintHtml(p); lastP = p; }
    three?.();
  }
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !looping) { looping = true; requestAnimationFrame(frame); } }, { rootMargin: "50px 0px" }).observe(root);
}
