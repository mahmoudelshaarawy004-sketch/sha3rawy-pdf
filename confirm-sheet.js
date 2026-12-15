/* تأكيد جوه التطبيق بدل نافذة المتصفح (confirm).
   في التطبيق المثبّت (standalone) النوافذ دي مش بتظهر أصلاً، فالأزرار كانت بتسكت
   من غير ما تعمل حاجة — زي «مسح الصفحة» و«حذف الملف». */
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #cfWrap{position:fixed;inset:0;z-index:131;display:none;align-items:center;justify-content:center;
    background:rgba(9,14,24,.42);padding:18px;direction:rtl}
  #cfWrap.on{display:flex}
  #cfCard{width:min(360px,100%);background:var(--surface,#fff);border-radius:18px;padding:16px;
    box-shadow:0 18px 40px rgba(6,10,20,.32);font:600 14px/1.55 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;
    display:grid;gap:14px;color:#22303f}
  #cfMsg{word-break:break-word}
  #cfRow{display:flex;gap:8px}
  #cfRow button{flex:1;border:0;border-radius:12px;padding:12px;font:700 13.5px inherit;background:#eef1f7;color:#142638}
  #cfRow #cfOk{background:#d92d20;color:#fff}
  #cfRow #cfOk.safe{background:#315de7}
  body.dark #cfCard{background:#171f30;color:#eef2f8}
  body.dark #cfRow button{background:#243044;color:#eef2f8}
  `;
  document.head.append(css);

  let wrap = null, done = null, lastFocus = null;

  function build() {
    if (wrap) return;
    wrap = document.createElement('div');
    wrap.id = 'cfWrap';
    wrap.innerHTML = '<div id="cfCard" role="dialog" aria-modal="true">'
      + '<div id="cfMsg"></div>'
      + '<div id="cfRow"><button type="button" id="cfOk"></button>'
      + '<button type="button" id="cfCancel">إلغاء</button></div></div>';
    wrap.addEventListener('click', e => { if (e.target === wrap) finish(false); });
    wrap.querySelector('#cfOk').onclick = () => finish(true);
    wrap.querySelector('#cfCancel').onclick = () => finish(false);
    document.body.append(wrap);
  }

  function finish(v) {
    const r = done;
    done = null;
    if (wrap) wrap.classList.remove('on');
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
    if (r) r(v);
  }

  window.__sha3rawyConfirm = function (msg, okLabel, opts) {
    return new Promise(res => {
      build();
      wrap.querySelector('#cfMsg').textContent = msg;
      const ok = wrap.querySelector('#cfOk');
      ok.textContent = okLabel || 'تأكيد';
      ok.classList.toggle('safe', !!(opts && opts.safe));
      done = res;
      lastFocus = document.activeElement;
      wrap.classList.add('on');
      try { ok.focus(); } catch (e) {}
    });
  };

  window.addEventListener('keydown', e => { if (e.key === 'Escape' && done) finish(false); });
})();
