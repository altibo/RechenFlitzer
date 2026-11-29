/* RechenFlitzer – Offline-Cache */
var V = 'rf-v4';
var FILES = ['./', 'index.html', 'css/style.css', 'js/doodle.js', 'js/audio.js', 'js/recognizer.js', 'js/questions.js', 'js/auto.js', 'js/games/core.js', 'js/games/dach.js', 'js/games/rennen.js', 'js/games/schleuder.js', 'js/games/gleiter.js', 'js/games/blasen.js', 'js/games/graben.js', 'js/games/apfel.js', 'js/games/monster.js', 'js/games/bruecke.js', 'js/games/piraten.js', 'js/games/sterne.js', 'js/games/angeln.js', 'js/games/bowling.js', 'js/games/asteroiden.js', 'js/games/dino.js', 'js/games/ski.js', 'js/games/zug.js', 'js/games/rakete.js', 'js/games/schneeball.js', 'js/games/klettern.js', 'js/pad.js', 'js/app.js',
  'model/digits.json', 'model/digits.bin', 'fonts/Fredoka-SemiBold.ttf', 'fonts/PatrickHand-Regular.ttf', 'music/sonnenschein.m4a', 'music/wolkenreise.m4a', 'music/piratenhafen.m4a', 'music/weltraum.m4a', 'music/froschteich.m4a', 'music/winterzauber.m4a', 'music/werkstatt.m4a', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // Netz zuerst (immer neueste Version), Cache nur offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r && r.ok && new URL(e.request.url).origin === location.origin) { var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
