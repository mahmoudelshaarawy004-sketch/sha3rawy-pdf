/* مواد/فولدرات المكتبة: شريط مواد فوق الملفات بعدد كل مادة،
   واختيار المادة من شيت مرتب بدل الـprompt. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };

  const css = document.createElement('style');
  css.textContent = `
  #subjBar{display:flex;gap:8px;overflow:auto;padding:2px 0 6px;scrollbar-width:none}
  #subjBar::-webkit-scrollbar{display:none}
  #subjBar button{white-space:nowrap;border:1px solid var(--line,#dbe3ea);border-radius:999px;background:var(--surface,#fff);
    padding:9px 14px;font-size:12.5px;font-weight:700;color:var(--ink);box-shadow:var(--shadow-sm,0 1px 2px rgba(0,0,0,.06));flex-shrink:0}
  #subjBar button b{font-weight:800;opacity:.65;margin-inline-start:5px;font-size:11.5px}
  #subjBar button.on{background:var(--accent);border-color:transparent;color:var(--accent-ink,#062a24)}
  #subjBar button.on b{opacity:.85}
  #subjBar button.add{background:var(--accent-soft);border-color:transparent;color:var(--accent)}
  #sjSheet{position:fixed;inset:0;z-index:89;background:rgba(10,16,28,.45);backdrop-filter:blur(3px);display:flex;flex-direction:column;justify-content:flex-end}
  #sjCard{background:var(--surface,#fff);border-radius:22px 22px 0 0;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -12px 34px rgba(16,24,40,.22)}
  #sjCard h3{margin:2px 4px 4px;font-size:15px;font-weight:750;display:block;color:var(--ink)}
  #sjCard .sjName{font-size:12px;color:var(--muted);margin:0 4px 10px;display:block}
  #sjList{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto}
  #sjList button{width:100%;text-align:start;padding:13px 12px;border-radius:14px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font-weight:700;font-size:13.5px}
  #sjList button.on{background:var(--accent);color:var(--accent-ink,#062a24);border-color:transparent}
  #sjNew{display:flex;gap:8px;margin-top:10px}
  #sjNew input{flex:1;min-width:0;padding:12px;border-radius:13px;border:1px solid var(--line,#dbe3ea);background:var(--surface,#fff);color:var(--ink);font:inherit;font-size:13.5px}
  #sjNew button{flex-shrink:0;white-space:nowrap;border:0;border-radius:13px;padding:12px 16px;background:var(--accent);color:var(--accent-ink,#062a24);font-weight:750}
  #sjClose{margin-top:10px;width:100%;border:0;border-radius:999px;padding:12px;background:var(--bg,#eef1f7);color:var(--ink);font-weight:750}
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
  async function setFolder(id, folder) {
    const d = await db();
    return await new Promise((res, rej) => {
      const tx = d.transaction('pdf', 'readwrite');
      const st = tx.objectStore('pdf');
      const g = st.get(id);
      g.onsuccess = () => {
        const rec = g.result;
        if (!rec) return;
        if (folder) rec.folder = folder; else delete rec.folder;
        st.put(rec);
      };
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  }

  const refresh = () => {
    const f = $('folderFilter');
    if (f) f.dispatchEvent(new Event('change', {bubbles: true}));
  };

  let list = [];

  async function paint() {
    const host = $('libraryPanel');
    const lib = $('library');
    if (!host || !lib) return;
    list = await all();
    const counts = new Map();
    list.forEach(f => { const k = (f.folder || '').trim(); if (k) counts.set(k, (counts.get(k) || 0) + 1); });
    const sel = $('folderFilter');
    const active = sel ? sel.value : '';

    let bar = $('subjBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'subjBar';
      lib.insertAdjacentElement('beforebegin', bar);
    }
    bar.replaceChildren();
    const chip = (label, value, count, extra) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (count !== null && count !== undefined) {
        const n = document.createElement('b');
        n.textContent = String(count);
        b.append(n);
      }
      if (extra) b.className = extra;
      if (value === active) b.classList.add('on');
      b.onclick = () => {
        if (sel) { sel.value = value; sel.dispatchEvent(new Event('change', {bubbles: true})); }
      };
      return b;
    };
    bar.append(chip('كل المواد', '', list.length, ''));
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([name, n]) => bar.append(chip(name, name, n, '')));
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'add';
    add.textContent = '+ مادة';
    add.onclick = () => sheet(null);
    bar.append(add);

    /* استبدل زر "مادة" في كل كارت بشيت مرتب */
    lib.querySelectorAll('.filecard').forEach(card => {
      const btn = [...card.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'مادة');
      if (!btn || btn.dataset.sj === '1') return;
      btn.dataset.sj = '1';
      btn.onclick = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const nameEl = card.querySelector('.filename') || card.querySelector('b') || card;
        const name = (nameEl.textContent || '').trim();
        const rec = list.find(f => f.name === name) || list.find(f => name.includes(f.name)) || null;
        sheet(rec);
      };
    });
  }

  function sheet(rec) {
    const old = $('sjSheet');
    if (old) old.remove();
    const subjects = [...new Set(list.map(f => (f.folder || '').trim()).filter(Boolean))].sort();
    const el = document.createElement('div');
    el.id = 'sjSheet';
    const card = document.createElement('div');
    card.id = 'sjCard';
    card.innerHTML = '<h3>المادة</h3><span class="sjName"></span><div id="sjList"></div>' +
      '<div id="sjNew"><input type="text" placeholder="مادة جديدة…" maxlength="40"><button type="button">أضف</button></div>' +
      '<button type="button" id="sjClose">إغلاق</button>';
    el.append(card);
    el.onclick = e => { if (e.target === el) el.remove(); };
    document.body.append(el);
    card.querySelector('.sjName').textContent = rec ? rec.name : 'اختار مادة، وهتتطبق على الملف اللي هتفتحه';
    const listEl = $('sjList');
    const cur = rec ? (rec.folder || '').trim() : '';
    const mk = (label, value) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (value === cur) b.classList.add('on');
      b.onclick = async () => {
        if (!rec) { el.remove(); return; }
        await setFolder(rec.id, value);
        el.remove();
        refresh();
      };
      return b;
    };
    listEl.append(mk('بدون مادة', ''));
    subjects.forEach(s => listEl.append(mk(s, s)));
    $('sjClose').onclick = () => el.remove();
    const input = card.querySelector('#sjNew input');
    const addBtn = card.querySelector('#sjNew button');
    const doAdd = async () => {
      const v = input.value.trim();
      if (!v) return;
      if (rec) { await setFolder(rec.id, v); el.remove(); refresh(); return; }
      input.value = '';
      if (!listEl.textContent.includes(v)) listEl.append(mk(v, v));
    };
    addBtn.onclick = doAdd;
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); doAdd(); } };
  }

  const lib = $('library');
  let t = 0;
  if (lib) new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 350); }).observe(lib, {childList: true});
  paint();
  window.__sha3rawySubjects = {paint, sheet};
})();
