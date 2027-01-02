import { $, $$, chrome, motionKit, breathe } from "./shop.js?v=100";

chrome({ isStuck: () => true });
await breathe();

// the contents list follows you down the page
const links = $$(".policy__toc a");
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) for (const a of links) a.classList.toggle("is-on", a.getAttribute("href") === `#${e.target.id}`);
}, { rootMargin: "-40% 0px -55% 0px" });
for (const block of $$(".policy__block")) io.observe(block);

const kit = motionKit();
if (kit) {
  const { gsap, letters } = kit;
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from(letters($(".policy__head h1")), { yPercent: 110, opacity: 0, stagger: .025, duration: 1 })
    .from([".policy__head .crumbs", ".policy__intro", ".policy__tabs a"], { y: 20, opacity: 0, stagger: .05, duration: .8 }, "<.2");
  for (const block of $$(".policy__block")) {
    gsap.from(block.children, { y: 40, opacity: 0, stagger: .1, duration: 1, ease: "expo.out", scrollTrigger: { trigger: block, start: "top 85%" } });
  }
}
