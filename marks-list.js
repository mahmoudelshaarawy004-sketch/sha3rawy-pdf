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
      if (ev.target.closest('.mlDel')) return;
      goTo(m);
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
    topRow.append(top, del);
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
    el.innerHTML = '<header><button type="button" id="mlClose">✕</button><span>العلامات والملاحظات</span><button type="button" id="mlShare" title="مشاركة العلامات">⤴</button></header><div id="mlList"></div>';
    document.body.append(el);
    const sub = document.createElement('small');
    sub.textContent = name || '';
    el.querySelector('header').append(sub);
    $('mlClose').onclick = () => el.remove();
    $('mlShare').onclick = () => shareAll(name, list);
    const cont = $('mlList');
    const sorted = [...list].sort((a, b) => (a.page || 1) - (b.page || 1));
    if (!sorted.length) cont.append(emptyBox());
    else sorted.forEach(m => cont.append(item(m, k, list)));
  }

  /* مشاركة/نسخ كل العلامات والملاحظات كملف نصي */
  function asText(name, list) {
    const sorted = [...(list || [])].sort((a, b) => (a.page || 1) - (b.page || 1));
    const lines = [(name || 'ملف') + ' — العلامات والملاحظات', ''];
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
