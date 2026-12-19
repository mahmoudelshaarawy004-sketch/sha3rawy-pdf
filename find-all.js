/* بحث داخل الملف: بدل ما "بحث" ينقلك لأول صفحة وخلاص،
   بيدور في كل الصفحات، يقول لك كام نتيجة، وتقدر تتنقل بينهم واحد واحد،
   وبيلوّن الكلمة على الصفحة. */
(() => {
  const $ = id => document.getElementById(id);
  const norm = s => (s || '')
    .normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640\u0610-\u061A]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();

  const css = document.createElement('style');
  css.textContent = `
  #faBar{display:none;align-items:center;gap:8px;padding:7px 10px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#e4e8ef);font-size:12.5px;font-weight:700;color:var(--ink)}
  #faBar.on{display:flex}
  #faBar #faCount{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-weight:650}
  #faBar #faCount b{color:var(--accent,#315de7)}
  #faBar button{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);border-radius:10px;width:32px;height:32px;font-size:16px;line-height:1;display:grid;place-items:center;padding:0}
  #faBar button:disabled{opacity:.4}
  #faBar #faClose{background:transparent;color:var(--muted);width:28px}
  .textLayer span.faHit{background:rgba(255,209,0,.55);border-radius:2px;box-shadow:0 0 0 1px rgba(240,180,0,.55)}
  `;
  document.head.append(css);

  const bar = document.createElement('div');
  bar.id = 'faBar';
  bar.innerHTML = '<span id="faCount"></span>'
    + '<button id="faNext" title="النتيجة اللي بعدها">‹</button>'
    + '<button id="faPrev" title="النتيجة اللي قبلها">›</button>'
    + '<button id="faClose" title="إغلاق">✕</button>';

  function mount() {
    const reader = $('reader');
    if (!reader || $('faBar')) return;
    const head = reader.querySelector('.readerhead');
    if (head && head.parentElement === reader) reader.insertBefore(bar, head.nextSibling);
    else reader.insertBefore(bar, reader.firstChild);
  }
  mount();

  let q = '', hits = [], at = -1, scanFor = null, scanning = false;
  let myDoc = null, myName = '', myId = '';

  function allFiles() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('studypdf', 1);
        r.onsuccess = () => {
          const db = r.result;
          try {
            const rq = db.transaction('pdf', 'readonly').objectStore('pdf').getAll();
            rq.onsuccess = () => res(rq.result || []);
            rq.onerror = () => res([]);
          } catch (e) { res([]); }
        };
        r.onerror = () => res([]);
      } catch (e) { res([]); }
    });
  }

  async function loadPdfjs() {
    if (window.__faPdfjs) return window.__faPdfjs;
    const urls = ['https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs',
                  'https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.mjs'];
    for (const u of urls) {
      try {
        const m = await import(u);
        try { m.GlobalWorkerOptions.workerSrc = u.replace('pdf.mjs', 'pdf.worker.mjs'); } catch (e) {}
        window.__faPdfjs = m;
        return m;
      } catch (e) {}
    }
    return null;
  }

  async function docFor() {
    const name = (($('title') && $('title').textContent) || '').trim();
    if (!name) return null;
    /* ملف PowerPoint مفتوح في القارئ: بندوّر جواه هو نفسه.
       محرك PDF مش هيعرف يفتحه، فكان البحث بيقول "تعذر تجهيز البحث". */
    const deck = window.__sha3rawySlides && window.__sha3rawySlides.currentDoc
      ? window.__sha3rawySlides.currentDoc() : null;
    if (deck && deck.numPages && deck.getPage) { myDoc = deck; myName = name; myId = ''; return deck; }
    if (myDoc && myName === name) return myDoc;
    if (myDoc && myDoc.destroy) { try { myDoc.destroy(); } catch (e) {} }
    myDoc = null; myName = ''; myId = '';
    const lib = await loadPdfjs();
    if (!lib) return null;
    const files = await allFiles();
    const f = files.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0];
    if (!f || !f.data) return null;
    try {
      myDoc = await lib.getDocument({ data: new Uint8Array(f.data.slice(0)) }).promise;
      myName = name; myId = f.id;
    } catch (e) { myDoc = null; }
    return myDoc;
  }

  function say(html) { const c = $('faCount'); if (c) c.innerHTML = html; }
  function clearHits() {
    document.querySelectorAll('.textLayer span.faHit').forEach(s => s.classList.remove('faHit'));
  }
  function hostFor(n) {
    const vp = $('viewport');
    if (vp && vp.classList.contains('continuous')) return document.querySelector('#continuousPages .cp[data-page="' + n + '"]');
    return $('layer');
  }
  async function paintHits(n, needle) {
    const host = hostFor(n);
    if (!host) return;
    const t0 = Date.now();
    while (Date.now() - t0 < 2500) {
      const spans = host.querySelectorAll('.textLayer span, span');
      if (spans.length) break;
      await new Promise(r => setTimeout(r, 120));
    }
    const spans = host.querySelectorAll('.textLayer span, span');
    let first = null;
    spans.forEach(s => {
      if (norm(s.textContent).indexOf(needle) >= 0) { s.classList.add('faHit'); if (!first) first = s; }
    });
    /* ملفات عربي كتير بتطلع طبقة نصها حرف حرف (ﺍ ﺏ ...) فمفيش span فيه الكلمة
       كاملة — بنلزق الحروف اللي ورا بعض لحد ما الكلمة تبان ونعلّمهم */
    if (!first && needle) {
      let buf = '';
      const map = [];
      for (const s of spans) {
        const t = norm(s.textContent);
        if (!t) continue;
        buf += t;
        map.push(s);
        const keep = Math.max(needle.length * 2, 8);
        while (buf.length > keep) { buf = buf.slice(1); map.shift(); }
        /* بعض الملفات بتطلع الحروف بترتيب بصري (من الشمال) فبنقارن الاتجاهين */
        if (buf.endsWith(needle) || [...buf].reverse().join('').endsWith(needle)) {
          map.forEach(el => el.classList.add('faHit'));
          if (!first) first = map[0];
          buf = '';
          map.length = 0;
        }
      }
    }
    if (first && first.scrollIntoView) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function go(i, needle) {
    if (!hits.length) return;
    at = ((i % hits.length) + hits.length) % hits.length;
    const h = hits[at];
    say('<b>' + h.count + '</b> نتيجة في الصفحة <b>' + h.page + '</b> · ' + (at + 1) + '/' + hits.length);
    $('faNext').disabled = hits.length < 2;
    $('faPrev').disabled = hits.length < 2;
    clearHits();
    const vp = $('viewport');
    const cps = $('continuousPages');
    const cp = (cps && cps.classList.contains('on'))
      ? document.querySelector('#continuousPages .cp[data-page="' + h.page + '"]') : null;
    if (cp && vp) {
      /* نلزق الصفحة بأول الشاشة بالظبط، عشان عدّاد الصفحات في التطبيق يقراها صح */
      vp.scrollTop += Math.round(cp.getBoundingClientRect().top - vp.getBoundingClientRect().top);
    } else {
      const j = $('pagejump');
      if (j) { j.value = String(h.page); j.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    paintHits(h.page, needle);
  }
  async function scan(needle) {
    const d = await docFor();
    if (!d) return null;
    const out = [];
    const total = d.numPages;
    for (let n = 1; n <= total; n++) {
      if (scanning) say('بيدوّر… ' + n + '/' + total);
      let txt = '';
      try {
        const p = await d.getPage(n);
        const t = await p.getTextContent();
        txt = t.items.map(x => x.str).join(' ');
      } catch (e) { txt = ''; }
      let flat = norm(txt);
      if (!flat && myId) {
        /* صفحة صورة اتقرت بـ OCR: النص محفوظ في التطبيق، بنستخدمه */
        try { flat = norm(localStorage.getItem('ocr:' + myId + ':' + n) || ''); } catch (e) {}
      }
      if (!flat) continue;
      let c = 0, i = 0;
      while ((i = flat.indexOf(needle, i)) >= 0) { c++; i += needle.length; }
      if (c) out.push({ page: n, count: c });
    }
    return out;
  }
  async function run() {
    mount();
    const input = $('search');
    const raw = (input && input.value || '').trim();
    if (!raw) { bar.classList.remove('on'); return; }
    const needle = norm(raw);
    if (!needle) return;
    bar.classList.add('on');
    const name = (($('title') && $('title').textContent) || '').trim();
    if (!name) { say('افتح ملف الأول'); return; }
    const fileKey = name + '|' + needle;
    if (scanFor === fileKey) { go(at + 1, needle); return; }
    scanning = true;
    say('بيدوّر…');
    hits = await scan(needle);
    scanning = false;
    if (hits === null) { say('تعذر تجهيز البحث — جرّب تاني'); hits = []; $('faNext').disabled = $('faPrev').disabled = true; return; }
    scanFor = fileKey;
    q = needle;
    if (!hits.length) {
      say('مفيش نتائج لـ «' + raw + '»');
      $('faNext').disabled = $('faPrev').disabled = true;
      clearHits();
      return;
    }
    const total = hits.reduce((a, h) => a + h.count, 0);
    say('<b>' + total + '</b> نتيجة في ' + hits.length + ' صفحة');
    go(0, needle);
  }

  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target.closest('#find, #faNext, #faPrev, #faClose') : null;
    if (!t) return;
    if (t.id === 'find') {
      e.preventDefault();
      e.stopImmediatePropagation();
      run();
    } else if (t.id === 'faNext') { e.preventDefault(); e.stopImmediatePropagation(); go(at + 1, q); }
    else if (t.id === 'faPrev') { e.preventDefault(); e.stopImmediatePropagation(); go(at - 1, q); }
    else { e.preventDefault(); e.stopImmediatePropagation(); bar.classList.remove('on'); clearHits(); scanFor = null; }
  }, true);

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.id === 'search') {
      e.preventDefault(); e.stopImmediatePropagation(); run();
    }
  }, true);

  /* صفحة جديدة = نتايج قديمة مش صالحة */
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('#back') : null;
    if (b) { bar.classList.remove('on'); clearHits(); scanFor = null; hits = []; at = -1; }
  }, true);

  window.__sha3rawyFind = { run, paint: paintHits, clear: clearHits };
})();
