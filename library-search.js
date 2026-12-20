/* بحث في كل المكتبة: أسماء الملفات + نص كل صفحة + الملاحظات.
   بيفهرس الملفات المحفوظة مرة واحدة ويخزّن الفهرس على الجهاز،
   وكل نتيجة بتفتح الملف على الصفحة نفسها. */
(() => {
  const $ = id => document.getElementById(id);
  const LS = 'libidx1:';
  const MAX_CACHE = 2.5 * 1024 * 1024;

  let index = null;          // [{id,name,kind,pages:[text]}]
  let indexSig = '';         // بصمة المكتبة وقت بناء الفهرس
  let building = false;
  let cacheBytes = 0;

  const css = document.createElement('style');
  css.textContent = `
  #lsBtn{border:1px solid var(--line,#dbe3ea);border-radius:999px;background:var(--surface,#fff);box-shadow:var(--shadow-sm,0 1px 2px rgba(0,0,0,.06));padding:9px 14px;font-weight:700;font-size:13px;color:var(--ink)}
  #lsBtn:hover{background:var(--accent-soft);color:var(--accent)}
  #lsPanel{position:fixed;inset:0;z-index:86;background:var(--bg,#f4f6f9);display:flex;flex-direction:column;gap:10px;padding:10px}
  #lsPanel header{display:flex;align-items:center;gap:10px;padding:4px 2px}
  #lsPanel header button{width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft);color:var(--ink);font-size:16px}
  #lsPanel header span{flex:1;text-align:center;font-weight:750;font-size:15px;display:block}
  #lsPanel header small{display:block;font-size:11.5px;color:var(--muted);font-weight:600}
  #lsInput{width:100%;box-sizing:border-box;padding:13px 14px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-size:14px;font-family:inherit}
  #lsState{font-size:12px;color:var(--muted);padding:0 4px;min-height:16px}
  #lsList{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding-bottom:14px}
  .lsHit{text-align:start;background:var(--surface,#fff);border:1px solid var(--line,#dbe3ea);border-radius:14px;padding:11px 12px;box-shadow:var(--shadow-sm,0 1px 2px rgba(0,0,0,.06))}
  .lsHit .lsTop{display:flex;align-items:center;gap:8px;font-weight:750;font-size:13.5px;color:var(--ink)}
  .lsHit .lsTop b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lsHit .lsPg{font-size:11px;font-weight:700;background:var(--accent-soft);color:var(--accent);border-radius:999px;padding:2px 9px;flex-shrink:0}
  .lsHit .lsSn{font-size:12.5px;color:var(--muted);margin-top:4px;line-height:1.5;max-height:3em;overflow:hidden}
  .lsHit mark{background:color-mix(in srgb,var(--accent) 30%,transparent);color:inherit;border-radius:4px;padding:0 2px}
  `;
  document.head.append(css);

  /* تطبيع البحث العربي: اللي بيكتب على الموبايل بيكتب «معده» بدل «المعدة»،
     و«الغذائيه» بدل «الغذائية»، و«مسئول/مسؤول». من غير التطبيع ده البحث
     بيرجّع «مفيش نتايج» على كلمة موجودة في الصفحة. */
  const norm = s => String(s || '').normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')   /* تشكيل وتطويل */
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627') /* أ إ آ ٱ → ا */
    .replace(/\u0649/g, '\u064A')                   /* ى → ي */
    .replace(/\u0629/g, '\u0647')                   /* ة → ه */
    .replace(/\u0624/g, '\u0648')                   /* ؤ → و */
    .replace(/\u0626/g, '\u064A')                   /* ئ → ي */
    .replace(/\u0621/g, '')                          /* ء */
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .toLowerCase()
    .trim();

  /* نص الـPDF العربي بيرجع حروف منفصلة ومقلوبة، فبنقارن كمان بالشكل المقلوب */
  const flat = s => norm(s).replace(/\s+/g, '');
  const rev = s => [...s].reverse().join('');
  /* النص العربي المستخرج ناقص/مختلف شوية، فبنقارن كمان من غير أل التعريف وحروف المد */
  const reduce = s => flat(s).replace(/^(ال)+/, '').replace(/[اويى]/g, '');
  const matchExact = (pageText, qFlat) => {
    if (!qFlat) return false;
    const f = flat(pageText);
    return f.includes(qFlat) || rev(f).includes(qFlat) || f.includes(rev(qFlat));
  };
  const matchFuzzy = (pageText, qFlat) => {
    const qr = reduce(qFlat);
    if (qr.length < 3) return false;
    const fr = reduce(pageText);
    return fr.includes(qr) || rev(fr).includes(qr);
  };
  const matchFlat = (pageText, qFlat) => matchExact(pageText, qFlat) || matchFuzzy(pageText, qFlat);

  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function stored() {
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

  /* بصمة المكتبة: بتتغيّر لما يتضاف ملف أو يتحذف، عشان فهرس البحث ما يفضلش
     قديم ويدوّر في ملفات اتشالت أو يفوّت محاضرة جديدة */
  async function libSig() {
    try {
      const files = await stored();
      return files.map(f => String(f.id || '')).sort().join('|');
    } catch (e) { return ''; }
  }

  function cached(id) {
    try {
      const v = localStorage.getItem(LS + id);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }
  function keep(id, pages) {
    try {
      const s = JSON.stringify(pages);
      if (cacheBytes + s.length > MAX_CACHE) return;
      localStorage.setItem(LS + id, s);
      cacheBytes += s.length;
    } catch (e) {}
  }

  async function pdfPages(buf) {
    const lib = window.pdfjsLib;
    if (!lib) return [];
    const doc = await lib.getDocument({data: buf.slice(0)}).promise;
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      try {
        const t = await (await doc.getPage(i)).getTextContent();
        out.push(t.items.map(x => x.str).join(' '));
      } catch (e) { out.push(''); }
    }
    return out;
  }

  async function slidePages(buf) {
    const api = window.__sha3rawyPptxPdf;
    if (!api || !api.openDeck) return [];
    const deck = await api.openDeck(buf.slice(0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(deck.width));
    c.height = Math.max(1, Math.round(deck.height));
    const ctx = c.getContext('2d');
    const out = [];
    for (let i = 1; i <= deck.count; i++) {
      try {
        const runs = await deck.draw(ctx, i, 0.4, 1);
        out.push((runs || []).map(r => r.str).join(' '));
      } catch (e) { out.push(''); }
    }
    return out;
  }

  async function build(onStep) {
    if (building) return index;
    building = true;
    const files = await stored();
    const out = [];
    let i = 0;
    for (const f of files) {
      i++;
      if (onStep) onStep(i, files.length, f.name);
      let pages = cached(f.id);
      if (!pages) {
        try {
          const buf = f.data instanceof ArrayBuffer ? f.data : new Uint8Array(f.data).buffer;
          pages = f.kind === 'slides' ? await slidePages(buf) : await pdfPages(buf);
          if (pages.length) keep(f.id, pages);
        } catch (e) { pages = []; }
      }
      out.push({id: f.id, name: f.name, kind: f.kind, pages: pages || []});
    }
    index = out;
    indexSig = await libSig();
    building = false;
    return index;
  }

  function search(q, limit = 60) {
    const needle = norm(q);
    const qFlat = flat(q);
    if (needle.length < 2 || !index) return [];
    const words = needle.split(' ').filter(w => w.length > 1);
    const hits = [];
    for (const f of index) {
      const nameN = norm(f.name);
      if (nameN.includes(needle) || flat(f.name).includes(qFlat) || rev(flat(f.name)).includes(qFlat)) {
        hits.push({name: f.name, page: 0, snippet: '', score: 100});
      }
      withOcr(f.id, f.pages).forEach((txt, i) => {
        const n = norm(txt);
        if (!n) return;
        if (n.includes(needle)) { hits.push({name: f.name, page: i + 1, snippet: txt, score: 10}); return; }
        if (matchExact(txt, qFlat)) { hits.push({name: f.name, page: i + 1, snippet: txt, score: 9}); return; }
        if (matchFuzzy(txt, qFlat)) { hits.push({name: f.name, page: i + 1, snippet: txt, score: 5}); return; }
        if (words.length > 1 && words.every(w => n.includes(w))) hits.push({name: f.name, page: i + 1, snippet: txt, score: 6});
      });
      if (hits.length > limit * 4) break;
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /* نص الـOCR المحفوظ للصفحة: بيستخدم لو الصفحة الأصلية مفيهاش نص (سكان) */
  function ocrText(id, pg) { try { return localStorage.getItem('ocr:' + id + ':' + pg) || ''; } catch (e) { return ''; } }
  function withOcr(id, pages) {
    if (!pages || !pages.length) return pages || [];
    return pages.map((t, i) => ((t && String(t).trim().length > 3) ? t : (ocrText(id, i + 1) || t)));
  }

  function snippetAround(text, q) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    const n = norm(q).split(' ')[0] || '';
    const i = norm(t).indexOf(n);
    if (i < 0) return t.slice(0, 140);
    const start = Math.max(0, i - 40);
    return (start ? '…' : '') + t.slice(start, start + 150) + '…';
  }

  function mark(text, q) {
    const el = document.createElement('div');
    el.className = 'lsSn';
    const t = snippetAround(text, q);
    const needle = q.trim();
    if (!needle) { el.textContent = t; return el; }
    const idx = t.toLowerCase().indexOf(needle.toLowerCase());
    if (idx < 0) { el.textContent = t; return el; }
    el.append(t.slice(0, idx));
    const m = document.createElement('mark');
    m.textContent = t.slice(idx, idx + needle.length);
    el.append(m, t.slice(idx + needle.length));
    return el;
  }

  async function openAt(name, page) {
    const panel = $('lsPanel');
    if (panel) panel.remove();
    const filter = $('filter');
    if (filter) { filter.value = ''; filter.dispatchEvent(new Event('input', {bubbles: true})); }
    await new Promise(r => setTimeout(r, 250));
    const card = [...document.querySelectorAll('#library .filecard')]
      .find(c => (c.textContent || '').includes(name));
    if (!card) return;
    const btn = card.querySelector('button') || card;
    btn.click();
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 250));
      const t = ($('title') && $('title').textContent.trim()) || '';
      if (t === name.trim()) break;
    }
    if (page > 0) {
      await new Promise(r => setTimeout(r, 400));
      const j = $('pagejump');
      if (j) { j.value = String(page); j.dispatchEvent(new Event('change', {bubbles: true})); }
    }
  }

  function row(hit, q) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lsHit';
    const top = document.createElement('div');
    top.className = 'lsTop';
    const name = document.createElement('b');
    name.textContent = hit.name;
    top.append(name);
    if (hit.page) {
      const pg = document.createElement('span');
      pg.className = 'lsPg';
      pg.textContent = 'صفحة ' + hit.page;
      top.append(pg);
    }
    b.append(top);
    if (hit.snippet) {
      /* لو النص المستخرج عربي مقلوب مش بنعرضه، بيبان مكسّر */
      const raw = String(hit.snippet);
      const shown = raw.toLowerCase().includes(String(q).trim().toLowerCase()) || /[A-Za-z]/.test(q);
      if (shown) b.append(mark(hit.snippet, q));
    }
    b.onclick = () => openAt(hit.name, hit.page);
    return b;
  }

  async function panel() {
    if ($('lsPanel')) { $('lsPanel').remove(); return; }
    const el = document.createElement('div');
    el.id = 'lsPanel';
    el.innerHTML = '<header><button type="button" id="lsClose">✕</button><span>بحث في المكتبة</span><small id="lsCount"></small></header>' +
      '<input id="lsInput" type="search" placeholder="اكتب كلمة… هدور في الأسماء ونص كل صفحة والملاحظات" />' +
      '<div id="lsState">بجهّز الفهرس…</div><div id="lsList"></div>';
    document.body.append(el);
    $('lsClose').onclick = () => el.remove();
    const input = $('lsInput');
    const state = $('lsState');
    const list = $('lsList');
    input.focus();

    const sigNow = await libSig();
    if (!index || (sigNow && sigNow !== indexSig)) {
      /* المكتبة اتغيّرت (ملف جديد أو ملف اتحذف): الفهرس القديم مش صالح */
      index = null;
      await build((i, total, name) => { state.textContent = 'بفهرس ' + i + ' من ' + total + ' — ' + name; });
    }
    const pages = index.reduce((a, f) => a + f.pages.length, 0);
    state.textContent = index.length ? index.length + ' ملف · ' + pages + ' صفحة متفهرسة' : 'مفيش ملفات لسه';

    let timer = 0;
    const run = () => {
      const q = input.value;
      list.replaceChildren();
      if (norm(q).length < 2) { $('lsCount').textContent = ''; return; }
      const hits = search(q);
      $('lsCount').textContent = hits.length ? String(hits.length) : '';
      if (!hits.length) {
        state.textContent = 'مفيش نتايج لـ «' + q + '»';
        return;
      }
      state.textContent = hits.length + ' نتيجة';
      hits.forEach(h => list.append(row(h, q)));
    };
    input.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 220); };
  }

  /* البحث جوه الملف بالعربي: التطبيق بيقارن النص الخام، فبناخد البحث العربي بنفسنا */
  async function pagesOf(name) {
    const hit = (index || []).find(x => x.name === name);
    if (hit) return withOcr(hit.id, hit.pages);
    const files = await stored();
    const rec = files.find(x => x.name === name);
    if (!rec) return null;
    let pages = cached(rec.id);
    if (!pages) {
      const buf = rec.data instanceof ArrayBuffer ? rec.data : new Uint8Array(rec.data).buffer;
      pages = rec.kind === 'slides' ? await slidePages(buf) : await pdfPages(buf);
      if (pages.length) keep(rec.id, pages);
    }
    return withOcr(rec.id, pages || []);
  }

  async function arabicFindNow(q) {
    const say = t => { const s = $('status'); if (s) s.textContent = t; };
    /* تعليم搜索结果 القديم لازم يتمسح قبل أي بحث جديد، وإلا كلمة مش موجودة
       بتسيب علامة نتيجة قديمة على الصفحة */
    try { if (window.__sha3rawyFind && window.__sha3rawyFind.clear) window.__sha3rawyFind.clear(); } catch (e) {}
    say('بدور…');
    try {
      const name = (($('title') || {}).textContent || '').trim();
      const pages = await pagesOf(name);
      if (!pages || !pages.length) { say('مفيش نتايج في الملف ده'); return; }
      const qFlat = flat(q);
      const exact = pages.findIndex(t => matchExact(t, qFlat));
      const i = exact >= 0 ? exact : pages.findIndex(t => matchFuzzy(t, qFlat));
      if (i < 0) { say('مفيش نتايج في الملف ده'); return; }
      const want = i + 1;
      const nowPage = () => +(((($('page') || {}).textContent) || '').split('/')[0].trim()) || 0;
      /* القارئ ساعات يكون مشغول في الرسم فبيتجاهل القفزة — بنفضل نجرب
         لحد ما الصفحة تتغيّر فعلاً بدل ما نقول «لاقيته» والقارئ واقف مكانه */
      for (let k = 0; k < 14 && nowPage() !== want; k++) {
        const j = $('pagejump');
        if (j) { j.value = String(want); j.dispatchEvent(new Event('change', {bubbles: true})); }
        await new Promise(r => setTimeout(r, 250));
      }
      const moved = nowPage() === want;
      /* نعلّم الكلمة في الصفحة زي بحث الإنجليزي بالظبط */
      try {
        const fa = window.__sha3rawyFind;
        if (fa && fa.clear) fa.clear();
        if (fa && fa.paint && moved) setTimeout(() => fa.paint(want, norm(q)), 400);
      } catch (e) {}
      say((moved ? 'لاقيته في صفحة ' : 'الصفحة اللي فيها النتيجة هي ') + want);
    } catch (e) { say('مش قادر أدوّر دلوقتي'); }
  }

  /* التطبيق بيعيد ربط زرار البحث بعد فتح الملف، فبنمسك الضغطة قبلها من فوق */
  function arabicFind() {
    if (window.__sha3rawyAfHook) return;
    window.__sha3rawyAfHook = '1';
    const isAr = s => /[\u0600-\u06FF]/.test(s || '');
    document.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest && ev.target.closest('#find');
      if (!btn) return;
      const q = (($('search') || {}).value || '').trim();
      if (!isAr(q)) return;
      ev.preventDefault();
      /* لازم stopImmediatePropagation: بحث find-all مسجّل على نفس الـdocument،
         و stopPropagation لوحدها مش بتمنعه فكان بيطلّع «مفيش نتائج» فوق نتيجة عربية صحيحة */
      ev.stopImmediatePropagation();
      const bar = document.getElementById('faBar');
      if (bar) bar.classList.remove('on');
      arabicFindNow(q);
    }, true);
    document.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return;
      const t = ev.target;
      if (!t || t.id !== 'search') return;
      const q = (t.value || '').trim();
      if (!isAr(q)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const bar = document.getElementById('faBar');
      if (bar) bar.classList.remove('on');
      arabicFindNow(q);
    }, true);
  }

  function mount() {
    if ($('lsBtn')) return;
    const anchor = $('filter');
    if (!anchor) return;
    const b = document.createElement('button');
    b.id = 'lsBtn';
    b.type = 'button';
    b.textContent = '🔍 بحث في المحتوى';
    b.onclick = panel;
    anchor.insertAdjacentElement('afterend', b);
  }


  /* المكتبة فاضية فعلاً ≠ البحث ملقاش نتايج: الرسالة لازم تفرق */
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  function emptyState() {
    const empty = $('empty'), lib = $('library');
    if (!empty || !lib) return;
    if (empty.dataset.orig === undefined) empty.dataset.orig = empty.innerHTML;
    const cards = [...lib.querySelectorAll('.filecard')];
    const visible = cards.filter(c => !c.hidden && getComputedStyle(c).display !== 'none').length;
    const total = Number((($('fileCount') || {}).textContent || '0')) || 0;
    const q = (($('filter') || {}).value || '').trim();
    const folder = (($('folderFilter') || {}).value || '');
    const fav = $('favFilter');
    const favOn = !!(fav && (fav.classList.contains('on') || fav.getAttribute('aria-pressed') === 'true'));
    const filtering = !!(q || folder || favOn);
    const noHit = empty.dataset.noHit === '1';
    /* شريط "كمّل من حيث ما وقفت" مش تابع للبحث، فبيفضل ظاهر جنب رسالة مفيش نتايج */
    const strip = $('crStrip');
    if (strip) {
      const nm = ((strip.querySelector('b') || {}).textContent || '').toLowerCase();
      strip.style.display = (q && !nm.includes(q.toLowerCase())) ? 'none' : '';
    }
    /* في ملفات، وفي فلتر شغال، ومفيش ولا كارت ظاهر: التطبيق بيسيب الشاشة فاضية
       من غير أي كلمة، فبنقول للمستخدم إن مفيش نتايج ونعرضله زرار يمسح البحث */
    if (total > 0 && filtering && visible === 0) {
      empty.hidden = false;
      empty.dataset.noHit = '1';
      empty.innerHTML = '<div class="lsNoHit"><b>مفيش نتايج</b><span>' +
        (q ? 'مفيش ملف فيه «' + esc(q) + '»' : 'مفيش ملفات في الفلتر ده') +
        '</span><button type="button" id="lsClear">امسح البحث والفلتر</button></div>';
      const c = $('lsClear');
      if (c) c.onclick = () => {
        const sr = $('filter'); if (sr) { sr.value = ''; sr.dispatchEvent(new Event('input', {bubbles: true})); }
        const f = $('folderFilter'); if (f && f.value) { f.value = ''; f.dispatchEvent(new Event('change', {bubbles: true})); }
        if (favOn && fav) fav.click();
        setTimeout(emptyState, 260);
      };
      return;
    }
    if (noHit) {
      empty.dataset.noHit = '';
      empty.innerHTML = empty.dataset.orig;
      empty.hidden = visible > 0 || total > 0;
    }
  }
  function watchEmpty() {
    if (window.__lsEmptyWatch) return;
    window.__lsEmptyWatch = '1';
    const css = document.createElement('style');
    css.textContent = '#empty .lsNoHit{display:grid;gap:8px;justify-items:center;padding:10px}' +
      '#empty .lsNoHit b{font-size:15px;color:var(--ink,#142638)}' +
      '#empty .lsNoHit span{font-size:12.5px;color:var(--muted,#5b6b7f)}' +
      '#empty .lsNoHit button{border:0;border-radius:12px;padding:11px 16px;font:inherit;font-weight:700;background:var(--accent,#315de7);color:#fff}';
    document.head.append(css);
    ['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
      const t = e.target;
      if (t && t.id && /^(search|folderFilter|filter)$/.test(t.id)) setTimeout(emptyState, 220);
    }, true));
    document.addEventListener('click', e => {
      const t = e.target;
      if (t && t.closest && t.closest('#favFilter')) setTimeout(emptyState, 220);
    }, true);
    setInterval(emptyState, 900);
  }

  mount();
  arabicFind();
  watchEmpty();
  setTimeout(emptyState, 1200);
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', () => { mount(); arabicFind(); });
  window.__sha3rawyLibrarySearch = { build, search, panel, flat, rev, matchExact, matchFuzzy, matchFlat, pagesOf };
})();
