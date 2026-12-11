/* كل اللي علّمه في الملف: تظليل/تسطير/شطب + ملاحظاته، في قائمة واحدة.
   الضغط على أي بند بينقلك لصفحته ويبرّز العلامة. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const TYPE = {hl: 'تظليل', ul: 'تحته خط', st: 'شطب', note: 'ملاحظة'};

  const css = document.createElement('style');
  css.textContent = `
  #mlBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #mlPanel{position:fixed;inset:0;z-index:87;background:var(--bg,#f4f6f9);display:flex;flex-direction:column;gap:10px;padding:10px}
  #mlPanel header{display:flex;align-items:center;gap:10px;padding:4px 2px}
  #mlPanel header button{width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink);font-size:16px}
  #mlPanel header span{flex:1;text-align:center;font-weight:750;font-size:15px;display:block}
  #mlPanel header small{display:block;font-size:11.5px;color:var(--muted);font-weight:600;text-align:center;padding-bottom:2px}
  #mlList{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding-bottom:16px}
  .mlItem{text-align:start;background:var(--surface,#fff);border:1px solid var(--line,#dbe3ea);border-radius:14px;padding:11px 12px;box-shadow:var(--shadow-sm,0 1px 2px rgba(0,0,0,.06))}
  .mlItem .mlTop{display:flex;align-items:center;gap:8px;font-weight:750;font-size:13px;color:var(--ink)}
  .mlItem .mlTop b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mlItem .mlT{font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;flex-shrink:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7)}
  .mlItem .mlPg{font-size:11px;font-weight:700;background:var(--bg,#eef1f7);color:var(--muted);border-radius:999px;padding:2px 9px;flex-shrink:0}
  .mlItem .mlSn{font-size:12.5px;color:var(--muted);margin-top:4px;line-height:1.5;max-height:3.4em;overflow:hidden}
  .mlItem .mlNote{font-size:12.5px;margin-top:5px;padding:6px 8px;border-radius:9px;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  .mlItem .mlDel{border:0;background:transparent;color:var(--muted);font-size:15px;padding:2px 4px}
  .mlItem .mlPic{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);font-size:12.5px;font-weight:700;border-radius:9px;padding:4px 8px;line-height:1}
  #mlEmpty{border:1px dashed var(--line,#c9d4de);border-radius:16px;padding:26px;text-align:center;color:var(--muted);font-size:13px;line-height:1.6}
  `;
  document.head.append(css);

  function currentName() {
    const t = ($('title') && $('title').textContent) || '';
    return t.trim();
  }
  function keyFor(name) {
    /* نفس طريقة annotations.js: المفتاح 'ann:' + id، والـid اسم:حجم:آخر تعديل */
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith('ann:')) continue;
      const id = k.slice(4);
      if (id.split(':')[0] === name) return k;
    }
    return null;
  }
  function marksOf(name) {
    const k = keyFor(name);
    if (!k) return {k: null, list: []};
    return {k, list: read(k, [])};
  }

  async function goTo(m) {
    const panel = $('mlPanel');
    if (panel) panel.remove();
    /* نقفل قائمة التحديد والترجمة لو كانت مفتوحة */
    const ctx = $('context'); if (ctx) ctx.hidden = true;
    const pop = $('popup'); if (pop) pop.hidden = true;
    const j = $('pagejump');
    if (!j) return;
    j.value = String(m.page || 1);
    j.dispatchEvent(new Event('change', {bubbles: true}));
    for (let i = 0; i < 24; i++) {
      await new Promise(r => setTimeout(r, 250));
      const el = document.querySelector('.annMark[data-id="' + m.id + '"]');
      if (el) {
        el.style.transition = 'box-shadow .2s ease';
        el.style.boxShadow = '0 0 0 3px var(--accent,#315de7)';
        setTimeout(() => { el.style.boxShadow = ''; }, 1600);
        break;
      }
    }
  }

  function item(m, key, all) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'mlItem';
    const top = document.createElement('div');
    top.className = 'mlTop';
    const type = document.createElement('span');
    type.className = 'mlT';
    type.textContent = m.note && m.type === 'hl' ? 'ملاحظة' : (TYPE[m.type] || 'علامة');
    const pg = document.createElement('span');
    pg.className = 'mlPg';
    pg.textContent = 'صفحة ' + (m.page || 1);
    top.append(type, pg);
    row.onclick = ev => {
      if (ev.target.closest('.mlDel, .mlPic')) return;
      goTo(m);
    };
    /* صورة للجزء المعلّم — تطلع بالعلامة مرسومة عليها */
    const pic = document.createElement('button');
    pic.type = 'button';
    pic.className = 'mlPic';
    pic.textContent = 'صورة';
    pic.title = 'صوّر الجزء المعلّم للمشاركة';
    pic.onclick = ev => {
      ev.stopPropagation();
      const im = window.__sha3rawyImage;
      const s = $('status');
      if (im && im.shareMark) { if (s) s.textContent = 'بجهّز الصورة…'; im.shareMark(m); }
      else if (s) s.textContent = 'حفظ الصور لسه بيحمّل';
    };
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'mlDel';
    del.textContent = '✕';
    del.title = 'امسح العلامة';
    del.onclick = ev => {
      ev.stopPropagation();
      const rest = all.filter(x => x.id !== m.id);
      localStorage.setItem(key, JSON.stringify(rest));
      row.remove();
      const cont = $('mlList');
      if (cont && !cont.querySelector('.mlItem')) cont.append(emptyBox());
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
      const j = $('pagejump');
      if (j) { j.value = j.value; j.dispatchEvent(new Event('change', {bubbles: true})); }
    };
    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;align-items:center;gap:6px';
    topRow.append(top, pic, del);
    row.replaceChildren(topRow);
    if (m.text) {
      const sn = document.createElement('div');
      sn.className = 'mlSn';
      let q = String(m.text);
      try {
        const ar = window.__sha3rawyAr;
        if (ar && ar.unmangle && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(q)) q = ar.unmangle(q);
      } catch (e) {}
      sn.textContent = '«' + q.slice(0, 160) + '»';
      row.append(sn);
    }
    if (m.note) {
      const nt = document.createElement('div');
      nt.className = 'mlNote';
      nt.textContent = m.note;
      row.append(nt);
    }
    return row;
  }

  function emptyBox() {
    const d = document.createElement('div');
    d.id = 'mlEmpty';
    d.textContent = 'لسه مفيش حاجة معلّمة في الملف ده. حدّد نص في الصفحة واختار تظليل أو ملاحظة، وهتلاقيها هنا.';
    return d;
  }

  function open() {
    if ($('mlPanel')) { $('mlPanel').remove(); return; }
    const name = currentName();
    const {k, list} = marksOf(name);
    const el = document.createElement('div');
    el.id = 'mlPanel';
    el.innerHTML = '<header><button type="button" id="mlClose">✕</button><span>العلامات والملاحظات</span><button type="button" id="mlShare" title="مشاركة العلامات">⤴</button><button type="button" id="mlWalk" title="مراجعة العلامات واحدة واحدة">▶</button></header><div id="mlList"></div>';
    document.body.append(el);
    const sub = document.createElement('small');
    sub.textContent = name || '';
    el.querySelector('header').append(sub);
    $('mlClose').onclick = () => el.remove();
    $('mlShare').onclick = () => shareAll(name, list);
    $('mlWalk').onclick = () => startWalk(list);
    const cont = $('mlList');
    const sorted = [...list].sort((a, b) => (a.page || 1) - (b.page || 1));
    if (!sorted.length) cont.append(emptyBox());
    else sorted.forEach(m => cont.append(item(m, k, list)));
  }

  /* مشاركة/نسخ كل العلامات والملاحظات كملف نصي */
  function asText(name, list) {
    const sorted = [...(list || [])].sort((a, b) => (a.page || 1) - (b.page || 1));
    const lines = [(name || 'ملف') + ' — العلامات والملاحظات', ''];
    /* صفحات العلامة المرجعية كمان، عشان الملخص يبقى كامل */
    try {
      const annKey = keyFor(name);
      const id = annKey ? annKey.slice(4) : null;
      const bms = id ? JSON.parse(localStorage.getItem('marks:' + id) || '[]') : [];
      if (bms && bms.length) { lines.push('علامة مرجعية على صفحات: ' + bms.join('، '), ''); }
    } catch (e) {}
    sorted.forEach(m => {
      const kind = m.note && m.type === 'hl' ? 'ملاحظة' : (TYPE[m.type] || 'علامة');
      lines.push('صفحة ' + (m.page || 1) + ' · ' + kind + (m.text ? ' · «' + m.text + '»' : ''));
      if (m.note) lines.push('  ملاحظة: ' + m.note);
    });
    return lines.join('\n');
  }

  async function shareAll(name, list) {
    const say = t => { const s = $('status'); if (s) s.textContent = t; };
    if (!list || !list.length) { say('مفيش علامات في الملف ده'); return; }
    const text = asText(name, list);
    const fileName = (String(name || 'ملف').replace(/\.[^.]+$/, '') || 'ملف') + '-ملاحظات.txt';
    try {
      const file = new File([text], fileName, {type: 'text/plain'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        await navigator.share({files: [file], title: fileName});
        say('اتشاركت الملاحظات');
        return;
      }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        say('اتنسخت الملاحظات — الصقها في أي مكان');
        return;
      }
    } catch (e) {}
    try {
      const blob = new Blob([text], {type: 'text/plain;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      say('اتحفظت الملاحظات: ' + fileName);
    } catch (e) { say('مش قادر أشارك الملاحظات'); }
  }

  /* مراجعة العلامات واحدة واحدة: بيوديك لكل علامة بالترتيب وبينوّرها */
  let walk = null;
  function walkBar() {
    let bar = $('mlWalkBar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'mlWalkBar';
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-top:1px solid #0001;box-shadow:0 -4px 16px #0002';
    bar.innerHTML = '<button type="button" id="mlWalkPrev" style="border:0;border-radius:12px;padding:10px 14px;background:var(--accent-soft,#eef1f7);font-weight:700">السابق</button>' +
      '<div style="flex:1;text-align:center;font:600 13px/1.3 system-ui"><span id="mlWalkNo"></span><small id="mlWalkTxt" style="display:block;color:#69758b;font-weight:600"></small></div>' +
      '<button type="button" id="mlWalkNext" style="border:0;border-radius:12px;padding:10px 14px;background:var(--accent-soft,#eef1f7);font-weight:700">التالي</button>' +
      '<button type="button" id="mlWalkEnd" style="border:0;border-radius:12px;padding:10px 12px;background:transparent;color:#69758b;font-weight:700">✕</button>';
    document.body.append(bar);
    $('mlWalkPrev').onclick = () => walkStep(-1);
    $('mlWalkNext').onclick = () => walkStep(1);
    $('mlWalkEnd').onclick = stopWalk;
    return bar;
  }

  function stopWalk() {
    walk = null;
    const bar = $('mlWalkBar');
    if (bar) bar.remove();
  }

  async function walkStep(d) {
    if (!walk) return;
    const n = walk.list.length;
    walk.i = Math.max(0, Math.min(n - 1, walk.i + d));
    const m = walk.list[walk.i];
    const no = $('mlWalkNo'), txt = $('mlWalkTxt');
    if (no) no.textContent = (walk.i + 1) + ' من ' + n + ' · صفحة ' + (m.page || 1);
    if (txt) txt.textContent = (m.note ? 'ملاحظة: ' + m.note : (m.text ? '«' + m.text + '»' : ''));
    await goTo(m);
  }

  function startWalk(list) {
    const sorted = [...(list || [])].sort((a, b) => (a.page || 1) - (b.page || 1));
    if (!sorted.length) { const s = $('status'); if (s) s.textContent = 'مفيش علامات في الملف ده'; return; }
    const panel = $('mlPanel');
    if (panel) panel.remove();
    walk = { list: sorted, i: -1 };
    walkBar();
    walkStep(1);
  }

  function mount() {
    if ($('mlBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'mlBtn';
    b.type = 'button';
    b.title = 'العلامات والملاحظات';
    b.setAttribute('aria-label', 'العلامات والملاحظات');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><path d="M5 4h14v16l-7-4-7 4z"/><path d="M9 9h6"/></svg>';
    b.onclick = open;
    host.insertBefore(b, host.firstChild);
  }

  /* ---------- قسم العلامات والملاحظات في شاشة المراجعة ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function allMarks() {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith('ann:')) continue;
      const name = k.slice(4).split(':')[0];
      const list = read(k, []);
      if (!list || !list.length) continue;
      out.push({name, list, id: k.slice(4)});
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }
  async function openFileAt(name, page) {
    const back = $('back');
    if (document.body.classList.contains('reading') && back) back.click();
    else { const nav = $('navLibrary'); if (nav) nav.click(); }
    await sleep(500);
    const cards = [...document.querySelectorAll('#library .filecard')];
    const card = cards.find(c => {
      const n = c.querySelector('.filename');
      return n && n.textContent.trim() === name;
    });
    if (!card) return false;
    const btn = card.querySelector('button') || card;
    btn.click();
    for (let i = 0; i < 50; i++) {
      await sleep(150);
      if ((($('title') || {}).textContent || '').trim() === name && $('continuousPages')) break;
    }
    await sleep(400);
    const j = $('pagejump');
    if (j && page) {
      /* الملف ساعات لسه بيرندر لما بنطلب الصفحة، فالطلب بيتوه — بنكرر لحد ما توصل */
      for (let i = 0; i < 12; i++) {
        j.value = String(page);
        j.dispatchEvent(new Event('change', {bubbles: true}));
        await sleep(320);
        const cur = Number((($('page') || {}).textContent || '').split('/')[0].trim()) || 0;
        if (cur === page) break;
      }
    }
    await sleep(500);
    return true;
  }

  /* مشاركة علامات كل الملفات في نص واحد */
  async function shareEverything(all) {
    const say = t => { const s = $('status'); if (s) s.textContent = t; };
    if (!all || !all.length) { say('مفيش علامات'); return; }
    const byFile = new Map();
    all.forEach(m => {
      const k = m._file || 'ملف';
      if (!byFile.has(k)) byFile.set(k, []);
      byFile.get(k).push(m);
    });
    const lines = ['ملخص المذاكرة — كل العلامات والملاحظات', ''];
    for (const [fname, list] of byFile) {
      lines.push(fname.replace(/\.[^.]+$/, ''), '');
      [...list].sort((a, b) => (a.page || 1) - (b.page || 1)).forEach(m => {
        const kind = m.note && m.type === 'hl' ? 'ملاحظة' : (TYPE[m.type] || 'علامة');
        lines.push('  صفحة ' + (m.page || 1) + ' · ' + kind + (m.text ? ' · «' + m.text + '»' : ''));
        if (m.note) lines.push('    ملاحظة: ' + m.note);
      });
      lines.push('');
    }
    const text = lines.join('\n');
    const fileName = 'ملخص-المذاكرة.txt';
    try {
      const file = new File([text], fileName, {type: 'text/plain'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        await navigator.share({files: [file], title: fileName});
        say('اتشارك الملخص');
        return;
      }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        say('اتنسخ الملخص — الصقه في أي مكان');
        return;
      }
    } catch (e) {}
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
      a.download = fileName;
      document.body.append(a);
      a.click();
      say('اتحفظ الملخص: ' + fileName);
    } catch (e) { say('مش قادر أعمل الملخص'); }
  }

  let smQuery = '';
  function normText(t) {
    let q = String(t || '');
    try {
      const ar = window.__sha3rawyAr;
      if (ar && ar.unmangle) q = ar.unmangle(q);
    } catch (e) {}
    return q.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /* كام صفحة فيها رسم بالقلم في الملف ده */
  function inkPageList(id) {
    const pages = [];
    if (!id) return pages;
    const pre = 'ink:' + id + ':';
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith(pre)) continue;
      const pg = Number(k.slice(pre.length));
      if (!pg) continue;
      try { if ((JSON.parse(localStorage.getItem(k)) || []).length) pages.push(pg); } catch (e) {}
    }
    return pages.sort((a, b) => a - b);
  }
  function inkPagesOf(id) { return inkPageList(id).length; }

  function studySection() {
    const wasFocused = !!(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('smSearch'));
    const panel = $('studyPanel');
    if (!panel) return;
    let sec = $('smSec');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'smSec';
      sec.innerHTML = '<h2>العلامات والملاحظات</h2><div id="smList"></div>';
      panel.append(sec);
    }
    const list = $('smList');
    if (!list) return;
    const groups = allMarks();
    list.replaceChildren();
    if (!groups.length) {
      const e = document.createElement('div');
      e.className = 'smEmpty';
      e.textContent = 'لسه مفيش حاجة معلّمة. علّم أي سطر في ملف وهتلاقيه هنا، وتقدر تفتحه أو تصوّره وتشاركه.';
      list.append(e);
      return;
    }
    /* شريط فوق: مشاركة كل الملفات في نص واحد */
    const bar = document.createElement('div');
    bar.className = 'smBar';
    const tot = groups.reduce((n, g) => n + g.list.length, 0);
    const totTxt = document.createElement('span');
    totTxt.textContent = tot + ' علامة في ' + groups.length + (groups.length === 1 ? ' ملف' : ' ملفات');
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'smShare';
    allBtn.textContent = '⤴ مشاركة الكل';
    allBtn.onclick = () => {
      const all = [];
      groups.forEach(g => all.push(...g.list.map(m => Object.assign({}, m, {_file: g.name}))));
      shareEverything(all);
    };
    const walkAll = document.createElement('button');
    walkAll.type = 'button';
    walkAll.className = 'smShare';
    walkAll.textContent = '▶ مراجعة';
    walkAll.title = 'راجع العلامات واحدة واحدة';
    walkAll.onclick = async () => {
      const g = groups[0];
      if (!g) return;
      const first = [...g.list].sort((a, b) => (a.page || 1) - (b.page || 1))[0];
      const s = $('status');
      if (s) s.textContent = 'بفتح الملف…';
      const ok = await openFileAt(g.name, first.page || 1);
      if (!ok) { if (s) s.textContent = 'مش لاقي الملف في المكتبة'; return; }
      await sleep(700);
      startWalk(g.list);
    };
    bar.append(totTxt, walkAll, allBtn);
    list.append(bar);
    /* بحث في العلامات — بينفع لما الملف بيبقى فيه عشرات العلامات */
    const rowsIdx = [];
    let searchBox = null;
    if (tot > 6) {
      searchBox = document.createElement('input');
      searchBox.type = 'search';
      searchBox.className = 'smSearch';
      searchBox.placeholder = 'دوّر في العلامات أو رقم صفحة…';
      searchBox.setAttribute('aria-label', 'بحث في العلامات');
      list.append(searchBox);
    }
    const noHit = document.createElement('div');
    noHit.className = 'smNoHit';
    noHit.textContent = 'مفيش علامة فيها الكلام ده';
    noHit.hidden = true;
    groups.forEach(g => {
      const head = document.createElement('div');
      head.className = 'smFile';
      const nm = document.createElement('span');
      nm.className = 'smFn';
      nm.textContent = g.name.replace(/\.[^.]+$/, '');
      const cnt = document.createElement('i');
      cnt.textContent = g.list.length;
      const inkN = inkPagesOf(g.id);
      let inkChip = null;
      if (inkN) {
        inkChip = document.createElement('span');
        inkChip.className = 'smInk';
        inkChip.textContent = '✎ ' + inkN;
        inkChip.title = 'افتح أول صفحة فيها رسم بالقلم';
        inkChip.setAttribute('role', 'button');
        inkChip.onclick = async ev => {
          ev.stopPropagation();
          const pages = inkPageList(g.id);
          if (!pages.length) return;
          const s2 = $('status');
          if (s2) s2.textContent = 'بفتح صفحة ' + pages[0] + '…';
          const ok = await openFileAt(g.name, pages[0]);
          if (!ok && s2) s2.textContent = 'مش لاقي الملف في المكتبة';
        };
      }
      const sh = document.createElement('button');
      sh.type = 'button';
      sh.className = 'smShare';
      sh.textContent = '⤴';
      sh.title = 'شارك علامات الملف ده كنص';
      sh.onclick = ev => { ev.stopPropagation(); shareAll(g.name, g.list); };
      head.append(nm, cnt);
      if (inkChip) head.append(inkChip);
      head.append(sh);
      list.append(head);
      const sorted = [...g.list].sort((a, b) => (a.page || 1) - (b.page || 1));
      sorted.forEach(m => {
        const row = document.createElement('div');
        row.className = 'smRow';
        const main = document.createElement('button');
        main.type = 'button';
        main.className = 'smMain';
        const top = document.createElement('span');
        top.className = 'smTop';
        const pg = document.createElement('b');
        pg.textContent = 'صفحة ' + (m.page || 1);
        const kind = document.createElement('i');
        kind.textContent = m.note && m.type === 'hl' ? 'ملاحظة' : (TYPE[m.type] || 'علامة');
        top.append(pg, kind);
        main.append(top);
        const text = m.note || m.text || '';
        if (text) {
          const sn = document.createElement('span');
          sn.className = 'smSn';
          let q = String(text);
          try {
            const ar = window.__sha3rawyAr;
            if (ar && ar.unmangle && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(q)) q = ar.unmangle(q);
          } catch (e) {}
          sn.textContent = '«' + q.slice(0, 120) + '»';
          main.append(sn);
        }
        main.onclick = async () => {
          if (lpFired) { lpFired = false; return; }
          const ok = await openFileAt(g.name, m.page || 1);
          const s = $('status');
          if (!ok && s) s.textContent = 'مش لاقي الملف في المكتبة';
        };
        /* ضغطة طويلة: افتح الملف على الصفحة وافتح محرّر الملاحظة على العلامة دي */
        let lpTimer = null, lpFired = false;
        const cancelLp = () => { clearTimeout(lpTimer); lpTimer = null; };
        main.addEventListener('pointerdown', () => {
          lpFired = false;
          cancelLp();
          lpTimer = setTimeout(async () => {
            lpTimer = null;
            lpFired = true;
            const s = $('status');
            if (s) s.textContent = 'بفتح العلامة…';
            const ok = await openFileAt(g.name, m.page || 1);
            if (!ok) { if (s) s.textContent = 'مش لاقي الملف في المكتبة'; return; }
            for (let i = 0; i < 24; i++) {
              const el = document.querySelector('.annMark[data-id="' + m.id + '"]');
              if (el) {
                try { el.click(); } catch (e) {}
                if (s) s.textContent = 'افتح الملاحظة وعدّلها من هنا';
                break;
              }
              await sleep(250);
            }
          }, 550);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => main.addEventListener(t, cancelLp));
        main.addEventListener('pointermove', () => { if (lpTimer) cancelLp(); });
        const pic = document.createElement('button');
        pic.type = 'button';
        pic.className = 'smPic';
        pic.textContent = 'صورة';
        pic.onclick = async ev => {
          ev.stopPropagation();
          const s = $('status');
          if (s) s.textContent = 'بجهّز الصورة…';
          const ok = await openFileAt(g.name, m.page || 1);
          const im = window.__sha3rawyImage;
          if (ok && im && im.shareMark) im.shareMark(m);
          else if (s) s.textContent = 'مش لاقي الملف في المكتبة';
        };
        const cp = document.createElement('button');
        cp.type = 'button';
        cp.className = 'smPic smCopy';
        cp.textContent = '⧉';
        cp.title = 'انسخ العلامة';
        cp.onclick = async ev => {
          ev.stopPropagation();
          const st = $('status');
          const kind = m.note && m.type === 'hl' ? 'ملاحظة' : (TYPE[m.type] || 'علامة');
          let line = 'صفحة ' + (m.page || 1) + ' · ' + kind + (m.text ? ' · «' + m.text + '»' : '');
          if (m.note) line += '\nملاحظة: ' + m.note;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(line); if (st) st.textContent = 'اتنسخت العلامة'; return; }
          } catch (e) {}
          try {
            const ta = document.createElement('textarea');
            ta.value = line;
            document.body.append(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            if (st) st.textContent = 'اتنسخت العلامة';
          } catch (e) { if (st) st.textContent = 'مش قادر أنسخ'; }
        };
        row.append(main, pic, cp);
        list.append(row);
        rowsIdx.push({row, hay: normText((m.text || '') + ' ' + (m.note || '') + ' صفحة ' + (m.page || 1) + ' ' + (m.type || '') + ' ' + (m.note ? 'ملاحظة' : '')), head: head});
      });
    });
    list.append(noHit);
    if (searchBox) {
      const apply = () => {
        const q = normText(searchBox.value);
        let shown = 0;
        const seen = new Set();
        const perHead = new Map();
        rowsIdx.forEach(it => {
          const ok = !q || it.hay.includes(q);
          it.row.style.display = ok ? '' : 'none';
          if (ok) { shown++; seen.add(it.head); perHead.set(it.head, (perHead.get(it.head) || 0) + 1); }
        });
        [...list.querySelectorAll('.smFile')].forEach(h => {
          h.style.display = seen.has(h) ? '' : 'none';
          const i = h.querySelector('i');
          if (i) {
            if (h.dataset.total === undefined) h.dataset.total = i.textContent;
            i.textContent = q ? String(perHead.get(h) || 0) : h.dataset.total;
          }
        });
        noHit.hidden = shown > 0;
      };
      searchBox.value = smQuery;
      searchBox.addEventListener('input', () => { smQuery = searchBox.value; apply(); });
      if (smQuery) apply();
      if (wasFocused) {
        searchBox.focus();
        try { searchBox.setSelectionRange(searchBox.value.length, searchBox.value.length); } catch (e) {}
      }
    }
  }
  function mountStudy() {
    const nav = $('navStudy');
    if (nav && !nav.dataset.sm) {
      nav.dataset.sm = '1';
      nav.addEventListener('click', () => setTimeout(studySection, 60));
    }
    const panel = $('studyPanel');
    if (panel && !panel.dataset.sm) {
      panel.dataset.sm = '1';
      new MutationObserver(() => { if (!panel.hidden) studySection(); }).observe(panel, {attributes: true, attributeFilter: ['hidden']});
    }
  }

  const css2 = document.createElement('style');
  css2.textContent = `
  #smSec{margin-top:16px;padding-top:12px;border-top:1px solid var(--line,#dbe3ea)}
  #smSec h2{font-size:13px;font-weight:750;color:var(--ink);margin:0 2px 8px;display:block}
  #smList{display:flex;flex-direction:column;gap:6px}
  #smList .smFile{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:700;color:var(--muted);padding:8px 4px 2px}
  #smList .smFile .smFn{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #smList .smFile i{font-style:normal;background:var(--bg,#eef1f7);border-radius:999px;padding:1px 7px;font-size:11px}
  #smList .smInk{font-style:normal;cursor:pointer;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);border-radius:999px;padding:1px 7px;font-size:11px;font-weight:700}
  #smList .smShare{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);font-size:11.5px;font-weight:700;border-radius:999px;padding:4px 10px}
  #smList .smBar{display:flex;align-items:center;gap:8px;padding:2px 2px 6px}
  #smList .smBar span{flex:1;font-size:11.5px;font-weight:700;color:var(--muted)}
  #smList .smRow{display:flex;align-items:flex-start;gap:6px}
  #smList .smMain{flex:1;text-align:start;background:var(--surface,#fff);border:1px solid var(--line,#dbe3ea);border-radius:12px;padding:9px 10px;display:flex;flex-direction:column;gap:4px;color:var(--ink)}
  #smList .smTop{display:flex;align-items:center;gap:7px}
  #smList .smTop b{font-size:11.5px;font-weight:750;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);border-radius:999px;padding:2px 8px}
  #smList .smTop i{font-style:normal;font-size:11px;font-weight:700;color:var(--muted)}
  #smList .smSn{font-size:12px;color:var(--muted);line-height:1.5;max-height:2.9em;overflow:hidden}
  #smList .smCopy{font-size:14px;padding:0 9px}
  #smList .smPic{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);font-size:11.5px;font-weight:700;border-radius:11px;padding:0 11px;height:34px;flex-shrink:0}
  #smList .smSearch{width:100%;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);border-radius:11px;padding:9px 11px;font:inherit;font-size:12.5px;margin-bottom:2px}
  #smList .smNoHit{font-size:12px;color:var(--muted);text-align:center;padding:14px 6px}
  #smList .smEmpty{border:1px dashed var(--line,#c9d4de);border-radius:14px;padding:18px;text-align:center;color:var(--muted);font-size:12.5px;line-height:1.6}
  `;
  document.head.append(css2);

  mount();
  mountStudy();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1200);
  setTimeout(mountStudy, 1500);
  window.__sha3rawyMarks = { open, studySection, startWalk };
})();
