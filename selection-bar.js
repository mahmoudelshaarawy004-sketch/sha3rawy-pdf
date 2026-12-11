/* sha3rawy: شريط الأدوات اللي بيطلع فوق النص المحدد (ترجمة / قاموس / نطق / حفظ / نسخ)
   بقى أكبر وأسهل في الدوس، وبعيد عن النص المحدد نفسه عشان ما يغطّيهوش. */
(() => {
  const $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `
  #context{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:9px;border-radius:16px;
    max-width:calc(100vw - 12px);box-shadow:0 14px 34px rgba(8,12,22,.34);background:#17243b}
  #context button{flex:1 1 auto;min-width:86px;min-height:44px;padding:11px 14px;border-radius:11px;
    font:700 14px/1.2 var(--font,system-ui);letter-spacing:.1px;background:rgba(255,255,255,.10);color:#fff}
  #context button:first-child{background:var(--accent,#315de7);color:#fff}
  #context button:active{transform:scale(.97)}
  @media (max-width:380px){
    #context{gap:7px;padding:8px}
    #context button{min-width:78px;min-height:46px;font-size:13.5px;padding:11px 10px}
  }
  `;
  document.head.append(css);

  /* لو الشريط طلع فوق النص المحدد أو تحته بشكل بيغطّيه، بنزحزحه بعيد عنه */
  function selRect() {
    try {
      const s = window.getSelection();
      if (!s || !s.rangeCount) return null;
      const r = s.getRangeAt(0).getBoundingClientRect();
      return r && (r.width || r.height) ? r : null;
    } catch (e) { return null; }
  }
  function fix(bar) {
    if (!bar || bar.hidden) return;
    const r = selRect();
    if (!r) return;
    const b = bar.getBoundingClientRect();
    const overlap = !(b.bottom < r.top - 4 || b.top > r.bottom + 4 || b.right < r.left - 4 || b.left > r.right + 4);
    if (!overlap) return;
    const vh = window.innerHeight;
    let top;
    if (b.top >= r.top) top = r.bottom + 12;            /* كان فوق النص → ينزل تحته */
    else top = r.top - b.height - 12;                    /* كان تحت النص → يطلع فوقه */
    if (top < 8 || top + b.height > vh - 8) {
      top = r.top > vh / 2 ? Math.max(8, r.top - b.height - 12) : Math.min(vh - b.height - 8, r.bottom + 12);
    }
    bar.style.top = Math.max(8, Math.min(vh - b.height - 8, top)) + 'px';
  }

  function watch() {
    const bar = $('context');
    if (!bar || bar.dataset.sb) return;
    bar.dataset.sb = '1';
    const obs = new MutationObserver(() => { if (!bar.hidden) requestAnimationFrame(() => fix(bar)); });
    obs.observe(bar, {attributes: true, attributeFilter: ['hidden', 'style']});
    document.addEventListener('selectionchange', () => { if (!bar.hidden) requestAnimationFrame(() => fix(bar)); });
    window.addEventListener('resize', () => fix(bar));
  }
  watch();
  setInterval(watch, 2000);
})();
