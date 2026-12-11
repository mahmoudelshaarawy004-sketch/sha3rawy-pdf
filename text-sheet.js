/* زرار "نص" في قائمة الأدوات كان بيفتح شريط النص القديم اللي مخفي، فمكانش
   بيحصل أي حاجة. بدله: ورقة بتعرض نص الصفحة مقروء (عربي متصل مش حروف مفكوكة)
   مع زرار نسخ. */
(() => {
  const $ = id => document.getElementById(id);
  const say = t => { const s = $('status'); if (s) s.textContent = t; };

  const css = document.createElement('style');
  css.textContent = `#tsSheet{position:fixed;inset:0;z-index:125;background:rgba(10,16,28,.45);display:flex;align-items:flex-end}
  #tsSheet .tsBox{width:100%;max-height:78vh;background:var(--surface,#fff);border-radius:20px 20px 0 0;display:flex;flex-direction:column;font:14px/1.6 system-ui;overflow:hidden}
  #tsSheet header{display:flex;align-items:center;gap:8px;padding:14px 16px 8px;font-weight:700}
  #tsSheet header span{flex:1;text-align:center}
  #tsSheet header button{border:0;background:transparent;font:inherit;font-weight:700;color:#5b6b7f}
  #tsSheet .tsText{flex:1;overflow:auto;padding:6px 18px 14px;white-space:pre-wrap;direction:rtl;text-align:right;color:var(--ink,#142638);font-size:15px}
  #tsSheet .tsBar{display:flex;gap:8px;padding:10px 16px 18px;border-top:1px solid #0001}
  #tsSheet .tsBar button{flex:1;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:700;background:#eef1f7;color:#142638}
  #tsSheet .tsBar button.primary{background:#315de7;color:#fff}
  #tsSheet .tsEmpty{color:#5b6b7f}`;
  document.head.append(css);

  /* النص العربي لما يطلع حروف مفكوكة (presentation forms) بنعيد تركيبه،
     ولو أصلاً نص عادي سايبه زي ما هو */
  const looksMangled = t => /[\uFE70-\uFEFF]/.test(t) ||
    ((t || '').match(/\s/g) || []).length > (t || '').replace(/\s/g, '').length * 0.5;

  function readable(t) {
    const api = window.__sha3rawyAr;
    try {
      if (api && api.unmangle && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(t || '') && looksMangled(t)) return api.unmangle(t);
    } catch (e) {}
    return t;
  }

  function close() { const el = $('tsSheet'); if (el) el.remove(); }

  function open() {
    if ($('tsSheet')) { close(); return; }
    const raw = ($('pagetext') && $('pagetext').value) || '';
    const text = readable(raw).trim();
    const el = document.createElement('div');
    el.id = 'tsSheet';
    el.innerHTML = '<div class="tsBox"><header><button type="button" class="tsX">✕</button><span>نص الصفحة</span><span style="flex:0"></span></header>' +
      '<div class="tsText">' + (text ? escapeHtml(text) : '<span class="tsEmpty">مفيش نص في الصفحة دي — لو الصفحة صورة، استخدم OCR من قائمة المزيد.</span>') + '</div>' +
      '<div class="tsBar"><button type="button" class="tsCopy primary">نسخ النص</button><button type="button" class="tsClose2">إغلاق</button></div></div>';
    document.body.append(el);
    el.onclick = e => { if (e.target === el || e.target.closest('.tsX') || e.target.closest('.tsClose2')) close(); };
    const copy = el.querySelector('.tsCopy');
    copy.onclick = async () => {
      if (!text) { say('مفيش نص في الصفحة دي'); return; }
      try { await navigator.clipboard.writeText(text); say('اتنسخ نص الصفحة'); }
      catch (e) { say('النسخ غير متاح في المتصفح ده'); }
    };
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest('#readerText')) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  }, true);

  window.__sha3rawyTextSheet = { open };
})();
