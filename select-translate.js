/* sha3rawy: الترجمة بالمحدِّد — تضغط أيقونة الترجمة فتفتح وضع اختيار فاضي،
   تمسح بإصبعك على الجزء اللي عايزه، وما بيتترجمش غير الجزء ده.
   (قبل كده كانت بتترجم الصفحة كلها على طول.) */
(() => {
  const $ = id => document.getElementById(id);
  let arming = false, start = null, overlay = null;

  const css = document.createElement('style');
  css.textContent = `
  #stHint{position:fixed;z-index:118;inset-inline:12px;top:calc(8px + env(safe-area-inset-top));display:none;align-items:center;gap:10px;
    background:var(--ink,#142638);color:#fff;border-radius:14px;padding:10px 12px;font:700 13px/1.4 var(--font,system-ui);
    box-shadow:0 10px 26px rgba(8,12,22,.3)}
  #stHint.on{display:flex}
  #stHint span{flex:1}
  #stHint button{border:0;border-radius:9px;padding:7px 11px;font:700 12.5px var(--font,system-ui);background:rgba(255,255,255,.16);color:#fff}
  #stOver{position:absolute;inset:0;z-index:7;touch-action:none;cursor:crosshair;display:none}
  #stOver.on{display:block}
  #stRect{position:absolute;border:2px dashed var(--accent,#315de7);background:rgba(49,93,231,.12);border-radius:4px;pointer-events:none;display:none}
  #stOut{position:fixed;z-index:125;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-height:52vh;display:none;
    flex-direction:column;background:var(--surface,#fff);border-radius:16px;box-shadow:0 18px 44px rgba(8,12,22,.28);
    border:1px solid var(--line,#e2e8f2);padding:12px}
  #stOut.on{display:flex}
  #stOut .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}
  #stOut .hd b{flex:1;font:800 13.5px var(--font,system-ui);color:var(--ink,#121a2b)}
  #stOut .hd button{border:0;background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);border-radius:9px;padding:6px 10px;font:700 12px var(--font,system-ui)}
  #stOut .src{font:600 11.5px/1.5 var(--font,system-ui);color:var(--muted,#66738d);margin-bottom:6px;max-height:3em;overflow:hidden}
  #stOut .tr{font:400 15px/1.7 var(--font,system-ui);color:var(--ink,#121a2b);overflow:auto;white-space:pre-wrap}
  `;
  document.head.append(css);

  const hint = document.createElement('div');
  hint.id = 'stHint';
  hint.innerHTML = '<span>امسح بإصبعك على الجزء اللي عايز تترجمه</span><button type="button" id="stCancel">إلغاء</button>';
  document.body.append(hint);

  const panel = document.createElement('div');
  panel.id = 'stOut';
  panel.innerHTML = '<div class="hd"><b>ترجمة الجزء المحدد</b><button type="button" id="stCopy">نسخ</button><button type="button" id="stClose">✕</button></div>' +
    '<div class="src" id="stSrc"></div><div class="tr" id="stTr"></div>';
  document.body.append(panel);

  const pageArea = () => {
    const cont = $('continuousPages');
    if (cont && cont.classList.contains('on')) return cont;
    return $('sheet');
  };

  function ensureOverlay() {
    const host = pageArea();
    if (!host) return null;
    let o = host.querySelector(':scope > #stOver');
    if (!o) {
      o = document.createElement('div');
      o.id = 'stOver';
      const r = document.createElement('div');
      r.id = 'stRect';
      o.append(r);
      host.append(o);
    }
    return o;
  }
  function clearRect() { const r = $('stRect'); if (r) r.style.display = 'none'; }

  function arm() {
    const o = ensureOverlay();
    if (!o) return;
    arming = true;
    overlay = o;
    o.classList.add('on');
    hint.classList.add('on');
    clearRect();
    o.onpointerdown = down;
    o.onpointermove = move;
    o.onpointerup = up;
    o.onpointercancel = cancel;
  }
  function cancel() {
    arming = false;
    if (overlay) { overlay.classList.remove('on'); overlay.onpointerdown = overlay.onpointermove = overlay.onpointerup = null; }
    hint.classList.remove('on');
    clearRect();
  }

  function down(ev) {
    if (!arming) return;
    ev.preventDefault();
    const host = overlay.parentElement.getBoundingClientRect();
    start = {x: ev.clientX - host.left, y: ev.clientY - host.top};
    const r = $('stRect');
    r.style.display = 'block';
    r.style.left = start.x + 'px'; r.style.top = start.y + 'px';
    r.style.width = '0px'; r.style.height = '0px';
    try { overlay.setPointerCapture(ev.pointerId); } catch (e) {}
  }
  function move(ev) {
    if (!arming || !start) return;
    ev.preventDefault();
    const host = overlay.parentElement.getBoundingClientRect();
    const x = ev.clientX - host.left, y = ev.clientY - host.top;
    const r = $('stRect');
    r.style.left = Math.min(x, start.x) + 'px'; r.style.top = Math.min(y, start.y) + 'px';
    r.style.width = Math.abs(x - start.x) + 'px'; r.style.height = Math.abs(y - start.y) + 'px';
  }
  async function up(ev) {
    if (!arming || !start) return;
    const hostRect = overlay.parentElement.getBoundingClientRect();
    const x = ev.clientX - hostRect.left, y = ev.clientY - hostRect.top;
    const r = {left: Math.min(x, start.x), top: Math.min(y, start.y), width: Math.abs(x - start.x), height: Math.abs(y - start.y)};
    start = null;
    if (r.width < 18 || r.height < 12) return;
    const text = textIn(overlay.parentElement, hostRect, r);
    cancel();
    if (!text) {
      open('', 'مسحت على مكان مفيهوش نص. جرّب على سطر مكتوب، أو اعمل OCR للصفحة لو دي صورة.', 'مفيش نص في المنطقة دي');
      return;
    }
    await translatePicked(text);
  }

  function textIn(host, hostRect, r) {
    const spans = [...host.querySelectorAll('.textLayer span, .textLayer div')];
    const picked = [];
    for (const sp of spans) {
      const b = sp.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const l = b.left - hostRect.left, t = b.top - hostRect.top;
      if (!(l + b.width < r.left || l > r.left + r.width || t + b.height < r.top || t > r.top + r.height)) picked.push(sp);
    }
    let txt = picked.map(s => s.textContent || '').join(' ').replace(/\s+/g, ' ').trim();
    try {
      const ar = window.__sha3rawyAr;
      if (ar && ar.unmangle && /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(txt)) txt = ar.unmangle(txt);
    } catch (e) {}
    return txt;
  }

  const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  async function gtx(q, sl, tl) {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + sl + '&tl=' + tl + '&q=' + encodeURIComponent(q);
    const res = await fetch(url, {cache: 'no-store'});
    if (!res.ok) throw new Error('http');
    const j = await res.json();
    const out = (j && j[0] ? j[0].map(s => (s && s[0]) || '').join('') : '').trim();
    if (!out) throw new Error('empty');
    return out;
  }
  async function mymem(q, sl, tl) {
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + sl + '|' + tl;
    const res = await fetch(url, {cache: 'no-store'});
    const j = await res.json();
    const out = ((j && j.responseData && j.responseData.translatedText) || '').trim();
    if (!out) throw new Error('empty');
    return out;
  }

  function open(src, text, title) {
    if ($('stSrc')) $('stSrc').textContent = src ? '«' + src.slice(0, 160) + '»' : '';
    if ($('stTr')) $('stTr').textContent = text || '';
    panel.querySelector('.hd b').textContent = title || 'ترجمة الجزء المحدد';
    panel.classList.add('on');
  }

  async function translatePicked(text) {
    const toAr = !ARABIC.test(text);
    const sl = toAr ? 'en' : 'ar', tl = toAr ? 'ar' : 'en';
    open(text, 'بترجم…');
    let out = '';
    try { out = await gtx(text.slice(0, 1800), sl, tl); }
    catch (e) {
      try { out = await mymem(text.slice(0, 480), sl, tl); }
      catch (e2) {
        open(text, navigator.onLine === false ? 'محتاج نت عشان يترجم.' : 'خدمة الترجمة مش بترد دلوقتي، جرّب تاني.');
        return;
      }
    }
    open(text, out + '\n\nترجمة آلية — راجع المصطلحات الطبية.');
  }

  $('stCancel').onclick = cancel;
  $('stClose').onclick = () => { panel.classList.remove('on'); clearRect(); };
  $('stCopy').onclick = async () => {
    const t = $('stTr').textContent || '';
    try { await navigator.clipboard.writeText(t); $('stCopy').textContent = 'اتنسخ'; }
    catch (e) { $('stCopy').textContent = 'النسخ مش متاح'; }
    setTimeout(() => { $('stCopy').textContent = 'نسخ'; }, 1600);
  };

  function intercept(ev) {
    const b = ev.target.closest && ev.target.closest('#translate, #trxPage');
    if (!b) return;
    const term = ($('term') && $('term').value || '').trim();
    if (term && b.id === 'translate') return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (arming) cancel(); else arm();
  }
  window.addEventListener('click', intercept, true);

  document.addEventListener('click', ev => {
    if (!arming) return;
    if (ev.target.closest && ev.target.closest('#back, #next, #prev')) cancel();
  }, true);
  document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'pagejump' && arming) cancel(); }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && arming) cancel(); });
})();
