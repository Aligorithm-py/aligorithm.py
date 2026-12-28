/* VYRON bildirimleri. İçerik bilgisayarda şifrelenir, yalnız bu telefonda açılır. */
const KUTU = "vyron-arama";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch (_) { }
  e.waitUntil((async () => {
    // iOS bazen bildirimin adresi yerine ana sayfayı açar: son arama saklanır, sayfa oradan okur
    if (d.u || d.c) { const k = await caches.open(KUTU); await k.put("son", new Response(JSON.stringify({ u: d.u, c: d.c, at: Date.now() }))); }
    await self.registration.showNotification(d.b || "VYRON seni arıyor", { body: d.m || "Konuşmak için dokun.", icon: "ikon.png", tag: "vyron", data: d });
    for (const c of await self.clients.matchAll({ type: "window" })) c.postMessage("arama");
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (l.length) { l[0].postMessage("arama"); return l[0].focus(); }
    return self.clients.openWindow("./");
  })());
});
