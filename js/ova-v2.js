/* OVA v2 — shared chrome + motion for every storefront page.
   - crz.studio intro (letters rise with an image inside them + % counter, then the
     panel lifts away), once per session
   - emaratiscents.com header: marquee bar, logo / search / icons row, centred nav,
     trust strip on the homepage, "View all" section heads
   - sn2studios.co armament buttons on every text button
   - heavy, smooth motion (Lenis + GSAP ScrollTrigger): image clip reveals,
     line reveals, slow parallax, hide-on-scroll header
   - fly-to-cart lands on the v2 cart icon (js/ova-shop-ux.js) */
(function () {
  if (window.__ovaV2) return;
  window.__ovaV2 = true;
  var d = document, html = d.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var ar = function () { return (localStorage.getItem("ovaLang") || html.lang) === "ar"; };
  var L = function (en, a) { return ar() ? a : en; };
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var isHome = page === "index.html" || page === "" ;
  var isCheckout = /checkout|payment/.test(page);
  var ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    shield: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M20 4 7 9v10c0 8 6 14 13 17 7-3 13-9 13-17V9z"/><path d="m14 20 4 4 8-9"/></svg>',
    tag: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M5 20 20 5h14v14L19 34z"/><circle cx="28" cy="12" r="2.4"/></svg>',
    cash: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.1"><rect x="4" y="11" width="32" height="19"/><circle cx="20" cy="20.5" r="4.5"/><path d="M9 16v9M31 16v9"/></svg>',
    truck: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M3 10h21v17H3zM24 16h7l6 6v5H24z"/><circle cx="10" cy="29" r="3"/><circle cx="30" cy="29" r="3"/></svg>'
  };

  /* ---------------- intro (crz.studio) ---------------- */
  function intro() {
    var seen = false;
    try { seen = !!sessionStorage.getItem("v2IntroSeen"); } catch (e) {}
    if (seen || reduce || isCheckout || /nointro/.test(location.search) || /product_slug=/.test(location.search)) return;
    try { sessionStorage.setItem("v2IntroSeen", "1"); } catch (e) {}
    var img = "images/site-assets/nude-coral-diamond.webp";
    var word = "OVA PERFUME";
    var wm = Math.min((innerWidth - 60) / (word.length * 0.72), innerHeight * 0.3);
    var el = d.createElement("div");
    el.id = "v2Intro";
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("--wm", wm + "px");
    var spans = word.split("").map(function (c, i) {
      return '<span class="v2-keep-bg" style="background-image:url(\'' + img + '\')">' + (c === " " ? "&nbsp;" : c) + "</span>";
    }).join("");
    el.innerHTML = '<div class="v2i-count">0%</div><div class="v2i-word">' + spans + '</div><div class="v2i-line"></div>';
    (d.body || html).appendChild(el);
    html.classList.add("v2-intro-on");
    var letters = el.querySelectorAll(".v2i-word span");
    var count = el.querySelector(".v2i-count");
    var start = performance.now(), DUR = 2200;
    letters.forEach(function (s, i) {
      s.animate([{ transform: "translateY(120%)" }, { transform: "translateY(0)" }], { duration: 1100, delay: 250 + i * 70, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" });
    });
    (function tick(now) {
      var p = Math.min(1, (now - start) / DUR);
      var eased = 1 - Math.pow(1 - p, 3);
      count.textContent = Math.round(eased * 100) + "%";
      if (p < 1) return requestAnimationFrame(tick);
      setTimeout(function () {
        letters.forEach(function (s, i) {
          s.animate([{ transform: "translateY(0)" }, { transform: "translateY(-120%)" }], { duration: 900, delay: i * 40, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" });
        });
        el.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 1300, delay: 450, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }).onfinish = function () {
          el.remove();
          html.classList.remove("v2-intro-on");
          d.dispatchEvent(new CustomEvent("v2:intro-done"));
        };
      }, 250);
    })(start);
  }

  /* ---------------- header (emarati) ---------------- */
  function cartCount() {
    try { return JSON.parse(localStorage.getItem("ovaCart") || "[]").reduce(function (s, i) { return s + (i.qty || 0); }, 0); } catch (e) { return 0; }
  }
  function header() {
    if (d.getElementById("v2Header")) return;
    var bar = d.createElement("div");
    bar.className = "v2-bar v2-dark";
    var msgs = [L("100% original perfumes", "عطور أصلية 100%"), L("Buy 3 · get 50% off", "اشترِ 3 · خصم 50%"), L("Cash on delivery", "الدفع عند الاستلام"), L("Free delivery on your first order", "توصيل مجاني على أول طلب")];
    var run = msgs.map(function (m) { return "<span>" + m + "</span><i>◆</i>"; }).join("");
    bar.innerHTML = '<div class="v2-bar-track">' + run + run + run + run + "</div>";

    var links = [
      ["index.html", L("Home", "الرئيسية")], ["men.html", L("Men", "رجالي")], ["women.html", L("Women", "حريمي")],
      ["unisex.html", L("Unisex", "يونيسكس")], ["brand.html", L("Brands", "البراندات")],
      ["best-seller-featured.html", L("Best Sellers", "الأكثر مبيعًا")], ["all-perfume.html", L("All Perfumes", "كل العطور")]
    ];
    var h = d.createElement("header");
    h.id = "v2Header";
    h.innerHTML =
      '<div class="v2-row">' +
      '<button class="v2-ico v2-menu-btn lxb-skip" type="button" aria-label="Menu">' + ICON.menu + "</button>" +
      '<a class="v2-logo" href="index.html">OVA<small>Perfume</small></a>' +
      '<form class="v2-search" role="search"><input type="search" name="q" autocomplete="off" placeholder="' + L("Search for perfumes, brands…", "ابحث عن عطر أو براند…") + '"><button type="submit" class="lxb-skip" aria-label="Search">' + ICON.search + "</button></form>" +
      '<div class="v2-icons"><a class="v2-ico" href="account.html" aria-label="Account">' + ICON.user + '</a><button class="v2-ico v2-cart lxb-skip" type="button" aria-label="Cart">' + ICON.bag + '<span class="v2-badge" id="v2Badge">' + cartCount() + "</span></button></div>" +
      "</div>" +
      '<nav class="v2-nav"><button class="v2-ico v2-nav-close lxb-skip" type="button" aria-label="Close">' + ICON.x + "</button>" +
      links.map(function (l) { return '<a href="' + l[0] + '"' + (l[0] === page ? ' class="is-active"' : "") + ">" + l[1] + "</a>"; }).join("") + "</nav>";
    d.body.insertBefore(h, d.body.firstChild);
    d.body.insertBefore(bar, h);
    // logo search page match "" -> home
    if (isHome) { var a = h.querySelector('.v2-nav a[href="index.html"]'); if (a) a.classList.add("is-active"); }

    var nav = h.querySelector(".v2-nav");
    h.querySelector(".v2-menu-btn").onclick = function () { nav.classList.add("is-open"); };
    h.querySelector(".v2-nav-close").onclick = function () { nav.classList.remove("is-open"); };
    h.querySelector(".v2-cart").onclick = function () {
      if (typeof window.toggleCart === "function") window.toggleCart();
      else location.href = "checkout.html";
    };
    h.querySelector(".v2-search").onsubmit = function (e) {
      e.preventDefault();
      var q = this.q.value.trim();
      var side = d.getElementById("sidebarSearch");
      if (side && typeof window.openSearchSidebar === "function") {
        window.openSearchSidebar();
        side.value = q;
        side.dispatchEvent(new Event("input", { bubbles: true }));
      } else location.href = "all-perfume.html" + (q ? "?search=" + encodeURIComponent(q) : "");
    };

    // keep the badge in step with every page's own badge
    var sync = function () {
      var max = cartCount();
      d.querySelectorAll("#cartCountBadge,#bottomCartCountBadge,#osnBadge").forEach(function (b) {
        var n = parseInt(b.textContent, 10); if (n > max) max = n;
      });
      var badge = d.getElementById("v2Badge");
      if (badge && badge.textContent !== String(max)) badge.textContent = String(max);
    };
    new MutationObserver(sync).observe(d.body, { subtree: true, childList: true, characterData: true });
    addEventListener("storage", sync);

    // hide on scroll down, show on scroll up
    var lastY = scrollY;
    addEventListener("scroll", function () {
      var y = scrollY;
      if (y > 220 && y > lastY + 6) h.classList.add("is-hidden");
      else if (y < lastY - 6 || y < 220) h.classList.remove("is-hidden");
      lastY = y;
    }, { passive: true });

    if (isHome) {
      var trust = d.createElement("div");
      trust.className = "v2-trust";
      trust.innerHTML = '<div class="v2-trust-in v2-dark">' + [
        [ICON.shield, L("100% Original", "أصلي 100%")], [ICON.tag, L("Best Prices", "أفضل الأسعار")],
        [ICON.cash, L("Cash on Delivery", "الدفع عند الاستلام")], [ICON.truck, L("Fast Delivery", "توصيل سريع")]
      ].map(function (t) { return '<div class="v2-trust-item">' + t[0] + "<span>" + t[1] + "</span></div>"; }).join("") + "</div>";
      h.insertAdjacentElement("afterend", trust);
    }
    var footer = d.querySelector("body > footer");
    if (footer) footer.classList.add("v2-dark");
  }

  /* homepage order like emarati: hero → brands → best sellers → new arrivals → collections → men → women */
  function arrangeHome() {
    if (!isHome) return;
    var ids = ["brandsSection", "bestSellerSection", "newArrivalsSection", "collectionsSection", "perfumesSection", "womensPerfumesSection"];
    var hero = d.querySelector("body > section.hero") || d.querySelector(".v2-trust");
    if (!hero) return;
    var banner = d.createElement("section");
    banner.className = "v2-hero";
    banner.innerHTML = '<div class="v2-hero-in v2-dark"><div class="v2-hero-copy"><small>' + L("Ova Perfume · Signature collection", "أوفا للعطور · المجموعة المميزة") + '</small><h1>' + L("Scents that<br>stay with you", "عطور<br>تفضل معاك") + '</h1><div class="v2-hero-btns"><a href="all-perfume.html">' + L("Shop all", "تسوق الكل") + '</a><a href="best-seller-featured.html">' + L("Best sellers", "الأكثر مبيعًا") + '</a></div></div><div class="v2-hero-media"><img src="images/site-assets/nude-coral-diamond.webp" alt="" fetchpriority="high"></div></div>';
    (d.querySelector(".v2-trust") || hero).insertAdjacentElement("afterend", banner);
    hero = banner;
    var anchor = hero;
    ids.forEach(function (id) {
      var s = d.getElementById(id);
      if (s && s.parentNode === d.body) { anchor.insertAdjacentElement("afterend", s); anchor = s; }
    });
    // "View all" on section heads
    var targets = { bestSellerSection: "best-seller-featured.html", newArrivalsSection: "all-perfume.html", brandsSection: "brand.html", perfumesSection: "men.html", womensPerfumesSection: "women.html" };
    Object.keys(targets).forEach(function (id) {
      var s = d.getElementById(id);
      var t = s && s.querySelector("h2");
      if (!t || t.parentNode.querySelector(".v2-viewall")) return;
      var a = d.createElement("a");
      a.className = "v2-viewall";
      a.href = targets[id];
      a.textContent = L("View all", "عرض الكل");
      t.insertAdjacentElement("afterend", a);
      t.parentNode.classList.add("v2-head-host");
    });
  }

  /* ---------------- buttons (sn2 armament) ---------------- */
  var BTN = "button, .shop-all-btn, a.btn, a[class*='-btn'], .checkout-btn, .submit-btn";
  var SKIP = ".lxb-skip, .v2-ico, .lx-slot, .lx-pick, .lx-slot-x, .lx-sheet-x, .lx-wish, .lx-zoom, .closeModal, .close-modal, .qty-controls button, .modal-thumbs *, [aria-label='Close']";
  var PRIMARY = /add|cart|checkout|buy|order|continue to|submit|subscribe|أضف|اضف|السلة|اشتري|اشترِ|اطلب|إتمام|اتمام|تأكيد|ادفع/i;
  function btn(el) {
    if (el.__v2 || el.matches(SKIP) || el.closest(SKIP)) return;
    var text = (el.textContent || "").trim();
    if (text.length < 2) return;
    if (el.querySelector("svg") && text.length < 2) return;
    el.__v2 = true;
    el.classList.add("v2-btn", (PRIMARY.test(text) && el.id !== "modalBuyNowBtn") || el.id === "modalAddBtn" ? (el.id === "modalBuyNowBtn" ? "v2-btn--outline" : "v2-btn--filled") : "v2-btn--outline");
  }
  function buttons(root) { (root.querySelectorAll ? root : d).querySelectorAll(BTN).forEach(btn); }

  /* ---------------- motion (GSAP + ScrollTrigger + Lenis) ---------------- */
  function load(src) { return new Promise(function (ok, no) { var s = d.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; d.head.appendChild(s); }); }
  function motion() {
    if (reduce) return;
    load("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js")
      .then(function () { return load("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"); })
      .then(function () { return fine ? load("https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js") : null; })
      .then(function () {
        var gsap = window.gsap, ST = window.ScrollTrigger;
        if (!gsap || !ST) return;
        gsap.registerPlugin(ST);
        if (window.Lenis && fine) {
          var lenis = new window.Lenis({ duration: 1.5, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, wheelMultiplier: 0.85 });
          window.ovaLenis = lenis;
          lenis.on("scroll", ST.update);
          gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
          gsap.ticker.lagSmoothing(0);
          new MutationObserver(function () {
            var lock = html.classList.contains("lx-lock") || html.classList.contains("v2-intro-on") || d.querySelector(".side-panel.is-open, #cart.open, #cart.active, .lx-sheet.is-open, .v2-nav.is-open");
            lock ? lenis.stop() : lenis.start();
          }).observe(d.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
        }
        var run = function (root) {
          // image reveal: clip from bottom + settle scale (flyward / haven)
          root.querySelectorAll(":is(.product-card,.br-card) img:not(.lx-card-alt), section.hero img, .collections-editorial img, .lx-notes-media img").forEach(function (img) {
            if (img.__v2) return; img.__v2 = true;
            gsap.fromTo(img, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.25 }, { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.6, ease: "power4.out", clearProps: "clipPath,transform", scrollTrigger: { trigger: img, start: "top 92%", once: true } });
          });
          // heading line reveal
          root.querySelectorAll("section h2, .v2-title, #productDetailPage .lx-h h2").forEach(function (h) {
            if (h.__v2 || !h.textContent.trim()) return; h.__v2 = true;
            gsap.from(h, { yPercent: 110, autoAlpha: 0, duration: 1.4, ease: "power4.out", scrollTrigger: { trigger: h, start: "top 90%", once: true } });
          });
          // cards rise in sequence
          root.querySelectorAll(".product-grid, .products-grid, .product-related-grid, .lx-rev-list, .lx-stats").forEach(function (g) {
            if (g.__v2 || !g.children.length) return; g.__v2 = true;
            gsap.from(g.children, { y: 60, autoAlpha: 0, duration: 1.3, stagger: 0.09, ease: "power4.out", clearProps: "all", scrollTrigger: { trigger: g, start: "top 88%", once: true } });
          });
          // slow parallax on big imagery
          root.querySelectorAll(".lx-band-bg img, section.hero img").forEach(function (img) {
            if (img.__px) return; img.__px = true;
            gsap.to(img, { yPercent: 12, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top top", end: "bottom top", scrub: 1.2 } });
          });
        };
        var go = function () { run(d); ST.refresh(); };
        if (html.classList.contains("v2-intro-on")) d.addEventListener("v2:intro-done", go, { once: true }); else go();
        var t;
        new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { run(d); ST.refresh(); }, 300); }).observe(d.body, { childList: true, subtree: true });
      }).catch(function () {});
  }

  /* ---------------- boot ---------------- */
  function boot() {
    intro();
    header();
    arrangeHome();
    buttons(d);
    var t;
    new MutationObserver(function (ms) {
      clearTimeout(t);
      t = setTimeout(function () { buttons(d); }, 80);
    }).observe(d.body, { childList: true, subtree: true });
    motion();
    // remove the AI assistant if any script still injects it
    d.querySelectorAll('a[href*="ova-ai"]').forEach(function (a) { a.remove(); });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", boot); else boot();
})();
