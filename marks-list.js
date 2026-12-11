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

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1200);
  window.__sha3rawyMarks = { open };
})();
