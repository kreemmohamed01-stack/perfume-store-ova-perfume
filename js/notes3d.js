// Fragrance notes as small 3D objects that float: wood is a log with rings, citrus a glossy fruit,
// flowers open their petals, amber is a cut crystal, vanilla a pod, spices a scatter of seeds.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
export { THREE };

const KINDS = [
  ["wood", /wood|cedar|sandal|oud|agar|vetiver|guaiac|cashmere|birch|akigala|oak|cypress|fir|pine|calamba|cashmeran|amberwood|patchouli|moss/],
  ["citrus", /lemon|bergamot|orange|mandarin|tangerine|grapefruit|lime|yuzu|citron|chinotto|neroli|citrus|clementine/],
  ["flower", /rose|jasmine|peony|tuberose|blossom|iris|orris|violet|lily|magnolia|freesia|gardenia|ylang|orchid|osmanthus|heliotrope|geranium|lavender|mimosa|lotus|frangipani|tiare|marigold|daffodil|cyclamen|hyacinth|belladonna|floral|flower|davana|muguet|sambac|lavandin|creeper/],
  ["amber", /amber|benzoin|labdanum|myrrh|resin|incense|frankincense|olibanum|ambroxan|ambrofix|opoponax|styrax|elemi|ambergris|balm|cistus|mastic/],
  ["vanilla", /vanilla|tonka/],
  ["sweet", /caramel|praline|sugar|honey|toffee|chocolate|cocoa|cacao|coffee|cappuccino|candy|marshmallow|cream|butter|cookie|cupcake|gourmand|frosting|meringue|milk|gelato|ice cream|jam|fudge|loukhoum|dates|bubble|jelly|nutella|almond|hazelnut|pistachio|chestnut|coconut/],
  ["spice", /pepper|cinnamon|cardamom|saffron|nutmeg|clove|ginger|cumin|pimento|spice|anise|caraway|coriander|sage|basil|thyme|mint|rosemary|artemisia|tea|salt|aldehyde/],
  ["leather", /leather|suede|tobacco|smoke|rum|cognac|bourbon|whisky|fireplace|truffle/],
  ["musk", /musk|powder|cotton|cloud|ozonic|aquatic|sea|marine|water|calone|iso e|mahonial|white/],
  ["fruit", /./],
];
export const kindOf = (name) => KINDS.find(([, re]) => re.test(name.toLowerCase()))[0];
const FRUIT = { apple: 0xb21e2b, pear: 0xc9c25a, peach: 0xf3a06b, apricot: 0xf0a04a, plum: 0x5b2a5e, cherry: 0x8e0f22, berry: 0x6b1336, strawberry: 0xd1263b, raspberry: 0xc21a4b, currant: 0x3a1230, blackberry: 0x2c1328, pineapple: 0xe0b33a, mango: 0xf0a62e, melon: 0xbfd37a, litchi: 0xe8b7b2, lychee: 0xe8b7b2, fig: 0x6d3b5a, passion: 0x7a3f8f, coconut: 0xf5f0e6, dragon: 0xd8357f, grape: 0x5e2a6b, quince: 0xd8c25a, nectarine: 0xf09a5a, guava: 0xf28d8d };
const CITRUS = { lemon: 0xf2d63a, lime: 0x8fbf3a, yuzu: 0xf2d24a, bergamot: 0xb9c94a, grapefruit: 0xf48a6a, orange: 0xf08a24, mandarin: 0xf39a2a, tangerine: 0xf39a2a, neroli: 0xf4f0e2, citron: 0xe8d84a, chinotto: 0xe07a2a, clementine: 0xf39a2a };
const tint = (map, name, fallback) => {
  const n = name.toLowerCase();
  const key = Object.keys(map).find((k) => n.includes(k));
  return key ? map[key] : fallback;
};

function ringTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#c08a55";
  g.fillRect(0, 0, 256, 256);
  for (let r = 120; r > 4; r -= 7 + Math.random() * 6) {
    g.strokeStyle = `rgba(90,50,25,${.25 + Math.random() * .35})`;
    g.lineWidth = 2 + Math.random() * 2;
    g.beginPath();
    g.arc(128 + Math.random() * 4, 128 + Math.random() * 4, r, 0, Math.PI * 2);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}
function barkTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5a3a22";
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(${30 + Math.random() * 40},${18 + Math.random() * 20},10,.6)`;
    g.lineWidth = 1 + Math.random() * 3;
    const x = Math.random() * 128;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 80, x - 6, 170, x + 3, 256); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
let rings, bark;

export function build(kind, name) {
  const g = new THREE.Group();
  const std = (color, rough = .45, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  if (kind === "wood") {
    rings ??= ringTexture(); bark ??= barkTexture();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.1, 28),
      [new THREE.MeshStandardMaterial({ map: bark, roughness: .9 }), new THREE.MeshStandardMaterial({ map: rings, roughness: .8 }), new THREE.MeshStandardMaterial({ map: rings, roughness: .8 })]);
    log.rotation.z = Math.PI / 2.4;
    g.add(log);
  } else if (kind === "citrus" || kind === "fruit") {
    const color = kind === "citrus" ? tint(CITRUS, name, 0xf2a03a) : tint(FRUIT, name, 0x9c1b3a);
    const small = /berr|currant|cherry|grape|raspberr|litchi|lychee/.test(name.toLowerCase());
    if (small) {
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 24), new THREE.MeshPhysicalMaterial({ color, roughness: .25, clearcoat: 1 }));
        b.position.set(Math.cos(i * 1.3) * .28, Math.sin(i * 1.9) * .22, Math.sin(i) * .2);
        g.add(b);
      }
    } else {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(.55, 40, 40), new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .8, clearcoatRoughness: .3 }));
      if (/pear/.test(name.toLowerCase())) fruit.scale.set(.9, 1.15, .9);
      if (kind === "citrus") fruit.scale.set(1, .94, 1);
      g.add(fruit);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 8), std(0x3f7a2e, .6));
      leaf.scale.set(1, .25, .55);
      leaf.position.set(.16, .55, 0);
      leaf.rotation.z = -.5;
      g.add(leaf);
    }
  } else if (kind === "flower") {
    const n = name.toLowerCase();
    const color = /rose/.test(n) ? 0xc2184b : /jasmine|tuberose|blossom|gardenia|magnolia|lily|white|neroli|sambac|frangipani|tiare/.test(n) ? 0xf7f1e6 : /violet|iris|orris|lavender|lavandin|heliotrope/.test(n) ? 0x8a6bc0 : /ylang|mimosa|osmanthus|marigold|daffodil/.test(n) ? 0xf3d24a : 0xe88aa8;
    const petals = /rose|peony/.test(n) ? 14 : 6;
    for (let i = 0; i < petals; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 12), new THREE.MeshPhysicalMaterial({ color, roughness: .5, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide }));
      const ring = petals > 6 ? (i < 6 ? .3 : .14) : .32;
      const a = (i / Math.min(petals, 6)) * Math.PI * 2 + (i >= 6 ? .5 : 0);
      p.scale.set(1, .22, .6);
      p.position.set(Math.cos(a) * ring, i >= 6 ? .08 : 0, Math.sin(a) * ring);
      p.rotation.y = -a;
      p.rotation.z = .35;
      g.add(p);
    }
    const heart = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 16), std(0xf2c14e, .6));
    heart.position.y = .1;
    g.add(heart);
    g.rotation.x = .9;
  } else if (kind === "amber") {
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 0), new THREE.MeshPhysicalMaterial({ color: 0xe08a1e, roughness: .1, metalness: 0, transmission: .55, thickness: .8, clearcoat: 1, flatShading: true }));
    gem.scale.set(1, 1.15, .9);
    g.add(gem);
  } else if (kind === "vanilla") {
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(.08, 1.5, 6, 16), std(0x2b160c, .55));
    pod.rotation.z = Math.PI / 3;
    g.add(pod);
    const pod2 = pod.clone(); pod2.rotation.z = Math.PI / 2.3; pod2.position.set(.08, -.05, .05); g.add(pod2);
    const flower = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(.18, 16, 8), std(0xf6efd2, .5));
      const a = (i / 5) * Math.PI * 2;
      p.scale.set(1, .2, .5); p.position.set(Math.cos(a) * .17, 0, Math.sin(a) * .17); p.rotation.y = -a;
      flower.add(p);
    }
    flower.position.set(.38, .42, 0); flower.rotation.x = 1;
    g.add(flower);
  } else if (kind === "sweet") {
    const n = name.toLowerCase();
    const color = /chocolate|cocoa|cacao|coffee|fudge|dates/.test(n) ? 0x4a2614 : /caramel|toffee|praline|honey|hazelnut|almond|chestnut/.test(n) ? 0xc77a2a : /pistachio/.test(n) ? 0x9bbf5a : 0xf3e7d6;
    const cube = new THREE.Mesh(new THREE.BoxGeometry(.75, .62, .75, 4, 4, 4), new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .6 }));
    cube.rotation.set(.4, .6, .1);
    g.add(cube);
    const top = cube.clone(); top.scale.setScalar(.55); top.position.set(.42, .42, -.1); g.add(top);
  } else if (kind === "spice") {
    const n = name.toLowerCase();
    if (/cinnamon/.test(n)) {
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.2, 12, 1, true), std(0x8a4a22, .8));
        s.material.side = THREE.DoubleSide; s.rotation.z = Math.PI / 2.6; s.position.set(0, i * .16 - .16, i * .05);
        g.add(s);
      }
    } else if (/mint|basil|sage|thyme|rosemary|tea|artemisia/.test(n)) {
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 10), std(0x3f8a3a, .55));
        leaf.scale.set(.45, .08, 1); leaf.rotation.set(.3, i * 1.5, .4); leaf.position.set(Math.cos(i * 1.5) * .15, i * .06, Math.sin(i * 1.5) * .15);
        g.add(leaf);
      }
    } else {
      const color = /saffron/.test(n) ? 0xc0281a : /pink/.test(n) ? 0xd9537a : /cardamom/.test(n) ? 0x8aa24a : /salt/.test(n) ? 0xf5f5f5 : /ginger|nutmeg|clove/.test(n) ? 0x9a6a3a : 0x2a2220;
      for (let i = 0; i < 9; i++) {
        const seed = new THREE.Mesh(new THREE.SphereGeometry(.13 + Math.random() * .05, 14, 14), std(color, .7));
        seed.position.set((Math.random() - .5) * .8, (Math.random() - .5) * .6, (Math.random() - .5) * .5);
        if (/saffron/.test(n)) seed.scale.set(.25, 1.6, .25);
        g.add(seed);
      }
    }
  } else if (kind === "leather") {
    const n = name.toLowerCase();
    const color = /tobacco/.test(n) ? 0x7a4a22 : /rum|cognac|bourbon|whisky/.test(n) ? 0xb0601e : 0x3a1f14;
    if (/rum|cognac|bourbon|whisky/.test(n)) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(.5, 32, 32), new THREE.MeshPhysicalMaterial({ color, transmission: .6, roughness: .05, thickness: 1, clearcoat: 1 }));
      drop.scale.set(.85, 1.1, .85);
      g.add(drop);
    } else {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.1, .06, .65, 8, 1, 8), std(color, .85));
      const pos = leaf.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + Math.sin(pos.getX(i) * 4) * .06 + Math.cos(pos.getZ(i) * 5) * .04);
      leaf.geometry.computeVertexNormals();
      leaf.rotation.set(.6, .4, .2);
      g.add(leaf);
    }
  } else {
    // musk and airy notes: a soft cloud of white spheres
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(.28 + Math.random() * .12, 24, 24), std(0xf4ede6, .95));
      puff.position.set(Math.cos(i * 1.1) * .32, Math.sin(i * 1.7) * .14, Math.sin(i * 1.1) * .2);
      g.add(puff);
    }
  }
  return g;
}

export function mountNotes(root, layers) {
  const stage = root.querySelector(".notes3d__stage");
  const labels = root.querySelector(".notes3d__labels");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(innerWidth < 700 ? 1.5 : 2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x3a0a1b, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9db4, 1.2); rim.position.set(-4, 1, -3); scene.add(rim);

  const items = [];
  layers.forEach(([, notes], row) => {
    notes.slice(0, 8).forEach((name, i) => {
      const obj = build(kindOf(name), name);
      obj.userData = { row, i, count: Math.min(notes.length, 8), seed: Math.random() * 10, spin: (Math.random() - .5) * .6 };
      scene.add(obj);
      const label = document.createElement("span");
      label.className = "notes3d__label";
      label.textContent = name;
      labels.append(label);
      items.push({ obj, label });
    });
  });

  // the layer names sit at the left of each row
  const rowLabels = layers.map(([title]) => {
    const tag = document.createElement("span");
    tag.className = "notes3d__row";
    tag.textContent = title;
    labels.append(tag);
    return tag;
  });

  // Room for every bottle: at most 4 notes on a line (3 on phones); a layer with more wraps
  // onto another line, and the stage grows to fit, so nothing overlaps.
  let w = 0, h = 0, mobile = false, lastKey = "";
  const rowsY = [];
  function layout() {
    mobile = stage.clientWidth < 640;
    const per = mobile ? 3 : 4, linePx = mobile ? 150 : 240, headPx = 36;
    const lines = [];
    layers.forEach(([, notes], li) => { for (let s = 0; s < Math.min(notes.length, 8); s += per) lines.push({ li, first: s === 0 }); });
    const want = lines.length * linePx + layers.length * headPx + 30;
    if (Math.abs(stage.clientHeight - want) > 2) stage.style.height = `${want}px`;
    w = stage.clientWidth; h = stage.clientHeight;
    const key = `${w}x${h}`;
    if (key === lastKey) return;
    lastKey = key;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, 12);
    camera.updateProjectionMatrix();
    const visibleH = 2 * Math.tan((camera.fov * Math.PI) / 360) * 12, visibleW = visibleH * camera.aspect;
    const unit = visibleH / h; // world units per pixel
    // walk down the stage in pixels, then turn each spot into world space
    let y = h / 2 - 16;
    const lineY = [];
    for (const line of lines) {
      if (line.first) { rowsY[line.li] = (y - headPx / 2) * unit; y -= headPx; }
      lineY.push({ li: line.li, y: (y - linePx * .42) * unit });
      y -= linePx;
    }
    const spacing = Math.min((visibleW * .78) / (per - 1), mobile ? 2.2 : 2.9);
    for (const { obj } of items) {
      const { row, i, count } = obj.userData;
      const mine = lineY.filter((l) => l.li === row);
      const line = Math.floor(i / per), j = i % per;
      const onLine = Math.min(per, count - line * per);
      obj.userData.home = new THREE.Vector3((j - (onLine - 1) / 2) * spacing, mine[line].y, 0);
      // size each object in screen pixels, so phones get small notes rather than ones that fill the width
      obj.scale.setScalar(((mobile ? 58 : 110) * unit) / 1.1);
    }
  }
  layout();
  new ResizeObserver(layout).observe(stage);

  // they fly in from deep in the scene when the section comes into view
  let shown = 0, target = 0;
  new IntersectionObserver(([e]) => { if (e.isIntersecting) target = 1; }, { threshold: .25 }).observe(root);
  const mouse = { x: 0, y: 0 };
  root.addEventListener("pointermove", (e) => {
    const r = root.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width - .5;
    mouse.y = (e.clientY - r.top) / r.height - .5;
  });
  const v = new THREE.Vector3();
  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    shown += (target - shown) * .04;
    camera.position.x += (mouse.x * 1.4 - camera.position.x) * .05;
    camera.position.y += (-mouse.y * 1 - camera.position.y) * .05;
    camera.lookAt(0, 0, 0);
    for (const { obj, label } of items) {
      const d = obj.userData, home = d.home;
      const delay = Math.max(0, Math.min(1, shown * 2.2 - (d.row * .35 + d.i * .08)));
      const ease = 1 - Math.pow(1 - delay, 3);
      obj.position.set(
        home.x + (1 - ease) * (d.i % 2 ? 6 : -6),
        home.y + Math.sin(t * 1.1 + d.seed) * .14 + (1 - ease) * 4,
        home.z + Math.cos(t * .8 + d.seed) * .3 - (1 - ease) * 18,
      );
      obj.rotation.y = d.seed + t * d.spin + (1 - ease) * 4;
      obj.rotation.x = Math.sin(t * .6 + d.seed) * .25;
      v.copy(obj.position); v.y -= .95 * obj.scale.y; v.project(camera);
      label.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px) translate(-50%, 0)`;
      label.style.opacity = ease;
    }
    rowLabels.forEach((tag, r) => {
      v.set(0, rowsY[r], 0).project(camera);
      tag.style.transform = `translate(-50%, ${(-v.y * .5 + .5) * h}px)`;
      tag.style.opacity = Math.min(1, shown * 1.6);
    });
    renderer.render(scene, camera);
  });
}
