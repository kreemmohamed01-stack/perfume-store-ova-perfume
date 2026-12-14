import { $, $$, el, money, photo, cart, chrome, motionKit, offerLine } from "./shop.js";

// Orders reach the shop on WhatsApp: there is no order server yet.
const SHOP_WHATSAPP = "201099136720";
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

function paint() {
  const lines = cart.lines(), t = cart.totals();
  const row = (l) => el("li", {},
    el("img", { src: photo(l.product), alt: "" }),
    el("div", {}, el("b", { textContent: l.product.name }), el("span", { className: "qtyline", textContent: `Qty ${l.qty} × ${money(l.product.price)}` })),
    el("span", { className: "price", textContent: money(l.product.price * l.qty) }));
  $("#items").replaceChildren(...lines.map(row));
  $("#sideItems").replaceChildren(...lines.map((l) => el("li", {}, el("img", { src: photo(l.product), alt: "" }), el("div", {}, el("b", { textContent: l.product.name }), `× ${l.qty}`), el("span", { textContent: money(l.product.price * l.qty) }))));
  $("#empty").hidden = lines.length > 0;
  $("#items").hidden = !lines.length;
  $("#itemCount").textContent = t.count;
  $("#subtotal").textContent = money(t.gross);
  $("#sideSub").textContent = money(t.gross);
  $("#discountRow").hidden = $("#sideDiscRow").hidden = !t.free;
  $("#discountVal").textContent = $("#sideDisc").textContent = `- ${money(t.free)}`;
  for (const n of $$(".js-total")) n.textContent = money(t.total);
  $("#offerLine").replaceChildren(...offerLine(t.count, t.free));
  $(".co-offer .cart__progress i").style.width = `${Math.min(1, (t.count % 3 === 0 && t.count ? 3 : t.count % 3) / 2) * 100}%`;
  $("#placeOrder").disabled = !lines.length;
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
      [`${p}Amount`]: Number(digits(field(`${p}Amount`).value)) === Math.round(cart.totals().total),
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

function place() {
  const lines = cart.lines(), t = cart.totals(), extras = cart.extras();
  const v = (n) => field(n).value.trim();
  const id = `OVA-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const text = [
    `New order ${id}`,
    "",
    ...lines.map((l) => `• ${l.product.name} × ${l.qty} = ${money(l.product.price * l.qty)}`),
    "",
    `Subtotal: ${money(t.gross)}`,
    t.free ? `Buy 2 get 1 gift: -${money(t.free)}` : null,
    `Total: ${money(t.total)}`,
    "",
    `Name: ${v("name")}`,
    `Phone: +20 ${v("phone")}`,
    `Address: ${v("address")}, ${v("area")}, ${v("city")}`,
    v("notes") ? `Notes: ${v("notes")}` : null,
    `Payment: ${PAY[form.elements.pay.value]}`,
    ...(PREFIX[form.elements.pay.value] ? [
      `Sent from: ${v(`${PREFIX[form.elements.pay.value]}From`)}`,
      `Amount sent: ${v(`${PREFIX[form.elements.pay.value]}Amount`)} EGP`,
      "Transfer screenshot: attached in this chat",
    ] : []),
    extras.gift ? "Gift wrap: yes" : null,
    extras.note ? `Order note: ${extras.note}` : null,
    extras.code ? `Discount code: ${extras.code}` : null,
  ].filter((x) => x !== null).join("\n");
  // a copy stays on this device, so nothing is lost if WhatsApp is not opened
  const pay = form.elements.pay.value, pre = PREFIX[pay];
  const order = {
    id, at: new Date().toISOString(), status: "new", text,
    customer: { name: v("name"), phone: v("phone"), address: v("address"), area: v("area"), city: v("city"), notes: v("notes") },
    items: lines.map((l) => ({ id: l.id, name: l.product.name, qty: l.qty, price: l.product.price })),
    totals: { gross: t.gross, gift: t.free, total: t.total },
    payment: { method: PAY[pay], ...(pre ? { from: v(`${pre}From`), amount: v(`${pre}Amount`), screenshot: proofs[`${pre}Proof`] } : {}) },
    extras,
  };
  try { localStorage.setItem("ova-orders", JSON.stringify([...(JSON.parse(localStorage.getItem("ova-orders")) || []), order])); } catch { /* storage full or blocked */ }
  $("#waOrder").href = `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(text)}`;
  $("#modalText").textContent = pre
    ? `Order ${id}. Send it to us on WhatsApp and attach your transfer screenshot in the chat, then we confirm it.`
    : `Order ${id}. Send it to us on WhatsApp and we confirm it with you right away.`;
  $("#modalSum").replaceChildren(
    el("div", {}, el("span", { textContent: "Items" }), el("b", { textContent: String(t.count) })),
    t.free ? el("div", {}, el("span", { textContent: "Gift" }), el("b", { textContent: `- ${money(t.free)}` })) : "",
    el("div", {}, el("span", { textContent: "Total" }), el("b", { textContent: money(t.total) })),
    el("div", {}, el("span", { textContent: "Payment" }), el("b", { textContent: PAY[form.elements.pay.value] })));
  $("#modal").hidden = false;
  $("#waOrder").addEventListener("click", () => { cart.clear(); }, { once: true });
}

paint();
chrome({ isStuck: () => true });
const kit = motionKit();
if (kit) {
  const { gsap, letters } = kit;
  gsap.from(letters($(".co-title")), { yPercent: 110, opacity: 0, stagger: .025, duration: 1, ease: "expo.out" });
  gsap.from([".co-kicker", ".co-lead", ".steps li"], { y: 16, opacity: 0, stagger: .06, duration: .8, ease: "expo.out" });
}
