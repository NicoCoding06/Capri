/* Capri: service worker.
   - Notifiche push.
   - Apertura anche senza rete: il sito si scarica sempre aggiornato (rete prima) e,
     se la connessione manca, si apre l'ultima versione salvata. I dati non vengono mai salvati qui. */
var CACHE = 'capri-shell-v2';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('capri-shell-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var same = u.origin === self.location.origin;
  var cdn = u.hostname === 'cdn.jsdelivr.net';
  if (!same && !cdn) return;
  // Capri Server: dati, allegati, musica e aggiornamenti in tempo reale non passano mai dalla cache
  if (same && /^\/(api|musica-api|cal|rest)\//.test(u.pathname)) return;
  // 16 dic: rete prima, ma senza aspettare all'infinito. Se la rete non risponde entro 2,5 s (pagina) o 4 s (resto) e c'è una copia
  // salvata, apro subito quella: con un collegamento lento Capri parte lo stesso. La rete intanto finisce e aggiorna la copia.
  var net = fetch(r).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(r, copy); }).catch(function () {});
    }
    return res;
  });
  var saved = function () {
    return caches.match(r, { ignoreSearch: same }).then(function (m) {
      if (m) return m;
      if (r.mode === 'navigate') return caches.match(self.registration.scope);
      return undefined;
    });
  };
  e.respondWith(new Promise(function (ok) {
    var done = false, fin = function (x) { if (!done) { done = true; ok(x); } };
    var t = setTimeout(function () { saved().then(function (m) { if (m) fin(m); }); }, r.mode === 'navigate' ? 2500 : 4000);
    net.then(function (res) { clearTimeout(t); fin(res); }, function () {
      clearTimeout(t); saved().then(function (m) { fin(m || Response.error()); });
    });
  }));
  e.waitUntil(net.then(function () {}, function () {}));
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'Capri', body: e.data ? e.data.text() : '' }; }
  var title = d.title || 'Capri';
  var opts = {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'badge-96.png',
    tag: d.tag || 'capri',
    renotify: true,
    timestamp: Date.now(),
    data: { url: d.url || './#oggi' }
  };
  var jobs = [self.registration.showNotification(title, opts)];
  if (typeof d.badge === 'number' && self.navigator && self.navigator.setAppBadge) {
    jobs.push((d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(function () {}));
  }
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf(self.registration.scope) === 0) {
        if (c.navigate) c.navigate(url).catch(function () {});
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
