# sha3rawy PDF — release notes

## v119 — 2026-12-12 (first batched release)

Published state of the live links:
- https://sha3rawy-pdf.pages.dev/
- https://mahmoudelshaarawy004-sketch.github.io/sha3rawy-pdf/

### What changed (for the user)
- زر «ممحاة» في الشريط تحت: مسحة واحدة توصّلك للممحاة، ومعاها 3 أحجام.
- شلت زر «ترجمة» المستقل من الشريط زي ما طلبت؛ الترجمة بقت بضغطة على الكلمة من شريط التحديد.
- شريط الأدوات بقى مرتّب وواسع على شاشة 360.
- رقم النسخة (v119) مابقاش يغطي أزرار «المزيد».

### What is in this release (technical)
- ink-plus.js: eraser button `#ipErase` in the toolbar slot freed by `#trxPage` (hidden); toolbar buttons 48px, colour/size carets 22px pills 6px apart; eraser size dots capped at 28px; ink bar (colour/undo/eraser/clear/OCR) shows while a tool is armed and sits above the bottom toolbar.
- update-prompt.js: version chip z-index 60 (below `#uiSheet` at 70); update bar with one-tap reload.
- sha3rawy-sw.js: CACHE `sha3rawy-study-v119`.

### Carried in from the audit batch (v103–v118)
flat merged highlight, light highlight colour, stroke-level continuous erase, rAF ink pipeline, colour palette from carets, two-finger pan while drawing, scrub rail on the right with a fading counter, exact-character touch selection (completes on touchend/pointercancel), pinch keeps its scale during commit, «حفظ PPTX» export in the page editor, version chip + update bar.

## How to publish a batch
1. Work in the working copy: `/downloads/work` (a full copy of the repo; `translate-fix.js` was fetched to complete it).
2. Verify locally, no deploy needed:
   `cd /downloads/work && (python3 -m http.server 8099 >/tmp/srv.log 2>&1 &) ; sleep 2 ; cd /tmp/harness && node <harness> ; pkill -f "http.server 8099"`
   Harnesses point at `http://127.0.0.1:8099/sha3rawy-4.0.html` (`/tmp/harness`: tbshot.mjs, tbshot390.mjs, chipshot.mjs, selpopup.mjs, live119.mjs, touchperf.mjs, railtest.mjs, pptxexp.mjs, audit360.mjs).
3. Bump together: `sha3rawy-sw.js` `CACHE = 'sha3rawy-study-vNNN'` and `update-prompt.js` `PAGE_VERSION = NNN`.
4. Deploy with the helpers: `bash /tmp/fix1.sh <file> /downloads/work/<file> "<commit message>" "<marker that must appear>"` for existing files, `/tmp/fix2.sh` for new ones (they need a cloud-browser lease; `sed -i "s/^L=.*$/L=<lease>/" /tmp/fix1.sh /tmp/fix2.sh`). GitHub login lives on browser config **config-h**; other configs are signed out and every edit fails with FAIL.
5. Verify hashes against `https://api.github.com/repos/mahmoudelshaarawy004-sketch/sha3rawy-pdf/contents/<file>` (raw.githubusercontent can be stale), then the live page with `?v=NNN` at 360 and 390.
6. Report to main: version, changelog in his words, what is still open.

## Open items
- read-aloud: cannot be judged in headless Chrome (no TTS voices) — needs one check on a real phone.
- home-screen redesign: mockups sent, waiting on his pick (do not change the live home design before that).
- one-finger swipe to turn pages: rejected (conflicts with the app's own gestures and the browser's edge-swipe navigation).
