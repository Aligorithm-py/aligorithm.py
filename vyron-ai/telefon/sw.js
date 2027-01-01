/* VYRON bildirimleri. İçerik bilgisayarda şifrelenir, yalnız bu telefonda açılır. */
const KUTU = "vyron-arama";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch (_) { }
  e.waitUntil((async () => {
    // iOS bazen bildirimin adresi yerine ana sayfayı açar: son arama saklanır, sayfa oradan okur
    if (d.u || d.c || d.y) { const k = await caches.open(KUTU); await k.put("son", new Response(JSON.stringify({ u: d.u, c: d.c, y: d.y, h: d.h, k: d.k, w: d.w, s: d.s, son: !!d.b, at: Date.now() }))); }
    // iOS aynı etiketli bildirimi sessizce yeniler: her çalışta eskisi kapatılır, yenisi yeniden öter ve titrer
    for (const n of await self.registration.getNotifications()) n.close();
    await self.registration.showNotification(d.b || "VYRON seni arıyor", { body: d.m || "Açmak için dokun.", icon: "ikon.png", tag: "vyron-" + Date.now(), renotify: true, data: d });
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
/* iOS bildirim adresini değiştirirse hemen yenisini al; bilgisayar bir sonraki açılışta öğrenir */
self.addEventListener("pushsubscriptionchange", (e) => e.waitUntil(self.registration.pushManager.subscribe(e.oldSubscription ? e.oldSubscription.options : { userVisibleOnly: true }).catch(() => { })));
