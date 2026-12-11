/* زرار عايم في القارئ بينقلك لأقرب صفحة عليها علامة، ويلف على الأول تاني. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };

  const css = document.createElement('style');
  css.textContent = `
  #jmFab{position:absolute;inset-inline-end:6px;top:50%;transform:translateY(-50%);z-index:7;display:none;
    align-items:center;gap:4px;border:1px solid var(--line,#e4e8ef);border-radius:999px;padding:6px 8px;
    background:var(--surface,#fff);color:var(--accent,#315de7);font-size:10.5px;font-weight:750;opacity:.94;
    box-shadow:0 3px 14px rgba(20,35,52,.16);white-space:nowrap}
  #jmFab.on{display:flex}
  #jmFab:active{filter:brightness(.95)}
  #jmFab svg{width:13px;height:13px;display:block}
  #jmFab small{font-weight:700;color:var(--muted);font-size:10.5px}
  `;
  document.head.append(css);

  const fab = document.createElement('button');
  fab.id = 'jmFab';
  fab.type = 'button';
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span id="jmTxt">0/0</span>';
  fab.title = 'روح لأقرب صفحة عليها علامة';
  fab.setAttribute('aria-label', 'روح لأقرب صفحة عليها علامة');

  function mount() {
    const reader = $('reader');
    if (!reader || $('jmFab')) return;
    reader.append(fab);
  }

  function name() { return (($('title') && $('title').textContent) || '').trim(); }
  function pagesFor(nm) {
    const set = new Set();
    if (!nm) return [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (k.indexOf('ann:') === 0) {
        if (k.slice(4).split(':')[0] !== nm) continue;
        const arr = read(k, []);
        (Array.isArray(arr) ? arr : []).forEach(a => { const p = Number(a && a.page); if (p) set.add(p); });
      } else if (k.indexOf('ink:') === 0 || k.indexOf('note:') === 0) {
        const pre = k.indexOf('ink:') === 0 ? 4 : 5;
        const bits = k.slice(pre).split(':');
        if (bits[0] !== nm) continue;
        const p = Number(bits[bits.length - 1]);
        if (!p) continue;
        if (pre === 4) { const st = read(k, []); if (Array.isArray(st) && st.length) set.add(p); }
        else if ((localStorage.getItem(k) || '').trim()) set.add(p);
      }
    }
    return [...set].sort((a, b) => a - b);
  }
  function currentPage() {
    const m = /^(\d+)/.exec((($('page') && $('page').textContent) || '').trim());
    return m ? Number(m[1]) : 1;
  }
  async function jump(n) {
    for (let i = 0; i < 40; i++) {
      const vp = $('viewport'), cps = $('continuousPages');
      if (cps && cps.classList.contains('on')) {
        const cp = document.querySelector('#continuousPages .cp[data-page="' + n + '"]');
        if (cp && vp) {
          vp.scrollTop += Math.round(cp.getBoundingClientRect().top - vp.getBoundingClientRect().top);
          return;
        }
      } else if (document.body.classList.contains('reading')) {
        const j = $('pagejump');
        if (j) { j.value = String(n); j.dispatchEvent(new Event('change', { bubbles: true })); return; }
      }
      await new Promise(r => setTimeout(r, 150));
    }
  }
  function paint() {
    mount();
    const nm = name();
    const list = pagesFor(nm);
    const reading = document.body.classList.contains('reading');
    if (!reading || !list.length) { fab.classList.remove('on'); return; }
    const cur = currentPage();
    let idx = 0;
    for (let i = 0; i < list.length; i++) if (list[i] <= cur) idx = i;
    const at = list.indexOf(cur) >= 0 ? idx + 1 : idx + 1;
    fab.classList.add('on');
    $('jmTxt').textContent = Math.min(at, list.length) + '/' + list.length;
    fab.dataset.pages = list.join(',');
  }

  window.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target.closest('#jmFab') : null;
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const list = (t.dataset.pages || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b);
    if (!list.length) return;
    const cur = currentPage();
    const next = list.find(p => p > cur) || list[0];
    jump(next).then(() => setTimeout(paint, 500));
  }, true);

  const page = $('page');
  if (page) new MutationObserver(() => paint()).observe(page, { childList: true, characterData: true, subtree: true });
  const title = $('title');
  if (title) new MutationObserver(() => setTimeout(paint, 600)).observe(title, { childList: true, characterData: true, subtree: true });
  setInterval(() => { if (document.body.classList.contains('reading')) paint(); }, 2000);
  setTimeout(paint, 1200);

  window.__sha3rawyMarkJump = { paint, pagesFor };
})();
