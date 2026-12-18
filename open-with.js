/* فتح ملف من برّه التطبيق: من مدير ملفات الموبايل («افتح بواسطة») أو من مشاركة
   الملف. المتصفح بيسلّم الملف في launchQueue، وبنحطه في نفس مسار الاستيراد اللي
   التطبيق بيستخدمه (زرار «＋ PDF»)، فبيدخل المكتبة ويتفتح على طول. */
(() => {
  const $ = id => document.getElementById(id);

  /* التطبيق بيخلص تحميل محرّك الـPDF بعد شوية، فبنستنى لحد ما يبقى جاهز
     قبل ما نسلّم الملف — وإلا الاستيراد بيضيع في أول ثانية من الفتح */
  async function ready() {
    for (let i = 0; i < 150; i++) {
      const b = $('boot');
      if (b && b.hidden && $('file')) return true;
      await new Promise(r => setTimeout(r, 200));
    }
    return !!$('file');
  }

  function feed(file) {
    const input = $('file');
    if (!input || !file) return false;
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', {bubbles: true}));
      return true;
    } catch (e) { return false; }
  }

  async function fromHandles(list) {
    const files = list || [];
    if (!files.length) return 0;
    if (!(await ready())) return 0;
    let n = 0;
    for (const h of files) {
      try {
        const f = await h.getFile();
        if (feed(f)) n++;
      } catch (e) {}
    }
    return n;
  }

  let booted = false;
  function boot() {
    if (booted) return;
    if (!('launchQueue' in window) || !window.launchQueue || !window.launchQueue.setConsumer) return;
    booted = true;
    try {
      window.launchQueue.setConsumer(params => {
        if (params && params.files && params.files.length) fromHandles(params.files);
      });
    } catch (e) { booted = false; }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1500);

  window.__sha3rawyOpenWith = {feed, fromHandles, ready};
})();
