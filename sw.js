/* Capri: service worker.
   - Notifiche push.
   - Apertura anche senza rete: il sito si scarica sempre aggiornato (rete prima) e,
     se la connessione manca, si apre l'ultima versione salvata. I dati non vengono mai salvati qui (stanno in IndexedDB, vedi app.js: snap e uns). */
var CACHE = 'capri-shell-v2';

// 21 dic, offline vero: all'installazione (anche dopo un aggiornamento) salvo subito la pagina e i file che servono per partire senza rete.
// La cache ha sempre lo stesso nome: la copia vecchia resta finché quella nuova non la sostituisce, così il primo avvio offline dopo un
// aggiornamento trova comunque una pagina. Ogni file è facoltativo (config.js su GitHub Pages può mancare): un errore non blocca l'installazione.
var PRE = ['./', 'index.html', 'config.js', 'capri-local.js', 'digest.js', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png', 'vendor/supabase.js', 'vendor/caratteri/DMSans.woff2',
  'vendor/caratteri/ArchivoNarrow.woff2', 'vendor/caratteri/Michroma.woff2', 'vendor/caratteri/Shippori.woff2', 'vendor/caratteri/Righteous.woff2', 'vendor/caratteri/Lexend.woff2',
  'vendor/caratteri/PlexSans-400.woff2', 'vendor/caratteri/PlexSans-500.woff2', 'vendor/caratteri/PlexSans-600.woff2'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRE.map(function (p) {
      var u = new URL(p, self.registration.scope).href;
      return fetch(new Request(u, { cache: 'reload', credentials: 'same-origin' })).then(function (res) {
        if (res && res.ok && !res.redirected) return c.put(u, res);
      }).catch(function () {});
    }));
  }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('capri-shell-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// 21 dic: «Condividi su Capri» (share_target dell'app installata, Android/PC). Ciò che arriva resta qui solo finché la pagina
// lo legge (cache «capri-condividi», poi cancellata) e non va al server: il salvataggio lo fa la pagina, con la sessione e X-Capri.
var SHARE = 'capri-condividi';
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'POST') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname !== new URL('condividi', self.registration.scope).pathname) return;
  e.respondWith(r.formData().then(function (fd) {
    var cut = function (x, n) { return String(x == null ? '' : x).slice(0, n); };
    var files = fd.getAll('file').filter(function (f) { return f && typeof f === 'object' && /^image\//.test(f.type || '') && f.size <= 50 * 1048576; }).slice(0, 10);
    var meta = { title: cut(fd.get('title'), 300), text: cut(fd.get('text'), 5000), url: cut(fd.get('url'), 2000), at: Date.now(),
      files: files.map(function (f) { return { name: cut(f.name, 120), type: f.type }; }) };
    return caches.delete(SHARE).then(function () { return caches.open(SHARE); }).then(function (c) {
      return Promise.all([c.put('meta', new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }))].concat(files.map(function (f, i) {
        return c.put('f/' + i, new Response(f, { headers: { 'Content-Type': f.type } }));
      })));
    });
  }).catch(function () {}).then(function () { return Response.redirect(new URL('./#condividi', self.registration.scope).href, 303); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var same = u.origin === self.location.origin;
  var cdn = u.hostname === 'cdn.jsdelivr.net';
  if (!same && !cdn) return;
  // Capri Server: dati, allegati, musica e aggiornamenti in tempo reale non passano mai dalla cache
  if (same && /^\/((api|musica-api|cal|rest)\/|giochi|festa)/.test(u.pathname)) return;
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
      if (r.mode === 'navigate') return caches.match(self.registration.scope).then(function (x) { return x || caches.match(new URL('index.html', self.registration.scope).href); });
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
    data: { url: d.url || './#oggi', tk: d.tk || null, title: title }
  };
  // 23 dic: pulsanti (Android, PC). Safari su iPhone non li mostra: lì il tocco apre la scheda con le stesse azioni (#avviso/…)
  if (Array.isArray(d.actions) && d.actions.length) opts.actions = d.actions.slice(0, 2);
  var jobs = [self.registration.showNotification(title, opts)];
  if (typeof d.badge === 'number' && self.navigator && self.navigator.setAppBadge) {
    jobs.push((d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(function () {}));
  }
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var nd = e.notification.data || {};
  if (e.action && nd.tk) {
    var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 15000);
    e.waitUntil(fetch(new URL('api/ticket-azione', self.registration.scope).href, { method: 'POST', credentials: 'same-origin', signal: ac.signal,
      headers: { 'Content-Type': 'application/json', 'X-Capri': '1' }, body: JSON.stringify({ id: nd.tk.id, due: nd.tk.due, a: e.action }) })
      .then(function (r) { clearTimeout(tm); if (!r.ok) throw new Error('http ' + r.status); })
      .catch(function () { // tablet irraggiungibile o sessione scaduta: non far finta di niente
        return self.registration.showNotification('Non salvato: ' + (nd.title || 'ticket'), { body: 'Capri non ha risposto. Tocca per riprovare dalla pagina.', icon: 'icon-192.png', badge: 'badge-96.png', tag: e.notification.tag, renotify: true, data: { url: nd.url } });
      }));
    return;
  }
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
