const CACHE = 'sha3rawy-study-v162';
const SHELL = './sha3rawy-4.0.html';
const PRECACHE = [
  './',
  './index.html',
  SHELL,
  './sha3rawy.webmanifest',
  './sha3rawy-icon.png',
  './sha3rawy-icon-192.png',
  './sha3rawy-icon-512.png',
  './sha3rawy-icon-maskable-512.png',
  './sha3rawy-3-rc1.html',
  './file-guard.js',
  './open-with.js',
  './resume-offset.js',
  './pagejump-retry.js',
  './word-pick.js',
  './ai-chat.js',
  './NotoNaskhArabic-Regular.ttf',
  './pptx-to-pdf.js',
  './translate-fix.js',
  './pptx-slides.js',
  './annotations.js',
  './read-aloud.js',
  './page-organise.js',
  './sign.js',
  './photo-to-pdf.js',
  './library-search.js',
  './marks-list.js',
  './page-image.js',
  './find-all.js',
  './review-plus.js',
  './terms-edit.js',
  './library-marked.js',
  './badge-jump.js',
  './mark-jump.js',
  './library-when.js',
  './install-app.js',
  './page-edit.js',
  './select-translate.js',
  './selection-bar.js',
  './page-scrubber.js',
  './ink-plus.js',
  './update-prompt.js',
  './continue-reading.js',
  './folders.js',
  './compress.js',
  './ocr.js',
  './page-end-fix.js',
  './text-sheet.js',
  './thumbs.js',
  './tool-chip.js',
  './frame-meter.js',
  './confirm-sheet.js',
  './theme.css',
  './ui.js',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(PRECACHE.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !['cdn.jsdelivr.net', 'unpkg.com'].includes(url.hostname)) return;
  event.respondWith((async () => {
    let cache = null;
    try { cache = await caches.open(CACHE); } catch (e) {}
    let response;
    try {
      response = await fetch(event.request);
    } catch (err) {
      if (cache) {
        const hit = await cache.match(event.request, {ignoreSearch: sameOrigin});
        if (hit) return hit;
        if (event.request.mode === 'navigate') {
          const shell = await cache.match(SHELL);
          if (shell) return shell;
        }
      }
      throw err;
    }
    // تخزين النسخة best-effort: لو الذاكرة مليانة، الفشل هنا مايكسرش الرد نفسه.
    if (cache && (response.ok || response.type === 'opaque')) {
      try { await cache.put(event.request, response.clone()); } catch (e) {}
    }
    return response;
  })());
});
