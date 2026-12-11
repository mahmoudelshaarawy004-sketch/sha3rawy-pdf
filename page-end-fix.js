/* آخر صفحات الملف كانت مش بتتحسب: في العرض المتصل، العداد بيقول آخر صفحة
   "29 / 31" لأن آخر صفحتين مش بيوصلوا لأول الشاشة. الحل: نزوّد مسافة تحت
   آخر صفحة قد الشاشة، فتبقى آخر صفحة تقدر تطلع لفوق والعداد يقراها صح. */
(() => {
  const $ = id => document.getElementById(id);

  function pad() {
    const vp = $('viewport');
    const pages = $('continuousPages');
    if (!vp || !pages || !pages.classList.contains('on')) return;
    const last = pages.lastElementChild;
    if (!last) return;
    const h = last.getBoundingClientRect().height || 0;
    if (!h) return;
    const extra = Math.max(0, Math.round(vp.clientHeight - h + 8));
    if (extra) vp.style.setProperty('padding-bottom', extra + 'px', 'important');
  }

  function watch() {
    const pages = $('continuousPages');
    if (!pages) return;
    const tick = () => { if (pages.classList.contains('on')) pad(); };
    new MutationObserver(tick).observe(pages, { childList: true });
    const vp = $('viewport');
    if (vp) vp.addEventListener('resize', tick);
    window.addEventListener('resize', tick);
    setInterval(tick, 1200);
    tick();
  }

  /* لما نخرج من العرض المتصل نرجّع المسافة زي ما كانت */
  function unpatch() {
    const vp = $('viewport');
    const pages = $('continuousPages');
    if (vp && pages && !pages.classList.contains('on')) vp.style.removeProperty('padding-bottom');
  }
  setInterval(unpatch, 1500);

  /* الدوران أو تغيير عرض النافذة: العرض المتصل ماكانش بيعيد الرسم، فالصفحة
     تفضل بعرض الشاشة القديمة وتطلع صغيرة في اللاندسكيب. بنعيد الرسم على نفس الصفحة. */
  async function relayout() {
    if (!document.body.classList.contains('reading')) return;
    const pages = $('continuousPages');
    const on = pages && pages.classList.contains('on');
    const btn = $('continuous');
    if (on && btn) {
      /* العرض المتصل بيرسم كل صفحة على عرض الشاشة وقت ما بتتضاف، فمفيش إعادة رسم
         لما النافذة تتغير: نقفله ونفتحه تاني على العرض الجديد */
      btn.click();
      await new Promise(r => setTimeout(r, 260));
      btn.click();
      return;
    }
    const j = $('pagejump');
    if (!j) return;
    const v = j.value;
    j.value = v;
    j.dispatchEvent(new Event('change', {bubbles: true}));
  }
  let rt = null, lastW = window.innerWidth;
  function onResize() {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(relayout, 260);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => { clearTimeout(rt); rt = setTimeout(relayout, 340); });

  watch();
})();
