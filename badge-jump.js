/* الضغط على شارة العلامات في كارت الملف بيفتح الملف على أول صفحة معلّمة. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };

  const css = document.createElement('style');
  css.textContent = `.filecard .crBadge{cursor:pointer}
  .filecard .crBadge:active{filter:brightness(.94)}`;
  document.head.append(css);

  function firstPage(name) {
    const pages = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (k.indexOf('ann:') === 0) {
        if (k.slice(4).split(':')[0] !== name) continue;
        const arr = read(k, []);
        (Array.isArray(arr) ? arr : []).forEach(a => { const p = Number(a && a.page); if (p) pages.push(p); });
      } else if (k.indexOf('ink:') === 0) {
        const bits = k.slice(4).split(':');
        if (bits[0] !== name) continue;
        const strokes = read(k, []);
        const p = Number(bits[bits.length - 1]);
        if (p && Array.isArray(strokes) && strokes.length) pages.push(p);
      } else if (k.indexOf('note:') === 0) {
        const bits = k.slice(5).split(':');
        if (bits[0] !== name) continue;
        const p = Number(bits[bits.length - 1]);
        if (p && (localStorage.getItem(k) || '').trim()) pages.push(p);
      }
    }
    return pages.length ? Math.min.apply(null, pages) : 0;
  }

  async function jumpTo(n) {
    if (!n) return;
    for (let i = 0; i < 60; i++) {
      const vp = $('viewport'), cps = $('continuousPages');
      const on = cps && cps.classList.contains('on');
      if (on) {
        const cp = document.querySelector('#continuousPages .cp[data-page="' + n + '"]');
        if (cp && vp) {
          const delta = Math.round(cp.getBoundingClientRect().top - vp.getBoundingClientRect().top);
          if (Math.abs(delta) > 2) vp.scrollTop += delta;
          return;
        }
      } else if ($('reader') && document.body.classList.contains('reading')) {
        const j = $('pagejump');
        const shown = (($('page') && $('page').textContent) || '').trim();
        if (j && shown.indexOf(n + ' /') !== 0) {
          j.value = String(n);
          j.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (j) return;
      }
      await new Promise(r => setTimeout(r, 150));
    }
  }

  window.addEventListener('click', e => {
    const badge = e.target && e.target.closest ? e.target.closest('.filecard .crBadge') : null;
    if (!badge) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const card = badge.closest('.filecard');
    const name = ((card.querySelector('.filename') || {}).textContent || '').trim();
    if (!name) return;
    const target = firstPage(name);
    const openBtn = card.querySelector('button');
    if (openBtn) openBtn.click();
    if (!target) return;
    (async () => {
      for (let i = 0; i < 40; i++) {
        const t = ($('title') && $('title').textContent || '').trim();
        if (t === name) break;
        await new Promise(r => setTimeout(r, 150));
      }
      await new Promise(r => setTimeout(r, 500));
      jumpTo(target);
    })();
  }, true);

  window.__sha3rawyBadgeJump = { firstPage };
})();
