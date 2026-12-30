/* 新埔家 Service Worker —— 自動更新版（照 321 App 規格）
   ‧ VER 每次發佈都不同（用 bump.py 更新）→ 瀏覽器發現 sw.js 位元組改變就安裝新 SW
   ‧ install：skipWaiting；預載用 cache:'reload' 繞過 GitHub Pages 約 10 分鐘的 HTTP 快取
   ‧ activate：只刪自己（xinpu- 開頭）的舊快取、clients.claim，通知所有頁面；背景中的舊頁面直接換成新版
   ‧ fetch：HTML／JS／CSS／JSON 網路優先（no-cache），離線才用快取；圖片快取優先 */
var VER = '1.20261230.1545-hub1230-td1230-gp1230';
var V = 'xinpu-' + VER;
var SHELL = ['./', './index.html', './eco321.js', './manifest.webmanifest', './css/app.css', './js/config.js', './js/data.js', './js/app.js', './content.json', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './img/cover.jpg'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (r && r.ok) { return c.put(u, r); } })['catch'](function () {}); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('xinpu-') === 0 && k !== V; }).map(function (k) { return caches['delete'](k); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  }).then(function (cs) {
    cs.forEach(function (c) {
      try { c.postMessage({ t: 'sw-updated', v: VER }); } catch (x) {}
      if (c.visibilityState === 'hidden' && c.navigate) { try { c.navigate(c.url); } catch (x) {} }
    });
  }));
});
self.addEventListener('message', function (e) { if (e.data === 'skip') { self.skipWaiting(); } });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') { return; }
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) { return; }
  var p = u.pathname;
  if (/version\.json$/.test(p)) {
    e.respondWith(fetch(p + '?t=' + Date.now(), { cache: 'no-store' })['catch'](function () { return new Response('{}', { headers: { 'Content-Type': 'application/json' } }); }));
    return;
  }
  var nav = r.mode === 'navigate' || /\.html$/.test(p) || /\/$/.test(p);
  var key = nav ? './index.html' : (/\.(json|js|css|webmanifest)$/.test(p) ? u.origin + p : r);
  if (nav || /\.(json|js|css|webmanifest)$/.test(p)) {
    e.respondWith(fetch(nav ? u.origin + p + u.search : r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (resp) {
      if (resp && resp.ok) { var cp = resp.clone(); caches.open(V).then(function (c) { c.put(key, cp); }); }
      return resp;
    })['catch'](function () {
      return caches.match(key).then(function (h) { return h || caches.match(r, { ignoreSearch: true }).then(function (h2) { return h2 || caches.match('./index.html'); }); });
    }));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (h) {
    return h || fetch(r).then(function (resp) { if (resp && resp.ok) { var cp = resp.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return resp; });
  }));
});
