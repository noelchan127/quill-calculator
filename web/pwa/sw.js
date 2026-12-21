/* Quill Calculator website: offline support. Copyright (C) 2026 Noel Chan. SPDX-License-Identifier: GPL-3.0-or-later
   Only the website registers this (never the apps or the offline file). The whole calculator is one page, so this
   keeps a copy of that page and the icons. The page is fetched fresh whenever the network answers within a few
   seconds, so a new release shows up on the next visit; otherwise the saved copy is used. The icons and manifest
   come from the saved copy and are refreshed in the background. Nothing else is sent. */
'use strict';
const CACHE = 'quill-site-v2';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* The worker is kept alive until the saved copy has been updated (waitUntil is given a promise up front, because it
   has to be called while the fetch event is being handled). */
function keepAlive(e) {
  let done; e.waitUntil(new Promise(r => { done = r; }));
  return p => Promise.resolve(p).catch(() => {}).then(() => done());
}

/* Pages: network first with a time limit, then the saved copy. */
function fresh(e, key) {
  const finish = keepAlive(e);
  return new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(key, { ignoreSearch: true }).then(r => { if (!done && r) { done = true; resolve(r); } return r; });
    const timer = setTimeout(fallback, 4000);
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        finish(caches.open(CACHE).then(c => c.put(key, copy)));
        if (!done) { done = true; clearTimeout(timer); resolve(res); }
      } else throw new Error('bad response');
    }).catch(() => { clearTimeout(timer); finish(); fallback().then(r => { if (!done) { done = true; resolve(r || Response.error()); } }); });
  });
}

/* Manifest and icons: the saved copy straight away, refreshed in the background so a changed icon arrives later. */
function saved(e) {
  const finish = keepAlive(e);
  const update = fetch(e.request).then(res => { if (res && res.ok) { const copy = res.clone(); finish(caches.open(CACHE).then(c => c.put(e.request.url.split('?')[0], copy))); } else finish(); return res; })
    .catch(() => { finish(); return null; });
  return caches.match(e.request, { ignoreSearch: true }).then(r => r || update.then(res => res || Response.error()));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(fresh(e, './')); return; }
  e.respondWith(saved(e));
});
