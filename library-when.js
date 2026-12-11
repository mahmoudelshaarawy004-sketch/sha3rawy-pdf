/* كروت المكتبة: «فتحته امبارح» بدل ما التاريخ يبقى مجهول. */
(() => {
  const $ = id => document.getElementById(id);

  const css = document.createElement('style');
  css.textContent = `.filecard .cwWhen{display:block;font-size:10.5px;font-weight:650;color:var(--muted);margin-top:2px;text-align:center}`;
  document.head.append(css);

  function when(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const startOf = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const days = Math.round((startOf(now) - startOf(d)) / 86400000);
    if (days <= 0) {
      const mins = Math.round((Date.now() - ts) / 60000);
      if (mins < 3) return 'فتحته دلوقتي';
      if (mins < 60) return 'فتحته من ' + mins + ' دقيقة';
      return 'فتحته النهاردة';
    }
    if (days === 1) return 'فتحته امبارح';
    if (days < 7) return 'فتحته من ' + days + ' أيام';
    if (days < 30) {
      const w = Math.round(days / 7);
      return 'فتحته من ' + (w === 1 ? 'أسبوع' : w + ' أسابيع');
    }
    return 'فتحته ' + d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
  }

  async function files() {
    try {
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open('studypdf', 1);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      return await new Promise((res, rej) => {
        const rq = db.transaction('pdf', 'readonly').objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) { return []; }
  }

  let running = false, again = false;
  async function paint() {
    if (running) { again = true; return; }
    running = true;
    try {
      const all = await files();
      const map = {};
      all.forEach(f => { map[f.name] = f.last || 0; });
      const lib = $('library');
      if (!lib) return;
      lib.querySelectorAll('.filecard').forEach(card => {
        const name = ((card.querySelector('.filename') || {}).textContent || '').trim();
        const txt = when(map[name]);
        let el = card.querySelector('.cwWhen');
        if (!txt) { if (el) el.remove(); return; }
        if (!el) {
          el = document.createElement('span');
          el.className = 'cwWhen';
          const meta = card.querySelector('.meta');
          if (meta && meta.parentElement) meta.after(el); else card.append(el);
        }
        if (el.textContent !== txt) el.textContent = txt;
      });
    } finally {
      running = false;
      if (again) { again = false; setTimeout(paint, 300); }
    }
  }

  const lib = $('library');
  if (lib) new MutationObserver(() => paint()).observe(lib, { childList: true });
  const panel = $('libraryPanel');
  if (panel) new MutationObserver(() => { if (!panel.hidden) setTimeout(paint, 600); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
  setTimeout(paint, 1200);

  window.__sha3rawyWhen = { paint, when };
})();
