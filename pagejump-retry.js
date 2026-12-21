/* القفز لصفحة برقم: التطبيق بيسيب الطلب لو القارئ لسه بيجهّز (busy)، فأول مرة
   تكتب رقم صفحة بعد ما تفتح محاضرة كبيرة مفيش أي حاجة بتحصل — لازم تكتبه تاني.
   هنا بنعيد الطلب كل ١٥٠ مللي لحد ما العدّاد يوصل للصفحة. مش بنقصّ الرقم على
   عدد صفحات الملف القديم لأن التطبيق نفسه بيقصّه على عدد صفحات الملف المفتوح. */
(() => {
  const $ = id => document.getElementById(id);
  const MAX_TRIES = 12;
  let want = 0, tries = 0, timer = 0, mine = false;

  function cur() {
    const m = /^(\d+)/.exec((($('page') && $('page').textContent) || '').trim());
    return m ? Number(m[1]) : 0;
  }
  function stop() { want = 0; tries = 0; clearTimeout(timer); }

  function fire() {
    const j = $('pagejump');
    if (!j || !want) { stop(); return; }
    const shown = cur();
    if (shown && Math.abs(shown - want) <= 1) { stop(); return; }
    if (tries++ >= MAX_TRIES) { stop(); return; }
    mine = true;
    j.value = String(want);
    j.dispatchEvent(new Event('change', { bubbles: true }));
    mine = false;
    clearTimeout(timer);
    timer = setTimeout(fire, 150);
  }

  document.addEventListener('change', e => {
    if (mine) return;
    const t = e.target;
    if (!t || t.id !== 'pagejump') return;
    const n = Math.max(1, Number(t.value) || 0);
    if (!n) return;
    if (Math.abs(cur() - n) <= 1) { stop(); return; }
    want = n; tries = 0;
    clearTimeout(timer);
    timer = setTimeout(fire, 180);
  }, true);

  window.__sha3rawyPageJump = { pending: () => want };
})();
