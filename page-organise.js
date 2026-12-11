/* تنظيم الصفحات: حذف / ترتيب / تدوير / دمج ملف تاني، وبعدين حفظ نسخة جديدة.
   ملف منفصل عشان التطبيق يفضل خفيف. بيستخدم pdf-lib من CDN وقت الحفظ بس. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  let plan = [];          // [{src, index, rot}]
  let sources = [];       // [{bytes, doc}]  doc = pdf.js document for thumbnails
  let busy = false;

  /* ---------- قاعدة البيانات بتاعة التطبيق ---------- */
  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function currentRecord() {
    const name = (($('title') && $('title').textContent) || '').trim();
    if (!name) return null;
    const db = await openDB();
    const all = await new Promise((res, rej) => {
      const rq = db.transaction('pdf', 'readonly').objectStore('pdf').getAll();
      rq.onsuccess = () => res(rq.result || []);
      rq.onerror = () => rej(rq.error);
    });
    return all.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0] || null;
  }

  /* ---------- واجهة ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .readerhead{overflow-x:auto;scrollbar-width:none}
  .readerhead::-webkit-scrollbar{display:none}
  #poPanel{position:fixed;inset:0;z-index:80;background:var(--bg,#0f1720);display:flex;flex-direction:column;padding:8px;gap:8px;overflow:auto}
  #poPanel header{display:flex;align-items:center;gap:8px;font-weight:700}
  #poPanel header span{flex:1;text-align:center}
  #poGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;padding-bottom:70px}
  .poCell{position:relative;background:var(--surface,#182430);border-radius:8px;overflow:hidden;display:flex;flex-direction:column}
  .poCell canvas{width:100%;height:auto;display:block;background:#fff}
  .poCell .poNo{position:absolute;top:2px;left:4px;font-size:11px;background:#0009;color:#fff;border-radius:6px;padding:0 4px}
  .poCell .poCtl{display:flex;gap:2px;padding:2px}
  .poCell .poCtl button{flex:1;border:0;background:#ffffff14;color:inherit;font-size:12px;padding:3px 0;border-radius:5px}
  .poCell.gone{opacity:.35}
  #poBar{position:fixed;bottom:0;left:0;right:0;display:flex;gap:6px;padding:8px;background:var(--surface,#182430);border-top:1px solid #ffffff22}
  #poBar button{flex:1;padding:10px;border-radius:8px;border:0;font-weight:700}
  #poBar .primary{background:#39dcc3;color:#062a24}
  `;
  document.head.append(css);

  function cell(i) {
    const p = plan[i];
    const d = document.createElement('div');
    d.className = 'poCell' + (p.gone ? ' gone' : '');
    const c = document.createElement('canvas');
    c.width = 120; c.height = 90;
    d.append(c);
    const no = document.createElement('span');
    no.className = 'poNo'; no.textContent = String(i + 1);
    d.append(no);
    const ctl = document.createElement('div');
    ctl.className = 'poCtl';
    const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; return b; };
    ctl.append(
      mk('↺', 'لف 90°', () => { p.rot = (p.rot + 270) % 360; draw(i, c); }),
      mk('↻', 'لف 90°', () => { p.rot = (p.rot + 90) % 360; draw(i, c); }),
      mk('←', 'قدّم', () => move(i, -1)),
      mk('→', 'أخّر', () => move(i, 1)),
      mk(p.gone ? '↺حذف' : '✕', p.gone ? 'رجّع الصفحة' : 'احذف الصفحة', () => { p.gone = !p.gone; d.classList.toggle('gone', !!p.gone); })
    );
    d.append(ctl);
    draw(i, c);
    return d;
  }

  function draw(i, canvas) {
    const p = plan[i];
    const src = sources[p.src];
    if (!src) return;
    const ctx = canvas.getContext('2d');
    src.doc.getPage(p.index + 1).then(pg => {
      const base = pg.getViewport({scale: 1});
      const v = pg.getViewport({scale: Math.min(120 / base.width, 90 / base.height)});
      canvas.width = Math.round(v.width); canvas.height = Math.round(v.height);
      canvas.style.transform = p.rot ? 'rotate(' + p.rot + 'deg)' : '';
      return pg.render({canvasContext: canvas.getContext('2d'), viewport: v}).promise;
    }).catch(() => {});
  }

  function move(i, delta) {
    const j = i + delta;
    if (j < 0 || j >= plan.length) return;
    const t = plan[i]; plan[i] = plan[j]; plan[j] = t;
    paint();
  }

  function paint() {
    const g = $('poGrid');
    if (!g) return;
    g.replaceChildren();
    plan.forEach((p, i) => g.append(cell(i)));
  }

  function close() {
    const el = $('poPanel');
    if (el) el.remove();
    plan = []; sources = [];
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = res;
      s.onerror = () => rej(new Error('محتاج نت أول مرة عشان أحفظ نسخة معدّلة'));
      document.head.append(s);
    });
    if (!window.PDFLib) throw new Error('مش قادر أحمّل أداة الحفظ');
    return window.PDFLib;
  }

  async function apply() {
    if (busy) return;
    const keep = plan.filter(p => !p.gone);
    if (!keep.length) { say('لازم تسيب صفحة واحدة على الأقل'); return; }
    busy = true;
    say('بحفظ النسخة الجديدة…');
    try {
      const { PDFDocument, degrees } = await loadLib();
      const out = await PDFDocument.create();
      const parsed = new Map();
      for (const p of keep) {
        if (!parsed.has(p.src)) parsed.set(p.src, await PDFDocument.load(sources[p.src].bytes.slice(0)));
        const srcDoc = parsed.get(p.src);
        const [page] = await out.copyPages(srcDoc, [p.index]);
        const orig = page.getRotation().angle || 0;
        if (p.rot) page.setRotation(degrees((orig + p.rot) % 360));
        out.addPage(page);
      }
      const bytes = await out.save();
      const old = (($('title') && $('title').textContent) || 'file.pdf').replace(/\.pdf$/i, '');
      const f = new File([bytes], old + '-منظم.pdf', { type: 'application/pdf' });
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      close();
      input.dispatchEvent(new Event('change', { bubbles: true }));
      say('اتحفظت نسخة جديدة: ' + f.name);
    } catch (e) {
      say('مش قادر أحفظ: ' + e.message);
    } finally { busy = false; }
  }

  async function addFile(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const src = sources.length;
    const doc = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
    sources.push({ bytes: buf, doc });
    for (let i = 0; i < doc.numPages; i++) plan.push({ src, index: i, rot: 0 });
    paint();
  }

  async function openPanel() {
    if ($('poPanel')) return;
    const title = (($('title') && $('title').textContent) || '').trim();
    if (/\.pptx$/i.test(title)) { say('تنظيم الصفحات بيشتغل على ملفات PDF'); return; }
    const rec = await currentRecord();
    if (!rec || !rec.data) { say('افتح ملف PDF الأول'); return; }
    const bytes = new Uint8Array(rec.data);
    sources = [{ bytes, doc: await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise }];
    plan = Array.from({ length: sources[0].doc.numPages }, (_, i) => ({ src: 0, index: i, rot: 0 }));

    const panel = document.createElement('div');
    panel.id = 'poPanel';
    panel.innerHTML = '<header><button type="button" id="poClose">✕</button><span>تنظيم الصفحات</span><button type="button" id="poMerge">+ دمج ملف</button></header><div id="poGrid"></div><div id="poBar"><button type="button" id="poCancel">إلغاء</button><button type="button" class="primary" id="poApply">حفظ نسخة جديدة</button></div>';
    document.body.append(panel);
    $('poClose').onclick = close;
    $('poCancel').onclick = close;
    $('poApply').onclick = apply;
    $('poMerge').onclick = () => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/pdf,.pdf';
      inp.multiple = true;
      inp.onchange = async () => {
        for (const f of inp.files) { try { await addFile(f); } catch (e) { say('ملف مش مقروء: ' + f.name); } }
      };
      inp.click();
    };
    paint();
  }

  function mount() {
    const head = document.querySelector('.readerhead');
    if (!head || $('poBtn')) return;
    const b = document.createElement('button');
    b.id = 'poBtn';
    b.type = 'button';
    b.title = 'تنظيم الصفحات';
    b.setAttribute('aria-label', 'تنظيم الصفحات');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="14" y="15" width="7" height="5" rx="1"/></svg>';
    b.onclick = openPanel;
    const anchor = $('focus') || null;
    head.insertBefore(b, anchor);
  }

  mount();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', mount);
  window.__sha3rawyOrganise = { open: openPanel, plan: () => plan };
})();
