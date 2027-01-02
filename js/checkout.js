import { $, $$, el, money, photo, cart, chrome, motionKit, breathe, offerLine, offerProgress, offerName, live, visitId, notice, SHIPPING, sizeLabel } from "./shop.js?v=100";

// Orders reach the shop on WhatsApp: there is no order server yet.
const SHOP_WHATSAPP = "201151446372";
const CITIES = ["Cairo", "Giza", "Alexandria", "Qalyubia", "Sharqia", "Dakahlia", "Gharbia", "Monufia", "Beheira", "Kafr El Sheikh", "Damietta", "Port Said", "Ismailia", "Suez", "Faiyum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena", "Luxor", "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai"];
$("#city").append(...CITIES.map((c) => el("option", { value: c, textContent: c })));

const form = $("#checkoutForm");
const field = (n) => form.elements[n];
const PAY = { cod: "Cash on Delivery", instapay: "InstaPay", wallet: "Mobile Wallet" };
const PREFIX = { instapay: "ip", wallet: "wa" };

// copy a number with one tap
for (const b of $$(".copy")) b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { /* clipboard blocked: the number is still on screen */ }
  b.textContent = "Copied"; b.classList.add("is-done");
  setTimeout(() => { b.textContent = "Copy"; b.classList.remove("is-done"); }, 1600);
});

// the transfer screenshot: previewed, and shrunk so it can be kept with the order
const proofs = {};
for (const input of $$(".upload input")) input.addEventListener("change", async () => {
  const file = input.files[0], box = input.closest(".upload");
  if (!file) return;
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return;
  const scale = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  proofs[input.name] = c.toDataURL("image/jpeg", .8);
  Object.assign($(".upload__preview", box), { src: proofs[input.name], hidden: false });
  $(".upload__txt", box).textContent = file.name;
  box.classList.remove("is-invalid");
});

// a coupon, checked by the server against the bag
let coupon = { code: "", off: 0 };
const grand = () => Math.max(0, cart.totals().total - coupon.off) + (cart.lines().length ? SHIPPING : 0);
function paint() {
  const lines = cart.lines(), t = cart.totals();
  const warn = (l) => (l.stock !== null && l.qty > l.stock ? el("em", { className: "co-warn", textContent: l.stock <= 0 ? "Out of stock: remove it from your bag" : `Only ${l.stock} left: lower the quantity` }) : null);
  const row = (l) => el("li", { className: l.stock !== null && l.qty > l.stock ? "is-out" : "" },
    el("img", { src: photo(l.product), alt: "" }),
    el("div", {}, el("b", { textContent: l.product.name }), el("span", { className: "qtyline", textContent: `${sizeLabel(l.product, l.ml, l.box)} · Qty ${l.qty} × ${money(l.price)}` }), l.was ? el("s", { className: "co-was", textContent: money(l.was) }) : null, warn(l)),
    el("span", { className: "price", textContent: money(l.price * l.qty) }));
  $("#items").replaceChildren(...lines.map(row));
  $("#sideItems").replaceChildren(...lines.map((l) => el("li", {}, el("img", { src: photo(l.product), alt: "" }), el("div", {}, el("b", { textContent: l.product.name }), `${sizeLabel(l.product, l.ml, l.box)} × ${l.qty}`), el("span", { textContent: money(l.price * l.qty) }))));
  $("#empty").hidden = lines.length > 0;
  $("#items").hidden = !lines.length;
  $("#itemCount").textContent = lines.reduce((n, l) => n + l.qty, 0);
  $("#subtotal").textContent = money(t.gross);
  $("#sideSub").textContent = money(t.gross);
  $("#discountRow").hidden = $("#sideDiscRow").hidden = !t.free;
  $("#discountVal").textContent = $("#sideDisc").textContent = `- ${money(t.free)}`;
  for (const n of $$(".js-total")) n.textContent = money(grand());
  paintCoupon();
  $("#offerLine").replaceChildren(...offerLine(t.count, t.free));
  $(".co-offer .cart__progress i").style.width = `${offerProgress(t.count) * 100}%`;
  $("#placeOrder").disabled = !lines.length || cart.blocked();
  paintWho();
}

// the customer's details, shown back to them before they place the order
function paintWho() {
  const v = (n) => field(n).value.trim();
  const rows = [["Name", v("name")], ["Phone", v("phone") && `+20 ${v("phone")}`], ["Address", [v("address"), v("area"), v("city")].filter(Boolean).join(", ")],
    ["Payment", PAY[form.elements.pay.value]], ["Notes", v("notes")]];
  $("#who").replaceChildren(...rows.filter(([k, val]) => k !== "Notes" || val).map(([k, val]) =>
    el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: val || "Not filled in yet", className: val ? "" : "is-missing" }))));
}

// payment choice
for (const r of $$("input[name=pay]")) r.addEventListener("change", () => {
  for (const c of $$(".paycard")) c.classList.toggle("is-on", $("input", c).checked);
  for (const box of $$(".paybox")) box.hidden = box.dataset.pay !== form.elements.pay.value;
  paintWho();
  step();
});

// the steps follow the customer through the form
function step() {
  const shipOk = ["name", "phone", "address", "city", "area"].every((n) => valid(n));
  const at = !shipOk ? 0 : document.activeElement?.closest("#review") || field("agree").checked ? 2 : 1;
  $$("#steps li").forEach((li, i) => { li.classList.toggle("is-active", i === at); li.classList.toggle("is-done", i < at); });
}
form.addEventListener("input", () => { paintWho(); step(); });
form.addEventListener("focusin", step);

const RULES = {
  name: (s) => s.length >= 3,
  phone: (s) => /^0?1[0125]\d{8}$/.test(s.replace(/\s|-/g, "")),
  address: (s) => s.length >= 6,
  city: (s) => !!s,
  area: (s) => s.length >= 2,
};
const valid = (n) => RULES[n](field(n).value.trim());

form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;
  for (const n of Object.keys(RULES)) {
    const good = valid(n);
    field(n).closest(".field").classList.toggle("is-invalid", !good);
    ok &&= good;
  }
  const p = PREFIX[form.elements.pay.value];
  if (p) {
    const digits = (s) => s.replace(/\D/g, "");
    const checks = {
      [`${p}From`]: /^0?1[0125]\d{8}$/.test(digits(field(`${p}From`).value)) || /@/.test(field(`${p}From`).value),
      [`${p}Amount`]: Number(digits(field(`${p}Amount`).value)) === Math.round(grand()),
      [`${p}Proof`]: !!proofs[`${p}Proof`],
    };
    for (const [n, good] of Object.entries(checks)) { field(n).closest(".field").classList.toggle("is-invalid", !good); ok &&= good; }
  }
  const agreed = field("agree").checked;
  field("agree").closest(".field").classList.toggle("is-invalid", !agreed);
  ok &&= agreed;
  $("#formError").hidden = ok;
  if (!ok) { $(".is-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  place();
});

async function place() {
  const lines = cart.lines(), extras = cart.extras();
  const v = (n) => field(n).value.trim();
  const pay = form.elements.pay.value, pre = PREFIX[pay];
  const button = $("#placeOrder");
  if (cart.blocked()) { $("#formError").hidden = false; $("#formError").textContent = "Some bottles in your bag are out of stock. Remove them or lower the quantity."; return; }
  const payload = {
    sid: visitId(),
    customer: { name: v("name"), phone: v("phone"), address: v("address"), area: v("area"), city: v("city"), notes: v("notes") },
    items: lines.map((l) => ({ id: l.id, ml: l.ml, qty: l.qty, box: l.box })),
    payment: { method: pay, ...(pre ? { from: v(`${pre}From`), amount: v(`${pre}Amount`), screenshot: proofs[`${pre}Proof`] } : {}) },
    extras: { gift: extras.gift, note: extras.note, code: coupon.code || extras.code },
  };
  button.disabled = true; button.classList.add("is-busy");
  let result;
  try {
    if (!live) {
      // no database yet: the order is kept on this device and sent on WhatsApp, as before
      const t = cart.totals();
      result = { id: `OVA-${Date.now().toString(36).toUpperCase().slice(-6)}`, items: lines.map((l) => ({ id: l.id, name: l.product.name, ml: l.ml, qty: l.qty, price: l.price, box: l.box })), totals: { gross: t.gross, gift: t.free, coupon: 0, shipping: SHIPPING, total: t.total + SHIPPING } };
    } else {
    const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    result = await r.json();
    if (r.status === 409) { await cart.sync(); paint(); throw new Error(`${(result.problems || []).map((x) => x.name).join(", ") || "Some bottles"} ${result.problems?.length === 1 ? "is" : "are"} no longer available in that quantity. Your bag has been updated.`); }
    if (!r.ok) throw new Error(result.error || "The order could not be placed");
    }
  } catch (e) {
    button.disabled = false; button.classList.remove("is-busy");
    $("#formError").textContent = e.message; $("#formError").hidden = false;
    $("#formError").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const id = result.id, t = result.totals;
  const text = [
    `*OVA · New order ${id}*`,
    new Date().toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    "",
    "*Items*",
    ...result.items.map((l) => `• ${l.name} (${l.set ? `${l.ml} pieces` : `${l.ml} ml${l.box ? ", with box" : ""}`}) × ${l.qty} = ${money(l.price * l.qty)}`),
    "",
    `Subtotal: ${money(t.gross)}`,
    t.gift ? `${offerName()} gift: -${money(t.gift)}` : null,
    t.coupon ? `Coupon ${payload.extras.code}: -${money(t.coupon)}` : null,
    `Delivery: ${money(t.shipping ?? SHIPPING)}`,
    `*Total: ${money(t.total)}*`,
    "",
    "*Delivery*",
    `Name: ${v("name")}`,
    `Phone: +20 ${v("phone")}`,
    `Address: ${v("address")}, ${v("area")}, ${v("city")}`,
    v("notes") ? `Notes: ${v("notes")}` : null,
    `Payment: ${PAY[pay]}`,
    ...(pre ? [`Sent from: ${v(`${pre}From`)}`, `Amount sent: ${v(`${pre}Amount`)} EGP`, live ? "Transfer screenshot: received with the order" : "Transfer screenshot: attached in this chat"] : []),
    extras.gift ? "Gift wrap: yes" : null,
    extras.note ? `Order note: ${extras.note}` : null,
  ].filter((x) => x !== null).join("\n");
  // a copy stays on this device for the receipt page (the screenshot itself is kept on the server)
  const order = {
    id, at: new Date().toISOString(), status: "new", text,
    customer: payload.customer, items: result.items, totals: t,
    payment: { method: PAY[pay], ...(pre ? { from: v(`${pre}From`), amount: v(`${pre}Amount`) } : {}) }, extras,
  };
  try { localStorage.setItem("ova-orders", JSON.stringify([...(JSON.parse(localStorage.getItem("ova-orders")) || []).slice(-9), order])); } catch { /* storage full or blocked */ }
  location.href = `order.html?id=${encodeURIComponent(id)}`;
}

// the coupon box on the checkout
function paintCoupon() {
  const row = $("#couponRow");
  if (!row) return;
  row.hidden = !coupon.off;
  $("#couponVal").textContent = `- ${money(coupon.off)}`;
}
async function applyCoupon(code) {
  const msg = $("#couponMsg");
  coupon = { code: "", off: 0 };
  if (!code) { paint(); return; }
  try {
    const r = await fetch("/api/coupon", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, items: cart.lines().map((l) => ({ id: l.id, ml: l.ml, qty: l.qty, box: l.box })) }) }).then((x) => x.json());
    if (r.ok) { coupon = { code: r.code, off: r.totals.coupon }; msg.textContent = `${r.code} applied: you save ${money(r.totals.coupon)}`; msg.className = "co-coupon__msg is-ok"; }
    else { msg.textContent = "This code is not valid for your bag"; msg.className = "co-coupon__msg is-bad"; }
  } catch { msg.textContent = "Could not check the code, try again"; msg.className = "co-coupon__msg is-bad"; }
  paint();
}
$("#couponApply").addEventListener("click", () => applyCoupon($("#couponCode").value.trim()));
$("#couponCode").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(e.target.value.trim()); } });
if (cart.extras().code) { $("#couponCode").value = cart.extras().code; applyCoupon(cart.extras().code); }

// someone who fills in the checkout and leaves: kept for the owner's follow-up
let leadT;
form.addEventListener("input", () => {
  if (!live) return;
  clearTimeout(leadT);
  leadT = setTimeout(() => {
    const v = (n) => field(n).value.trim();
    if (v("phone").replace(/\D/g, "").length < 10 && v("name").length < 3) return;
    const body = JSON.stringify({ sid: visitId(), name: v("name"), phone: v("phone"), city: v("city"), address: [v("address"), v("area")].filter(Boolean).join(", "),
      cart: cart.lines().map((l) => ({ id: l.id, name: l.product.name, ml: l.ml, qty: l.qty })), total: grand() });
    navigator.sendBeacon("/api/lead", new Blob([body], { type: "application/json" }));
  }, 1500);
});

cart.sync().then(paint);
paint();
chrome({ isStuck: () => true });
await breathe();
const kit = motionKit();
if (kit) {
  const { gsap, letters } = kit;
  gsap.from(letters($(".co-title")), { yPercent: 110, opacity: 0, stagger: .025, duration: 1, ease: "expo.out" });
  gsap.from([".co-kicker", ".co-lead", ".steps li"], { y: 16, opacity: 0, stagger: .06, duration: .8, ease: "expo.out" });
}
