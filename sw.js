/* SNSKAZOKU Learning: keeps every app on the device so it plays without internet.
   Uses the internet copy when it can (so updates show up), and the saved copy when offline. */
const VERSION = 'snskazoku-learning-e7a7b19c3e';
const FILES = ["./", "index.html", "grade5-mock-exams.html", "multiplication-training.html", "khatam.html", "qmh-old-madina.woff2", "mushaf/1.json", "mushaf/2.json", "mushaf/3.json", "mushaf/4.json", "mushaf/5.json", "mushaf/6.json", "mushaf/7.json", "mushaf/8.json", "mushaf/9.json", "mushaf/10.json", "mushaf/11.json", "mushaf/12.json", "mushaf/13.json", "mushaf/14.json", "mushaf/15.json", "mushaf/16.json", "mushaf/17.json", "mushaf/18.json", "mushaf/19.json", "mushaf/20.json", "mushaf/21.json", "mushaf/22.json", "mushaf/23.json", "mushaf/24.json", "mushaf/25.json", "mushaf/26.json", "mushaf/27.json", "mushaf/28.json", "mushaf/29.json", "mushaf/30.json", "mushaf/31.json", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('snskazoku-learning-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(fromNetworkOrSaved(req));
});

async function fromNetworkOrSaved(req) {
  const cache = await caches.open(VERSION);
  // always ask GitHub for the newest copy (skip the browser's 10-minute memory)
  const network = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  });
  network.catch(() => {});  // handled below; avoids noisy warnings when offline
  try {
    // a slow connection shouldn't keep anyone waiting: after 3.5 s use the saved copy
    return await Promise.race([network, new Promise((_, fail) => setTimeout(() => fail(new Error('slow')), 3500))]);
  } catch (err) {
    const saved = (await cache.match(req, { ignoreSearch: true })) ||
                  (req.mode === 'navigate' ? await cache.match('./') : undefined);
    return saved || network;
  }
}
