/* تصغير ملف PDF قبل ما يتبعت للجروب: بيعيد رسم كل صفحة كصورة JPEG
   بجودة أقل ويبني PDF جديد. الأصل ما بيتغيّرش. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const LEVELS = [
    {id: 'light', label: 'تصغير خفيف', note: 'أحسن جودة · أقل توفير', scale: 1.3, q: 0.72},
    {id: 'mid', label: 'تصغير متوسط', note: 'متوازن', scale: 1.0, q: 0.6},
    {id: 'max', label: 'تصغير قوي', note: 'أصغر حجم · جودة أقل', scale: 0.8, q: 0.45}
  ];

  const css = document.createElement('style');
  css.textContent = `
  #cpBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #cpPanel{position:fixed;inset:0;z-index:88;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #cpSheet{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #cpSheet h3{margin:2px 4px 4px;font-size:15px;font-weight:750;display:block;color:var(--ink)}
  #cpSheet .cpSub{font-size:12px;color:var(--muted);margin:0 4px 10px;display:block;line-height:1.5}
  #cpRow{display:flex;flex-direction:column;gap:8px}
  #cpRow button{width:100%;display:flex;align-items:center;gap:10px;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #cpRow button small{display:block;font-weight:600;font-size:11.5px;color:var(--muted);margin-top:2px}
  #cpRow button .cpT{flex:1}
  #cpClose{margin-top:10px;width:100%;border:0;border-radius:999px;padding:12px;background:var(--bg,#eef1f7);color:var(--ink);font-weight:750}
  `;
  document.head.append(css);

  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function all() {
    try {
      const d = await db();
      return await new Promise((res, rej) => {
        const tx = d.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) { return []; }
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = res;
      s.onerror = () => rej(new Error('مش قادر أحمّل محرّك الـPDF'));
      document.body.append(s);
    });
    return window.PDFLib;
  }

  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' ميجا';

  async function compress(rec, level) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('محرّك العرض مش جاهز');
    const {PDFDocument} = await loadLib();
    const buf = rec.data instanceof ArrayBuffer ? rec.data : new Uint8Array(rec.data).buffer;
    const src = await lib.getDocument({data: buf.slice(0)}).promise;
    const out = await PDFDocument.create();
    for (let i = 1; i <= src.numPages; i++) {
      say('بصغّر صفحة ' + i + ' من ' + src.numPages + '…');
      const page = await src.getPage(i);
      const base = page.getViewport({scale: 1});
      const vp = page.getViewport({scale: level.scale});
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(vp.width));
      c.height = Math.max(1, Math.round(vp.height));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({canvasContext: ctx, viewport: vp}).promise;
      const dataUrl = c.toDataURL('image/jpeg', level.q);
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const img = await out.embedJpg(bytes);
      const p = out.addPage([base.width, base.height]);
      p.drawImage(img, {x: 0, y: 0, width: base.width, height: base.height});
    }
    const bytes = await out.save();
    const name = rec.name.replace(/\.pdf$/i, '') + '-مضغوط.pdf';
    const file = new File([bytes], name, {type: 'application/pdf'});
    return {file, size: bytes.length};
  }

  async function run(level) {
    close();
    const name = (($('title') && $('title').textContent) || '').trim();
    const list = await all();
    const rec = list.find(f => f.name === name);
    if (!rec) { say('افتح الملف الأول'); return; }
    const before = (rec.data.byteLength || rec.data.length || 0);
    say('بجهّز التصغير…');
    try {
      const {file, size} = await compress(rec, level);
      if (size >= before) {
        say('الصيغة دي مش هتوفّر حجم (' + mb(before) + ' ← ' + mb(size) + ')؛ الأصل زي ما هو');
        return;
      }
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', {bubbles: true}));
      say('اتحفظ: ' + file.name + ' — من ' + mb(before) + ' لـ ' + mb(size));
   بجودة أقل ويبني PDF جديد. الأصل ما بيتغيّرش. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const LEVELS = [
    {id: 'light', label: 'تصغير خفيف', note: 'أحسن جودة · أقل توفير', scale: 1.3, q: 0.72},
    {id: 'mid', label: 'تصغير متوسط', note: 'متوازن', scale: 1.0, q: 0.6},
    {id: 'max', label: 'تصغير قوي', note: 'أصغر حجم · جودة أقل', scale: 0.8, q: 0.45}
  ];

  const css = document.createElement('style');
  css.textContent = `
  #cpBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #cpPanel{position:fixed;inset:0;z-index:88;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #cpSheet{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #cpSheet h3{margin:2px 4px 4px;font-size:15px;font-weight:750;display:block;color:var(--ink)}
  #cpSheet .cpSub{font-size:12px;color:var(--muted);margin:0 4px 10px;display:block;line-height:1.5}
  #cpRow{display:flex;flex-direction:column;gap:8px}
  #cpRow button{width:100%;display:flex;align-items:center;gap:10px;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #cpRow button small{display:block;font-weight:600;font-size:11.5px;color:var(--muted);margin-top:2px}
  #cpRow button .cpT{flex:1}
  #cpClose{margin-top:10px;width:100%;border:0;border-radius:999px;padding:12px;background:var(--bg,#eef1f7);color:var(--ink);font-weight:750}
  `;
  document.head.append(css);

  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function all() {
    try {
      const d = await db();
      return await new Promise((res, rej) => {
        const tx = d.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) { return []; }
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = res;
      s.onerror = () => rej(new Error('مش قادر أحمّل محرّك الـPDF'));
      document.body.append(s);
    });
    return window.PDFLib;
  }

  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' ميجا';

  async function compress(rec, level) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('محرّك العرض مش جاهز');
    const {PDFDocument} = await loadLib();
    const buf = rec.data instanceof ArrayBuffer ? rec.data : new Uint8Array(rec.data).buffer;
    const src = await lib.getDocument({data: buf.slice(0)}).promise;
    const out = await PDFDocument.create();
    for (let i = 1; i <= src.numPages; i++) {
      say('بصغّر صفحة ' + i + ' من ' + src.numPages + '…');
      const page = await src.getPage(i);
      const base = page.getViewport({scale: 1});
      const vp = page.getViewport({scale: level.scale});
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(vp.width));
      c.height = Math.max(1, Math.round(vp.height));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({canvasContext: ctx, viewport: vp}).promise;
      const dataUrl = c.toDataURL('image/jpeg', level.q);
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const img = await out.embedJpg(bytes);
      const p = out.addPage([base.width, base.height]);
      p.drawImage(img, {x: 0, y: 0, width: base.width, height: base.height});
    }
    const bytes = await out.save();
    const name = rec.name.replace(/\.pdf$/i, '') + '-مضغوط.pdf';
    const file = new File([bytes], name, {type: 'application/pdf'});
    return {file, size: bytes.length};
  }

  async function run(level) {
    close();
    const name = (($('title') && $('title').textContent) || '').trim();
    const list = await all();
    const rec = list.find(f => f.name === name);
    if (!rec) { say('افتح الملف الأول'); return; }
    const before = (rec.data.byteLength || rec.data.length || 0);
    say('بجهّز التصغير…');
    try {
      const {file, size} = await compress(rec, level);
      if (size >= before) {
        say('الصيغة دي مش هتوفّر حجم (' + mb(before) + ' ← ' + mb(size) + ')؛ الأصل زي ما هو');
        return;
      }
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(file);
   بجودة أقل ويبني PDF جديد. الأصل ما بيتغيّرش. */
(() => {
  const $ = id => document.getElementById(id);
  const CDN = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const LEVELS = [
    {id: 'light', label: 'تصغير خفيف', note: 'أحسن جودة · أقل توفير', scale: 1.3, q: 0.72},
    {id: 'mid', label: 'تصغير متوسط', note: 'متوازن', scale: 1.0, q: 0.6},
    {id: 'max', label: 'تصغير قوي', note: 'أصغر حجم · جودة أقل', scale: 0.8, q: 0.45}
  ];

  const css = document.createElement('style');
  css.textContent = `
  #cpBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #cpPanel{position:fixed;inset:0;z-index:88;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #cpSheet{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #cpSheet h3{margin:2px 4px 4px;font-size:15px;font-weight:750;display:block;color:var(--ink)}
  #cpSheet .cpSub{font-size:12px;color:var(--muted);margin:0 4px 10px;display:block;line-height:1.5}
  #cpRow{display:flex;flex-direction:column;gap:8px}
  #cpRow button{width:100%;display:flex;align-items:center;gap:10px;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #cpRow button small{display:block;font-weight:600;font-size:11.5px;color:var(--muted);margin-top:2px}
  #cpRow button .cpT{flex:1}
  #cpClose{margin-top:10px;width:100%;border:0;border-radius:999px;padding:12px;background:var(--bg,#eef1f7);color:var(--ink);font-weight:750}
  `;
  document.head.append(css);

  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function all() {
    try {
      const d = await db();
      return await new Promise((res, rej) => {
        const tx = d.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) { return []; }
  }

  async function loadLib() {
    if (window.PDFLib) return window.PDFLib;
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = res;
      s.onerror = () => rej(new Error('مش قادر أحمّل محرّك الـPDF'));
      document.body.append(s);
    });
    return window.PDFLib;
  }

  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' ميجا';

  async function compress(rec, level) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('محرّك العرض مش جاهز');
    const {PDFDocument} = await loadLib();
    const buf = rec.data instanceof ArrayBuffer ? rec.data : new Uint8Array(rec.data).buffer;
    const src = await lib.getDocument({data: buf.slice(0)}).promise;
    const out = await PDFDocument.create();
    for (let i = 1; i <= src.numPages; i++) {
      say('بصغّر صفحة ' + i + ' من ' + src.numPages + '…');
      const page = await src.getPage(i);
      const base = page.getViewport({scale: 1});
      const vp = page.getViewport({scale: level.scale});
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(vp.width));
      c.height = Math.max(1, Math.round(vp.height));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({canvasContext: ctx, viewport: vp}).promise;
      const dataUrl = c.toDataURL('image/jpeg', level.q);
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const img = await out.embedJpg(bytes);
      const p = out.addPage([base.width, base.height]);
      p.drawImage(img, {x: 0, y: 0, width: base.width, height: base.height});
    }
    const bytes = await out.save();
    const name = rec.name.replace(/\.pdf$/i, '') + '-مضغوط.pdf';
    const file = new File([bytes], name, {type: 'application/pdf'});
    return {file, size: bytes.length};
  }

  async function run(level) {
    close();
    const name = (($('title') && $('title').textContent) || '').trim();
    const list = await all();
    const rec = list.find(f => f.name === name);
    if (!rec) { say('افتح الملف الأول'); return; }
    const before = (rec.data.byteLength || rec.data.length || 0);
    say('بجهّز التصغير…');
    try {
      const {file, size} = await compress(rec, level);
      if (size >= before) {
        say('الصيغة دي مش هتوفّر حجم (' + mb(before) + ' ← ' + mb(size) + ')؛ الأصل زي ما هو');
        return;
      }
      const input = $('file');
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', {bubbles: true}));
      say('اتحفظ: ' + file.name + ' — من ' + mb(before) + ' لـ ' + mb(size));
    } catch (e) {
      say('مش قادر أصغّر: ' + e.message);
    }
  }

  function close() { const p = $('cpPanel'); if (p) p.remove(); }

  function panel() {
    if ($('cpPanel')) { close(); return; }
    const name = (($('title') && $('title').textContent) || '').trim();
    const el = document.createElement('div');
    el.id = 'cpPanel';
    const sheet = document.createElement('div');
    sheet.id = 'cpSheet';
    sheet.innerHTML = '<h3>تصغير الملف</h3><span class="cpSub"></span><div id="cpRow"></div><button type="button" id="cpClose">إغلاق</button>';
    el.append(sheet);
    el.onclick = e => { if (e.target === el) close(); };
    document.body.append(el);
    sheet.querySelector('.cpSub').textContent = name
      ? 'بيعمل نسخة أخف من «' + name + '» بحوالي نص الحجم أو أقل. الصفحات بتتحول لصور، فالنص مش هيتحدد في النسخة الجديدة، والأصل بيفضل زي ما هو.'
      : 'افتح ملف PDF الأول.';
    const row = $('cpRow');
    LEVELS.forEach(l => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<span class="cpT">' + l.label + '<small>' + l.note + '</small></span><span>⬇</span>';
      b.onclick = () => run(l);
      row.append(b);
    });
    $('cpClose').onclick = close;
  }

  function mount() {
    if ($('cpBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'cpBtn';
    b.type = 'button';
    b.title = 'تصغير الملف';
    b.setAttribute('aria-label', 'تصغير الملف');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><path d="M12 3v6M9 6l3 3 3-3"/><path d="M4 14v5h16v-5"/><path d="M8 18l8-3"/></svg>';
    b.onclick = panel;
    host.insertBefore(b, host.firstChild);
  }

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1600);
  window.__sha3rawyCompress = {panel, run};
})();
