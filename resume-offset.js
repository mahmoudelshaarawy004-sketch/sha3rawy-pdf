/* كمّل من نفس المكان: التطبيق بيفتكر رقم الصفحة، لكن في القراءة المتصلة
   الصفحة الواحدة أطول من الشاشة، فكان بيرجعك لأول الصفحة وتفقد مكانك جواها.
   الموديول ده بيحفظ نسبة المكان جوه الصفحة ويرجّعك عليه. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const name = () => ((($('title') || {}).textContent) || '').trim();
  const curPage = () => +(((($('page') || {}).textContent) || '').split('/')[0].trim()) || 0;
  const cpEl = n => document.querySelector('#continuousPages .cp[data-page="' + n + '"]');
  const vp = () => $('viewport');
  const inContinuous = () => { const v = vp(); return !!(v && v.classList.contains('continuous')); };

  let lastSave = 0;
  let restoredFor = '';
  let restoring = false;

  function savePos() {
    if (!document.body.classList.contains('reading') || !inContinuous()) return;
    const nm = name(), n = curPage();
    if (!nm || !n) return;
    const v = vp(), cp = cpEl(n);
    if (!v || !cp) return;
    const vr = v.getBoundingClientRect(), cr = cp.getBoundingClientRect();
    if (!cr.height) return;
    const frac = Math.min(1, Math.max(0, (vr.top - cr.top) / cr.height));
    write('resume:' + nm, {page: n, frac: +frac.toFixed(3), at: Date.now()});
  }

  function tryRestore() {
    if (restoring || !document.body.classList.contains('reading') || !inContinuous()) return;
    const nm = name();
    if (!nm || restoredFor === nm) return;
    const saved = read('resume:' + nm, null);
    if (!saved || !saved.page || saved.page !== curPage()) return;
    const cp = cpEl(saved.page);
    if (!cp || !cp.getBoundingClientRect().height) return;
    const v = vp();
    restoring = true;
    requestAnimationFrame(() => {
      const vr = v.getBoundingClientRect(), cr = cp.getBoundingClientRect();
      const delta = Math.round(cr.top - vr.top) + Math.round(cr.height * (saved.frac || 0));
      if (Math.abs(delta) > 8) v.scrollTop += delta;
      restoredFor = nm;
      setTimeout(() => { restoring = false; }, 500);
    });
  }

  function mount() {
    const v = vp();
    if (!v || v.dataset.resumeHook) return;
    v.dataset.resumeHook = '1';
    v.addEventListener('scroll', () => {
      const now = Date.now();
      if (now - lastSave < 500) return;
      lastSave = now;
      savePos();
    }, {passive: true});
    setInterval(() => { tryRestore(); }, 600);
    const t = $('title');
    if (t) {
      new MutationObserver(() => { restoredFor = ''; setTimeout(tryRestore, 800); })
        .observe(t, {childList: true, characterData: true, subtree: true});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  setTimeout(mount, 1500);
  setTimeout(mount, 4000);

  window.__sha3rawyResume = {savePos, tryRestore, key: () => 'resume:' + name(), read};
})();
