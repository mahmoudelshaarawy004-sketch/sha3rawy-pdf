/* واجهة القارئ: هيدر نضيف (رجوع دائري + اسم الملف + عدّاد الصفحات) وشريط
   أدوات سفلي على شكل كارت فيه أهم الأدوات، والباقي جوه "المزيد".
   بيتحرّك زراير التطبيق نفسها بمكانها، فكل وظيفة بتفضل شغالة زي ما هي. */
(() => {
  const $ = id => document.getElementById(id);
  const LABEL = {
    draw: 'قلم', highlight: 'تظليل', trxPage: 'ترجمة', bookmark: 'علامة',
    color: 'لون', undo: 'تراجع', erase21: 'ممحاة', redo21: 'إعادة', clear21: 'مسح', ocr: 'OCR',
    readerSearch: 'بحث', dictBtn: 'قاموس', tabsToggle: 'ملفات', readerText: 'نص',
    focus: 'تكبير', poBtn: 'صفحات', sgBtn: 'توقيع', raBtn: 'استماع',
    cpBtn: 'تصغير', piBtn: 'صورة', mlBtn: 'ملاحظات', raStop: 'إيقاف', tools: 'أدوات',
    thumbBtn: 'شرائح'
  };
  const DOCK = ['draw', 'highlight', 'trxPage', 'bookmark'];
  const HEAD = ['readerSearch', 'dictBtn', 'tabsToggle'];

  /* أيقونات للأزرار اللي أيقونتها كانت نص عربي */
  const ICON = {
    trxPage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h9M8.5 6v-2M11 6c0 4-3 7-7 8"/><path d="M6 12c1.5 2 3.5 3.2 6 4"/><path d="M13 20l4-10 4 10M14.6 16.6h4.8"/></svg>',
    color: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/></svg>',
    erase21: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20H5l-2-2 11-11 6 6-7 7z"/><path d="M10 20h10"/></svg>',
    clear21: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    ocr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5h4M20 8V5h-4M4 16v3h4M20 16v3h-4"/><path d="M8 12h8M8 15h5"/></svg>'
  };

  let built = false, sheetOpen = false;

  function label(btn, text, id) {
    if (!btn || btn.querySelector('.lb')) return;
    if (!btn.querySelector('svg') && ICON[id]) btn.insertAdjacentHTML('afterbegin', ICON[id]);
    /* بعض الأزرار أيقونتها نص عربي: نخفيه عشان ما يتكررش تحت الليبل */
    [...btn.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = ''; });
    const s = document.createElement('span');
    s.className = 'lb';
    s.textContent = text;
    btn.append(s);
  }

  /* الزراير بتتنقل جوه ورقة "المزيد"، فلازم ترجع مكانها قبل ما الورقة تتشال
     وإلا بتتمسح خالص ومش بترجع تاني */
  let sheetMoved = [];
  function restoreSheet() {
    sheetMoved.forEach(m => {
      try {
        if (!m || !m.node) return;
        if (m.host && m.node.parentNode !== m.host) m.host.append(m.node);
        if (m.wrap && m.wrap.parentNode) m.wrap.remove();
      } catch (e) {}
    });
    sheetMoved = [];
  }

  function sheet(kind) {
    restoreSheet();
    let el = $('uiSheet');
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'uiSheet';
    el.dataset.kind = kind;
    const grid = document.createElement('div');
    grid.className = 'uiSheetGrid';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'uiSheetClose';
    close.textContent = 'إغلاق';
    close.onclick = () => { restoreSheet(); el.remove(); sheetOpen = false; };
    el.append(grid, close);
    el.onclick = e => { if (e.target === el) close.onclick(); };
    document.body.append(el);
    sheetOpen = true;
    return grid;
  }

  function sub() {
    const s = $('uiSub');
    if (!s) return;
    const t = ($('title') && $('title').textContent || '').trim();
    const pg = ($('page') && $('page').textContent || '').trim();
    const kind = /\.pptx$/i.test(t) ? 'عرض تقديمي' : 'PDF';
    const m = /(\d+)\s*\/\s*(\d+)/.exec(pg || '');
    /* الأرقام بالعربي عشان ما تتقلبش في RTL */
    s.textContent = m && m[2] !== '0' ? kind + ' · صفحة ' + m[1] + ' من ' + m[2] : kind;
  }

  function build() {
    const head = document.querySelector('.readerhead');
    const ink = document.querySelector('#reader > .inkbar');
    if (!head || !ink || !$('title')) return;

    /* --- هيدر: صندوق للعنوان + عدّاد --- */
    if (!$('uiTitleBox')) {
      const box = document.createElement('div');
      box.id = 'uiTitleBox';
      const title = $('title');
      title.replaceWith(box);
      box.append(title);
      const s = document.createElement('small');
      s.id = 'uiSub';
      box.append(s);
      new MutationObserver(sub).observe(title, {childList: true, characterData: true, subtree: true});
      new MutationObserver(sub).observe($('page') || title, {childList: true, characterData: true, subtree: true});
      sub();
    }

    /* --- أزرار الهيدر: 3 أساسية + المزيد --- */
    let hbox = $('uiHeadActions');
    if (!hbox) {
      hbox = document.createElement('div');
      hbox.id = 'uiHeadActions';
      head.append(hbox);
      const more = document.createElement('button');
      more.type = 'button';
      more.id = 'uiHeadMore';
      more.setAttribute('aria-label', 'أدوات أكتر');
      more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
      more.onclick = () => {
        if ($('uiSheet')) { restoreSheet(); $('uiSheet').remove(); sheetOpen = false; return; }
        const grid = sheet('head');
        const rest = $('uiHeadRest');
        if (rest) [...rest.children].forEach(b => {
          if (b.tagName === 'BUTTON' && LABEL[b.id]) label(b, LABEL[b.id], b.id);
          grid.append(b);
          sheetMoved.push({node: b, host: rest});
        });
        if (!grid.children.length) grid.textContent = 'مفيش أدوات زيادة';
      };
      hbox.append(more);
    }
    let rest = $('uiHeadRest');
    if (!rest) { rest = document.createElement('div'); rest.id = 'uiHeadRest'; head.append(rest); }
    HEAD.forEach(id => { const b = $(id); if (b && !b.closest('#uiHeadActions')) hbox.insertBefore(b, $('uiHeadMore')); });
    head.querySelectorAll(':scope > button').forEach(b => {
      if (b.id === 'back' || b.id === 'uiHeadMore') return;
      if (b.closest('#uiHeadActions')) return;
      rest.append(b);
    });
    const rs = $('readerSearch');
    if (rs && !rs.dataset.uiSearch) {
      rs.dataset.uiSearch = '1';
      rs.addEventListener('click', () => document.body.classList.toggle('uiSearchOn'));
    }
    hbox.querySelectorAll('button').forEach(b => label(b, LABEL[b.id] || ''));

    /* --- شريط سفلي: كارت فيه أهم الأدوات --- */
    let dock = $('uiDock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'uiDock';
      const row = document.createElement('div');
      row.id = 'uiDockRow';
      const more = document.createElement('button');
      more.type = 'button';
      more.id = 'uiDockMore';
      more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg><span class="lb">المزيد</span>';
      more.onclick = () => {
        if ($('uiSheet')) { $('uiSheet').remove(); sheetOpen = false; return; }
        const grid = sheet('dock');
        ink.querySelectorAll('button,input').forEach(b => {
          if (DOCK.includes(b.id) || b.id === 'uiDockMore') return;
          if (b.tagName === 'INPUT') {
            /* منتقي اللون: شيب دائري + ليبل زي باقي البلاطات */
            const w = document.createElement('div');
            w.className = 'uiTile';
            w.append(b);
            const s = document.createElement('span');
            s.className = 'lb';
            s.textContent = LABEL[b.id] || '';
            w.append(s);
            grid.append(w);
            sheetMoved.push({node: b, host: ink, wrap: w});
            return;
          }
          label(b, LABEL[b.id] || '', b.id);
          grid.append(b);
          sheetMoved.push({node: b, host: ink});
        });
        if (!grid.children.length) grid.textContent = 'مفيش أدوات زيادة';
      };
      row.append(more);
      dock.append(row);
      document.body.append(dock);
      ink.classList.add('uihidden');
    }
    const row = $('uiDockRow');
    DOCK.forEach(id => {
      const b = $(id);
      if (!b) return;
      if (!b.closest('#uiDockRow')) row.insertBefore(b, $('uiDockMore'));
      label(b, LABEL[id], id);
    });

    /* --- تنضيف أي زرار جديد مالوش مكان: على الهيدر --- */
    built = true;
  }

  function appBar() {
    const header = document.querySelector('body > header');
    if (!header || document.getElementById('uiAppBar')) return;
    const strong = header.querySelector('strong');
    const tag = header.querySelector(':scope > span');
    if (!strong) return;
    const bar = document.createElement('div');
    bar.id = 'uiAppBar';
    const box = document.createElement('div');
    /* شيلنا مربع اللوجو القديم: الهيدر بقى عنوان + سطر وصف بس */
    const svg = strong.querySelector('svg');
    if (svg) svg.remove();
    const ver = strong.querySelector('small');
    if (ver) ver.remove();
    box.append(strong);
    if (tag) { tag.remove(); box.append(tag); }
    bar.append(box);
    header.insertBefore(bar, header.firstChild);
  }

  /* رسايل الحالة اللي لسه بالإنجليزي جوه التطبيق */
  const STATUS_AR = {
    'No results': 'مفيش نتايج في الملف ده',
    'Loading…': 'بحمّل…',
    'Loading...': 'بحمّل…',
    'OCR loading…': 'بشغّل OCR…',
    'OCR complete — verify text': 'خلص الـOCR — راجع النص'
  };
  function arabicStatus() {
    const el = $('status');
    if (!el) return;
    const fix = () => {
      const t = el.textContent;
      const ar = STATUS_AR[t];
      if (ar && t !== ar) el.textContent = ar;
    };
    fix();
    new MutationObserver(fix).observe(el, {childList: true, characterData: true, subtree: true});
  }

  /* حماية: ملف PDF تالف أو صفحة HTML محفوظة باسم .pdf بتوقف المتصفح، فبنفحص الترويسة الأول */
  function fileGuard() {
    const readHead = async f => new Uint8Array(await f.slice(0, 8).arrayBuffer());
    document.addEventListener('change', async ev => {
      const inp = ev.target;
      if (!inp || inp.id !== 'file' || inp.dataset.fgPass) return;
      const f = inp.files && inp.files[0];
      if (!f) return;
      ev.stopPropagation();
      let ok = true, why = '';
      try {
        const h = await readHead(f);
        const sig = String.fromCharCode.apply(null, h);
        if (/\.pdf$/i.test(f.name)) {
          if (!sig.startsWith('%PDF-')) { ok = false; why = 'الملف ده مش PDF سليم — نزّله تاني وجرّب'; }
          else {
            /* الملف الناقص (اتحمّل لنصه) بيقفل الصفحة، فبنشوف آخر الملف فيه علامة النهاية */
            const tailBuf = new Uint8Array(await f.slice(Math.max(0, f.size - 32768)).arrayBuffer());
            const tail = new TextDecoder('latin1').decode(tailBuf);
            if (tail.indexOf('%%EOF') === -1) { ok = false; why = 'الملف ناقص أو مش سليم — نزّله تاني وجرّب'; }
          }
        } else if (/\.pptx?$/i.test(f.name)) {
          if (!(h[0] === 0x50 && h[1] === 0x4b)) { ok = false; why = 'ملف العرض ده مش سليم — نزّله تاني وجرّب'; }
        }
      } catch (e) { ok = true; }
      if (!ok) {
        const s = $('status');
        if (s) s.textContent = why;
        try { inp.value = ''; } catch (e) {}
        return;
      }
      inp.dataset.fgPass = '1';
      inp.dispatchEvent(new Event('change', {bubbles: true}));
      setTimeout(() => { try { delete inp.dataset.fgPass; } catch (e) {} }, 0);
    }, true);
  }

  /* النص العربي في الـPDF بيرجع حروف مقلوبة ومنفصلة، وبنعيد تركيب الكلمات منه */
  function unmangle(t) {
    const src = String(t || '');
    if (!/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(src)) return src;
    const isDigit = c => /[0-9\u0660-\u0669]/.test(c);
    const words = src.split(/\s{2,}/).map(w => {
      const chars = [...w.replace(/\s+/g, '')];
      const units = [];
      for (let i = 0; i < chars.length; i++) {
        if (isDigit(chars[i])) {
          let j = i;
          while (j < chars.length && isDigit(chars[j])) j++;
          units.push(chars.slice(i, j).join(''));
          i = j - 1;
        } else units.push(chars[i]);
      }
      return units.reverse().join('');
    });
    return words.reverse().join(' ').normalize('NFKC');
  }
  window.__sha3rawyAr = { unmangle };

  /* في العربي كل حرف span لوحده، فالمتصفح مش بيلاقي حدود الكلمة؛ بنوسّع التحديد للكلمة */
  function arabicWordSelect() {
    if (window.__sha3rawyWordSel) return;
    window.__sha3rawyWordSel = '1';
    let timer = 0, lastAt = 0;
    const gap = (a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.max(Math.max(rb.left - ra.right, ra.left - rb.right), Math.max(rb.top - ra.bottom, ra.top - rb.bottom));
    };
    const expand = () => {
      if (Date.now() - lastAt < 400) return;
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      const txt = sel.toString();
      if (!txt || !/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(txt)) return;
      const node = r.commonAncestorContainer;
      const host = node && (node.nodeType === 1 ? node : node.parentElement);
      const layer = host && host.closest && host.closest('.textLayer');
      if (!layer) return;
      const spans = [...layer.querySelectorAll('span')].filter(x => x.textContent.trim());
      if (spans.length < 2) return;
      let a = -1, bEnd = -1;
      spans.forEach((x, i) => { if (r.intersectsNode(x)) { if (a < 0) a = i; bEnd = i; } });
      if (a < 0) return;
      const H = spans[a].getBoundingClientRect().height || 12;
      const lim = Math.min(3, Math.max(2.2, H * 0.18));
      let g = 0;
      while (a > 0 && g++ < 16 && gap(spans[a - 1], spans[a]) < lim) a--;
      g = 0;
      while (bEnd < spans.length - 1 && g++ < 16 && gap(spans[bEnd], spans[bEnd + 1]) < lim) bEnd++;
      const nr = document.createRange();
      nr.setStart(spans[a], 0);
      nr.setEnd(spans[bEnd], spans[bEnd].childNodes.length || 0);
      if (nr.toString().length <= txt.length) return;
      lastAt = Date.now();
      sel.removeAllRanges();
      sel.addRange(nr);
      /* تغيير التحديد بيخفي شريط الأدوات، فبنطلب منه يظهر تاني على التحديد الجديد */
      setTimeout(() => {
        try {
          const a = window.__sha3rawyAnnotations;
          if (a && a.maybeShowBar) a.maybeShowBar();
        } catch (e) {}
      }, 450);
    };
    document.addEventListener('selectionchange', () => {
      clearTimeout(timer);
      timer = setTimeout(expand, 130);
    });
  }

  /* الترجمة بتاخد نص الصفحة زي ما هو، فبنصلّح العربي قبلها عشان تطلع ترجمة سليمة */
  function arabicTermFix() {
    document.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest && ev.target.closest('#trxPage');
      if (!btn) return;
      const t = document.getElementById('term');
      if (t) {
        const v = t.value || '';
        if (/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(v)) {
          const fixed = unmangle(v);
          if (fixed && fixed !== v) t.value = fixed;
        }
      }
      const pt = document.getElementById('pagetext');
      if (pt && pt.value && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(pt.value)) {
        const fixed = unmangle(pt.value);
        if (fixed && fixed !== pt.value) pt.value = fixed;
      }
    }, true);
  }

  /* لوحة المذاكرة فيها كلام إنجليزي سايبه: العلامات وأرقام الصفحات */
  function arabicStudy() {
    const panel = $('studyPanel');
    if (!panel) return;
    const fix = () => {
      panel.querySelectorAll('h2').forEach(h => {
        const t = (h.textContent || '').trim();
        if (t === 'Bookmarks') h.textContent = 'العلامات';
      });
      const rs = $('reviewStart');
      if (rs && /Review/.test(rs.textContent || '')) rs.textContent = 'مراجعة';
      panel.querySelectorAll('#bookmarks button').forEach(b => {
        const m = /^Page\s+(\d+)$/.exec((b.textContent || '').trim());
        if (m) b.textContent = 'صفحة ' + m[1];
      });
    };
    fix();
    new MutationObserver(fix).observe(panel, { childList: true, subtree: true, characterData: true });
  }

  /* ضغط على مصطلح محفوظ: التطبيق بيدوّر في القاموس بس مش بيفتح لوحة القاموس،
     فالنتيجة كانت بتتحسب في لوحة مخفية والمستخدم مش شايف حاجة */
  function savedTermTap() {
    document.addEventListener('click', e => {
      const t = e.target;
      if (!t || !t.closest) return;
      const btn = t.closest('#cards button');
      if (!btn) return;
      const q = (btn.textContent || '').trim();
      setTimeout(() => {
        const term = $('term');
        if (term && q) term.value = q;
        const sheet = $('dictSheet');
        if (sheet && !sheet.classList.contains('open')) { const d = $('dictBtn'); if (d) d.click(); }
        const l = $('lookup');
        if (l) l.click();
      }, 80);
    }, true);
  }

  /* القلم والتظليل الحر بيشتغلوا في وضع الصفحة الواحدة بس؛ في العرض المتصل
     الزرار كان بيبان ميّت من غير أي كلمة */

  /* القلم بيورث لون التظليل الأصفر، فأول خط بالقلم بيطلع أصفر ومش بيبان كأنه حبر.
     أول ما يختار القلم واللون لسه الأصفر الافتراضي، نحوّله لحبر غامق. */
  function penInk() {
    if (window.__sha3rawyPenInk) return;
    window.__sha3rawyPenInk = '1';
    document.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest && ev.target.closest('#draw');
      if (!btn) return;
      const col = document.getElementById('color');
      if (!col) return;
      const v = String(col.value || '').toLowerCase();
      if (v === '#e9b900' || v === '#ffd400' || v === '#ffdd00' || v === '#eab308') {
        col.value = '#1b2a3a';
        col.dispatchEvent(new Event('input', {bubbles: true}));
        col.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }, true);
  }


  /* الحبر بيترسم في وضع الصفحة الواحدة بس (طبقة الرسم جوه ورقة الصفحة)،
     فلما يفتح العرض المتصل ووراه رسم، بنقوله فين يرجع يشوفه */
  function inkHint() {
    if (window.__sha3rawyInkHint) return;
    window.__sha3rawyInkHint = '1';
    document.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest && ev.target.closest('#continuous');
      if (!b) return;
      setTimeout(() => {
        const cont = document.getElementById('continuousPages');
        if (!cont || !cont.classList.contains('on')) return;
        const nm = ((document.getElementById('title') || {}).textContent || '').trim();
        if (!nm) return;
        let has = false;
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i) || '';
          if (!k.startsWith('ink:' + nm + ':')) continue;
          try { if ((JSON.parse(localStorage.getItem(k)) || []).length) { has = true; break; } } catch (e) {}
        }
        if (!has) return;
        const s = document.getElementById('status');
        if (s) s.textContent = 'رسمك بالقلم ظاهر في وضع الصفحة الواحدة — اضغط ▤ تاني ترجع للرسم';
      }, 420);
    }, true);
  }

  function penHint() {
    document.addEventListener('click', e => {
      const t = e.target;
      if (!t || !t.closest) return;
      const hit = t.closest('#draw, #highlight');
      if (!hit) return;
      const pages = $('continuousPages');
      if (pages && pages.classList.contains('on')) {
        const s = $('status');
        if (s) s.textContent = 'الرسم بالقلم بيشتغل في وضع الصفحة الواحدة — اضغط زر العرض (▤) في الشريط السفلي وارجع للقلم';
      }
    }, true);
  }

  function boot() {
    fileGuard();
    arabicTermFix();
    arabicWordSelect();
    appBar();
    arabicStatus();
    arabicStudy();
    savedTermTap();
    penHint();
    penInk();
    inkHint();
    build();
    const head = document.querySelector('.readerhead');
    if (head) new MutationObserver(() => { if (!sheetOpen) build(); }).observe(head, {childList: true, subtree: true});
    const page = $('page');
    if (page) new MutationObserver(sub).observe(page, {childList: true, characterData: true, subtree: true});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__sha3rawyUI = { build };
})();
