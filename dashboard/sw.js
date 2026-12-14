// OVA dashboard: wakes the phone or laptop with a new-order alert, even when the dashboard is closed.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { title: "New order · OVA", body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    open.forEach((c) => c.postMessage({ type: "order", ...d }));
    await self.registration.showNotification(d.title || "New order · OVA", {
      body: d.body || "Someone just placed an order",
      icon: "/dashboard/icon-192.png",
      badge: "/dashboard/icon-192.png",
      tag: `order-${d.id || Date.now()}`,
      renotify: true,
      requireInteraction: true, // stays on screen until you tap it
      vibrate: [500, 200, 500, 200, 500, 200, 900],
      data: { url: d.url || "/dashboard/#orders" },
    });
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "/dashboard/#orders";
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const tab = open.find((c) => c.url.includes("/dashboard"));
    if (tab) { await tab.focus(); return tab.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
