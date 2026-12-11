/* حفظ الصفحة كصورة (PNG) أو قص المنطقة المعلّمة، للمشاركة في جروب الكلاس. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const TYPE = {hl: 'تظليل', ul: 'تحته خط', st: 'شطب'};

  const css = document.createElement('style');
  css.textContent = `
  #piBtn{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink)}
  #piPanel{position:fixed;inset:0;z-index:88;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #piSheet{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #piSheet h3{margin:2px 4px 10px;font-size:15px;font-weight:750;color:var(--ink);display:block}
  #piSheet .piRow{display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto}
  #piSheet button{width:100%;display:flex;align-items:center;gap:10px;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #piSheet button .piT{flex:1}
  #piSheet button small{font-weight:600;font-size:11.5px;color:var(--muted)}
  #piSheet button.primary{background:var(--accent,#087f72);color:var(--accent-ink,#062a24);border-color:transparent}
  #piSheet .piClose{margin-top:10px;justify-content:center;border-radius:999px;background:var(--surface,#fff)}
  #piSheet button.primary small{color:inherit;opacity:.8}
  #piNote{font-size:12px;color:var(--muted);padding:2px 6px 8px;display:block}
  `;
  document.head.append(css);

  function pageNo() { return Number((($('page') && $('page').textContent) || '').split('/')[0].trim()) || 1; }
  function name() { return (($('title') && $('title').textContent) || '').trim(); }

  function pageCanvas(n) {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) {
      const cp = cont.querySelector('.cp[data-page="' + n + '"]');
      const c = cp && cp.querySelector('canvas');
      if (c) return c;
    }
    return $('canvas');
  }

  function marksOn(n) {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (!k.startsWith('ann:')) continue;
      if (k.slice(4).split(':')[0] !== name()) continue;
      const list = read(k, []);
      return {key: k, list: list.filter(m => (m.page || 1) === n)};
    }
    return {key: null, list: []};
  }

  /* يحوّل صورة الصفحة لـ PNG، مع قص اختياري بنسب [x,y,w,h] من الصفحة */
  async function build(rect) {
    const src = pageCanvas(pageNo());
    if (!src || !src.width) throw new Error('الصفحة لسه بتترسم');
    const sx = rect ? Math.max(0, Math.floor(rect[0] * src.width)) : 0;
    const sy = rect ? Math.max(0, Math.floor(rect[1] * src.height)) : 0;
    const sw = rect ? Math.max(1, Math.min(src.width - sx, Math.ceil(rect[2] * src.width))) : src.width;
    const sh = rect ? Math.max(1, Math.min(src.height - sy, Math.ceil(rect[3] * src.height))) : src.height;
    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    const blob = await new Promise(r => out.toBlob(r, 'image/png'));
    if (!blob) throw new Error('مش قادر أعمل الصورة');
    return {blob, width: sw, height: sh};
  }

  function fileName(n, tag) {
    const base = name().replace(/\.[^.]+$/, '') || 'صفحة';
    return base + '-' + (tag || 'صفحة-' + n) + '.png';
  }

  async function share(rect, tag) {
    const n = pageNo();
    const {blob} = await build(rect);
    const file = new File([blob], fileName(n, tag), {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [file]})) {
      try {
        await navigator.share({files: [file], title: fileName(n, tag)});
        return 'share';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancel';
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
    const s = $('status');
    if (s) s.textContent = 'اتحفظت الصورة: ' + file.name;
    return 'download';
  }

  function close() { const p = $('piPanel'); if (p) p.remove(); }

  function panel() {
    if ($('piPanel')) { close(); return; }
    const n = pageNo();
    const {list} = marksOn(n);
    const el = document.createElement('div');
    el.id = 'piPanel';
    const sheet = document.createElement('div');
    sheet.id = 'piSheet';
    sheet.innerHTML = '<h3>حفظ كصورة</h3><span id="piNote">صفحة ' + n + ' من الملف</span><div class="piRow"></div><button type="button" class="piClose">إغلاق</button>';
    el.append(sheet);
    el.onclick = e => { if (e.target === el) close(); };
    document.body.append(el);
    const row = sheet.querySelector('.piRow');

    const full = document.createElement('button');
    full.type = 'button';
    full.className = 'primary';
    full.innerHTML = '<span class="piT">الصفحة كاملة<small style="display:block">صورة PNG بجودة الشاشة</small></span><span>⬇</span>';
    full.onclick = async () => { close(); try { await share(null, 'صفحة-' + n); } catch (e) { const s = $('status'); if (s) s.textContent = e.message; } };
    row.append(full);

    list.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      const label = (TYPE[m.type] || 'علامة');
      b.innerHTML = '<span class="piT">المنطقة المعلّمة<small style="display:block">' + label + (m.text ? ' · «' + String(m.text).slice(0, 40) + '»' : '') + '</small></span><span>✂</span>';
      b.onclick = async () => {
        close();
        try {
          /* حدود المنطقة = أصغر بداية وأكبر نهاية لكل المستطيلات */
          const rs = m.rects || [];
          if (!rs.length) throw new Error('مفيش منطقة معلّمة في الصفحة دي');
          const x1 = Math.min(...rs.map(r => r[0]));
          const y1 = Math.min(...rs.map(r => r[1]));
          const x2 = Math.max(...rs.map(r => r[0] + r[2]));
          const y2 = Math.max(...rs.map(r => r[1] + r[3]));
          const r = [x1, y1, x2 - x1, y2 - y1];
          await share(r, 'مقطع-' + n);
        } catch (e) { const s = $('status'); if (s) s.textContent = e.message; }
      };
      row.append(b);
    });

    if (!list.length) {
      const hint = document.createElement('span');
      hint.id = 'piNote';
      hint.textContent = 'لو علّمت نص في الصفحة دي، هتلاقي هنا كمان قص المنطقة المعلّمة.';
      row.append(hint);
    }
    sheet.querySelector('.piClose').onclick = close;
  }

  function mount() {
    if ($('piBtn')) return;
    const host = $('uiHeadRest') || document.querySelector('#reader .readerhead');
    if (!host) return;
    const b = document.createElement('button');
    b.id = 'piBtn';
    b.type = 'button';
    b.title = 'حفظ كصورة';
    b.setAttribute('aria-label', 'حفظ كصورة');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-3 6 5"/><circle cx="8.5" cy="9" r="1.3"/></svg>';
    b.onclick = panel;
    host.insertBefore(b, host.firstChild);
  }

  mount();
  document.addEventListener('DOMContentLoaded', mount);
  setTimeout(mount, 1400);
  window.__sha3rawyImage = {build, panel};
})();
