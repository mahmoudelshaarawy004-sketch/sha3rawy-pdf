/* sha3rawy AI — شات جوه التطبيق، من المحاضرة المفتوحة بس.
   - مفيش مفتاح هنا: كل النداءات بتروح لوسيط (Apps Script) شايل المفتاح في Script Properties.
   - حارس حتمي قبل أي نداء: كلمة السؤال لازم تكون موجودة في نص المحاضرة، وإلا «مش موجودة في المحاضرة»
     من غير ما نكلّم الموديل خالص.
   - الشات بيتخزن على الجهاز بس (localStorage)، ومفيش أي رفع للسيرفر. */
(() => {
  const $ = id => document.getElementById(id);
  const CHAT_KEY = 'ai:chat:v1';
  const DEVICE_KEY = 'ai:device:v1';
  const MODEL_NAME = 'gemini-3.5-flash-lite';       /* ← الاسم في مكان واحد */
  const PROXY_URL = 'https://script.google.com/macros/s/AKfycbzXb2Lgpqrg3nxsdwNwdxh4uWnXmvpMoxSAC_Odr8eyV6sbRuCYmxSij71K6JC8KFzNDA/exec';
  const MAX_CTX = 4000;      /* حروف السياق اللي تتبعت */
  const MAX_OUT = 700;       /* توكنز الرد */
  const MAX_MSGS = 60;       /* رسائل محفوظة على الجهاز */

  const proxy = () => (window.__sha3rawyAiProxy || PROXY_URL);
  const say = t => { const s = $('status'); if (s) s.textContent = t; };
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- التطبيع: نفس منطق بحث التطبيق (ه/ة، أ/ا، ى/ي …) ---------- */
  const norm = s => String(s || '').normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
    .replace(/\u0621/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').toLowerCase().trim();
  const flat = s => norm(s).replace(/\s+/g, '');
  const rev = s => [...s].reverse().join('');
  const reduce = s => flat(s).replace(/^(ال)+/, '').replace(/[اويى]/g, '');
  const hit = (text, term) => {
    const f = flat(text), q = flat(term);
    if (!q || q.length < 3) return false;
    return f.includes(q) || rev(f).includes(q) || f.includes(rev(q)) || reduce(f).includes(reduce(q));
  };

  /* كلمات السؤال المفتاحية (بدون كلمات وظيفية) */
  const STOP = new Set(('اشرح شرح لخص ملخص قول قولي يعني ايه إيه هو هي ده دي دا كده ازاي إزاي ليه ليش امتى متى فين فين ' +
    'الصفحة الصفحه صفحة المحاضرة المحاضره محاضرة الفقرة فقره دي ده دا من عن في على الى إلى مع أو او و ثم لكن بس كل ' +
    'what why how when where which who is are the and of to in on for with page lecture explain summarize summary ' +
    'please tell me about this that it english arabic بالانجليزي بالإنجليزي انجليزي عربي بالعربي').split(/\s+/));
  function keyTerms(q) {
    return [...new Set(norm(q).split(' ').filter(w => w.length >= 3 && !STOP.has(w)))];
  }

  /* ---------- نص المحاضرة / الصفحة ---------- */
  async function pagesOfOpen() {
    const ls = window.__sha3rawyLibrarySearch;
    const name = (($('title') || {}).textContent || '').trim();
    if (!name || !ls || !ls.pagesOf) return null;
    try { return { name, pages: await ls.pagesOf(name) }; } catch (e) { return null; }
  }
  const curPage = () => +(((($('page') || {}).textContent) || '').split('/')[0].trim()) || 0;
  /* لغة الرد = لغة السؤال: إنجليزي لو السؤال إنجليزي أو طلب صريح، وإلا عربي مصري */
  const wantLang = q => {
    const t = String(q || '');
    if (/(in english|english please|بالانجليزي|بالإنجليزي|انجليزي|إنجليزي)/i.test(t)) return 'en';
    if (/(in arabic|بالعربي|بالعربى|عربي)/i.test(t)) return 'ar';
    const ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
    const en = (t.match(/[A-Za-z]/g) || []).length;
    return en > ar ? 'en' : 'ar';
  };

  /* ---------- الحالة ---------- */
  let msgs = [];
  try { msgs = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]') || []; } catch (e) { msgs = []; }
  const saveMsgs = () => { try { localStorage.setItem(CHAT_KEY, JSON.stringify(msgs.slice(-MAX_MSGS))); } catch (e) {} };
  const deviceId = (() => {
    try {
      let d = localStorage.getItem(DEVICE_KEY);
      if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem(DEVICE_KEY, d); }
      return d;
    } catch (e) { return 'd-anon'; }
  })();

  /* ---------- الشكل ---------- */
  const css = `
  #aiBtn{display:flex;align-items:center;gap:6px;border:0;border-radius:12px;padding:8px 12px;
    background:linear-gradient(135deg,var(--accent,#3b5bfd),#7c5cff);color:#fff;font:700 13px var(--font,system-ui);
    box-shadow:var(--shadow-sm,0 1px 3px #10182812);white-space:nowrap}
  #aiBtn svg{width:16px;height:16px}
  #aiSheet{position:fixed;inset:0;z-index:220;background:var(--bg,#f4f6fb);display:none;flex-direction:column;
    font-family:var(--font,system-ui);color:var(--ink,#121a2b)}
  #aiSheet.on{display:flex}
  #aiSheet header{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--surface,#fff);
    border-bottom:1px solid var(--line,#e2e8f2)}
  #aiSheet header b{font-size:15px;font-weight:800;flex:1;line-height:1.2}
  #aiSheet header small{display:block;font-size:11px;color:var(--muted,#66738d);font-weight:600;margin-top:2px}
  #aiSheet header button{border:0;background:var(--accent-soft,#eef1ff);color:var(--accent,#3b5bfd);
    border-radius:10px;padding:7px 10px;font:700 12px var(--font,system-ui)}
  #aiCtx{margin:10px 12px 0;display:flex;align-items:center;gap:8px;background:var(--surface,#fff);
    border:1px solid var(--line,#e2e8f2);border-radius:12px;padding:9px 11px;font-size:12px;color:var(--muted,#66738d)}
  #aiCtx b{color:var(--ink,#121a2b);font-weight:700}
  #aiCtx button{margin-inline-start:auto;border:0;background:transparent;color:var(--muted,#66738d);font-size:15px}
  #aiBody{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
  .aiMsg{max-width:88%;padding:11px 13px;border-radius:16px;font-size:14px;line-height:1.75;white-space:pre-wrap}
  .aiMsg.u{align-self:flex-start;background:var(--accent,#3b5bfd);color:#fff;border-bottom-left-radius:6px}
  .aiMsg.a{align-self:flex-end;background:var(--surface,#fff);border:1px solid var(--line,#e2e8f2);
    box-shadow:var(--shadow-sm,0 1px 3px #10182812);border-bottom-right-radius:6px}
  .aiMsg .meta{display:block;margin-top:6px;font-size:11px;color:var(--muted,#66738d)}
  .aiMsg .row{display:flex;gap:8px;margin-top:8px}
  .aiMsg .row button{border:0;background:var(--accent-soft,#eef1ff);color:var(--accent,#3b5bfd);border-radius:8px;padding:5px 9px;font:700 11px var(--font,system-ui)}
  #aiChips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}
  #aiChips button{border:1px solid var(--line,#e2e8f2);background:var(--surface,#fff);color:var(--ink,#121a2b);
    border-radius:999px;padding:9px 13px;font:600 12.5px var(--font,system-ui)}
  #aiBanner{margin:0 12px 8px;border-radius:12px;padding:10px 12px;font:700 12.5px var(--font,system-ui);display:none}
  #aiBanner.on{display:block}
  #aiBanner.warn{background:#fff4e5;color:#8a4b00;border:1px solid #ffd9a8}
  #aiBanner.err{background:#fdecec;color:#a01b1b;border:1px solid #f7c9c9}
  #aiFoot{display:flex;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-top:1px solid var(--line,#e2e8f2);align-items:flex-end}
  #aiFoot textarea{flex:1;resize:none;border:1px solid var(--line,#e2e8f2);border-radius:14px;padding:11px 12px;
    font:14px var(--font,system-ui);background:var(--bg,#f4f6fb);color:var(--ink,#121a2b);height:44px;max-height:120px}
  #aiFoot .send{width:44px;height:44px;border:0;border-radius:14px;background:var(--accent,#3b5bfd);color:#fff;display:grid;place-items:center;font-size:16px}
  #aiFoot .send[disabled]{opacity:.45}
  #aiNote{padding:0 12px 10px;font-size:10.5px;color:var(--muted,#66738d);text-align:center;background:var(--surface,#fff)}
  `;
  const style = document.createElement('style'); style.id = 'aiStyle'; style.textContent = css;
  document.head.append(style);

  /* ---------- الشيت ---------- */
  function buildSheet() {
    if ($('aiSheet')) return;
    const d = document.createElement('div');
    d.id = 'aiSheet';
    d.innerHTML = `
      <header>
        <button type="button" id="aiClose">✕</button>
        <b>sha3rawy AI<small>بيجاوب من المحاضرة اللي فاتحة بس</small></b>
        <button type="button" id="aiNew">محادثة جديدة</button>
      </header>
      <div id="aiCtx" hidden></div>
      <div id="aiBody"></div>
      <div id="aiBanner"></div>
      <div id="aiFoot"><textarea id="aiInput" placeholder="اكتب سؤالك…" rows="1"></textarea>
        <button class="send" id="aiSend" type="button" aria-label="إرسال">➤</button></div>
      <div id="aiNote">شاتك محفوظ على جهازك بس · مجاني · مش بيترفع على أي سيرفر</div>`;
    document.body.append(d);
    $('aiClose').onclick = () => d.classList.remove('on');
    $('aiNew').onclick = () => { msgs = []; saveMsgs(); render(); };
    $('aiSend').onclick = () => submit();
    $('aiInput').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
    });
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-ai]');
      if (!b) return;
      const k = b.dataset.ai;
      if (k === 'copy') { const t = b.closest('.aiMsg').querySelector('.txt').textContent; navigator.clipboard?.writeText(t).then(() => { b.textContent = 'تم النسخ'; }, () => {}); }
      else if (k === 'note') {
        const box = b.closest('.aiMsg');
        const txt = box.querySelector('.txt').textContent;
        const pg = parseInt(box.dataset.page || '', 10) || curPage();
        b.disabled = true; b.textContent = 'بيحفظ…';
        saveNote(txt, pg).then(key => {
          if (key) {
            b.textContent = 'اتحفظ في صفحة ' + pg;
            /* نعرض الملاحظة في صندوق الملاحظات على طول، عشان الطالب يشوفها مش بس يتقاله اتحفظت */
            try {
              const nb = $('note');
              if (nb) { let v = localStorage.getItem(key); try { v = JSON.parse(v) || ''; } catch (e) {} nb.value = v || nb.value; }
            } catch (e) {}
            try { dToast('اتحفظت في ملاحظات صفحة ' + pg); } catch (e) {}
          } else {
            b.textContent = 'مش قادر أحفظ'; b.disabled = false;
            try { dToast('مش قادر أحفظ الملاحظة — جرّب تاني'); } catch (e) {}
          }
        });
      }
      else if (k === 'suggest') { const q = b.textContent; $('aiInput').value = q; submit(); }
    });
  }
  function banner(kind, text) {
    const b = $('aiBanner'); if (!b) return;
    b.className = 'on ' + kind; b.textContent = text;
  }
  function clearBanner() { const b = $('aiBanner'); if (b) { b.className = ''; b.textContent = ''; } }

  function render() {
    buildSheet();
    const body = $('aiBody'); if (!body) return;
    const name = (($('title') || {}).textContent || '').trim();
    const open = document.body.classList.contains('reading') && name;
    const ctx = $('aiCtx');
    if (ctx) {
      if (open) {
        ctx.hidden = false;
        ctx.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>
          <b>${esc(name)}</b> · صفحة ${curPage()} <button type="button" id="aiCtxX" aria-label="بدون محاضرة">✕</button>`;
        const x = $('aiCtxX'); if (x) x.onclick = () => { ctx.dataset.off = '1'; ctx.hidden = true; };
      } else { ctx.hidden = true; }
    }
    body.replaceChildren();
    if (!msgs.length) {
      const hi = document.createElement('div');
      hi.className = 'aiMsg a';
      hi.innerHTML = `<span class="txt">أهلاً، أنا sha3rawy AI — مساعدك في المحاضرة. اسألني أي حاجة، أو دوس على واحد من الاقتراحات.</span>`;
      body.append(hi);
      const chips = document.createElement('div');
      chips.id = 'aiChips';
      const list = open ? ['اشرح الصفحة دي', 'لخّص المحاضرة', 'ترجم الفقرة', 'امتحنّي في الصفحة'] : ['إيه هو الجهاز الهضمي؟', 'اشرح قرحة المعدة'];
      list.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.dataset.ai = 'suggest'; b.textContent = t; chips.append(b); });
      body.append(chips);
    } else {
      msgs.forEach(m => body.append(bubble(m)));
      body.scrollTop = body.scrollHeight;
    }
  }
  function bubble(m) {
    const d = document.createElement('div');
    d.className = 'aiMsg ' + (m.role === 'u' ? 'u' : 'a');
    if (m.page) d.dataset.page = String(m.page);
    d.innerHTML = `<span class="txt" dir="auto">${esc(m.text)}</span>` +
      (m.role === 'u' ? '' :
        `<span class="meta">${m.page ? 'من صفحة ' + m.page : (m.local ? 'من غير المحاضرة' : (m.unverified ? 'من المحاضرة (من غير تحقق حرفي)' : ''))}</span>` +
        (m.local ? '' : `<span class="row"><button type="button" data-ai="copy">نسخ</button>
         <button type="button" data-ai="note">احفظ في ملاحظات المحاضرة</button></span>`));
    return d;
  }

  /* ---------- حفظ رد المساعد في ملاحظات المحاضرة ---------- */
  function openDB() {
    return new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open('studypdf', 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  /* بنكتب في نفس مفتاح الملاحظات اللي التطبيق بيقرا منه: note:<fileId>:<page> */
  async function saveNote(text, page) {
    try {
      const clean = (text || '').trim();
      if (!clean) return '';
      const name = (($('title') || {}).textContent || '').trim();
      if (!name) return '';
      const db = await openDB();
      const all = await new Promise((res, rej) => {
        const t = db.transaction('pdf', 'readonly');
        const q = t.objectStore('pdf').getAll();
        q.onsuccess = () => res(q.result || []);
        q.onerror = () => rej(q.error);
      });
      db.close();
      const rec = all.filter(x => x.name === name).sort((a, b) => (b.last || 0) - (a.last || 0))[0];
      if (!rec) return '';
      const key = 'note:' + rec.id + ':' + (page || 1);
      /* التطبيق بيخزّن الملاحظة كـJSON وبقراها بـJSON.parse — لازم نكتب بنفس الشكل */
      const raw = localStorage.getItem(key);
      let old = '';
      try { old = JSON.parse(raw) || ''; } catch (e) { old = raw || ''; }
      if (typeof old !== 'string') old = String(old || '');
      if (old.indexOf(clean) >= 0) return key;                /* متحفظ قبل كده */
      const val = (old.trim() ? old.trimEnd() + '\n\n' : '') + '— من sha3rawy AI —\n' + clean;
      localStorage.setItem(key, JSON.stringify(val));
      let back = '';
      try { back = JSON.parse(localStorage.getItem(key)) || ''; } catch (e) { back = ''; }
      return back === val ? key : '';
    } catch (e) {
      return '';
    }
  }
  window.__sha3rawyAiSaveNote = saveNote;

  /* ---------- الحارس الحتمي ---------- */
  async function guard(q, page) {
    const open = document.body.classList.contains('reading') && (($('title') || {}).textContent || '').trim();
    const data = await pagesOfOpen();
    if (!data || !data.pages || !data.pages.length) return open ? { ok: false, reason: 'unreadable' } : { ok: true, mode: 'general', ctx: '' };
    const terms = keyTerms(q);
    const aboutPage = /(الصفحه|الصفحة|هالصفحة|هذه الصفحه|this page|this lecture|the lecture|explain|summar|translate|شرح|لخص|ترجم)/i.test(q);
    const pageText = (data.pages[page - 1] || '');
    const allText = data.pages.join(' ');
    const inPage = terms.filter(t => hit(pageText, t));
    const inDoc = terms.filter(t => hit(allText, t));
    if (terms.length && !inDoc.length) {
      /* سؤال بلغة غير لغة المحاضرة: الحارس الحرفي مش بيقدر يتحقق، فبنعدّي وبنعلّم الرد
         إنه من غير تحقق حرفي (والموديل مطالب يقتبس أو يقول مش موجودة). */
      const qArabic = /[\u0600-\u06FF]/.test(q);
      const textArabic = /[\u0600-\u06FF]/.test(allText.slice(0, 400));
      /* سؤال عن مصطلح بلغة غير لغة المحاضرة: مفيش تحقق حتمي → بنرفض بدل ما نجاوب غلط */
      if (qArabic !== textArabic) return { ok: false, reason: 'crosslang', term: terms[0], page, name: data.name };
      return { ok: false, reason: 'absent', term: terms[0], page, name: data.name };
    }
    if (!terms.length && aboutPage) return { ok: true, mode: 'page', ctx: pageText, page, name: data.name, term: '' };
    const usePage = inPage.length ? pageText : allText;
    return { ok: true, mode: inPage.length ? 'page' : 'doc', ctx: usePage, page, name: data.name, term: inPage[0] || terms[0] || '' };
  }

  /* ---------- الإرسال ---------- */
  let busy = false;
  async function submit() {
    if (busy) return;
    const inp = $('aiInput'); const q = (inp.value || '').trim();
    if (!q) return;
    clearBanner();
    const offline = navigator.onLine === false;
    msgs.push({ role: 'u', text: q, at: Date.now() });
    saveMsgs(); inp.value = ''; render();
    banner('warn', 'بيفكر…');
    if (offline) { banner('err', 'المساعد محتاج نت عشان يشتغل. المحاضرات شغالة عادي أوفلاين.'); return; }
    const page = curPage();
    const g = await guard(q, page);
    if (!g.ok) {
      clearBanner();
      if (g.reason === 'unreadable') {
        banner('err', 'مش قادر أقرأ نص المحاضرة دي دلوقتي. لو الصفحة صورة، استخرج النص (OCR) الأول.');
        return;
      }
      if (g.reason === 'crosslang') {
        msgs.push({ role: 'a', text: `مش قادر أتأكد إن الكلمة دي في المحاضرة. اسألني عنها بالعربي، أو قولي «اشرح الصفحة دي».`, local: true, at: Date.now() });
        saveMsgs(); render(); return;
      }
      msgs.push({ role: 'a', text: `«${q}» — مش موجودة في المحاضرة. الكلمة «${g.term}» مش موجودة في نص «${g.name}».`, local: true, at: Date.now() });
      saveMsgs(); render(); return;
    }
    const ctx = (g.ctx || '').slice(0, MAX_CTX);
    busy = true; const send = $('aiSend'); if (send) send.disabled = true;
    banner('warn', 'بيفكر…');
    try {
      const res = await fetch(proxy(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ q, ctx, page, name: g.name || '', mode: g.mode, lang: wantLang(q), device: deviceId, model: (window.__sha3rawyAiModel || MODEL_NAME), maxOut: MAX_OUT })
      });
      const j = await res.json().catch(() => null);
      if (!j) throw new Error('bad-json');
      if (j.error === 'quota') { clearBanner(); banner('warn', 'خلصت حصة النهارده — جرّب تاني بكرة الصبح.'); }
      else if (j.error === 'busy') { clearBanner(); banner('warn', 'المساعد مشغول دلوقتي — جرّب بعد شوية.'); }
      else if (j.error) { clearBanner(); banner('err', 'حصلت مشكلة في المساعد. جرّب تاني.'); }
      else if (j.text) {
        clearBanner();
        msgs.push({ role: 'a', text: j.text, page: g.mode === 'page' ? page : null, unverified: !!g.unverified, at: Date.now() });
        saveMsgs(); render();
      } else { clearBanner(); banner('err', 'مفيش رد. جرّب تاني.'); }
    } catch (e) {
      clearBanner();
      banner('err', navigator.onLine === false
        ? 'المساعد محتاج نت عشان يشتغل. المحاضرات شغالة عادي أوفلاين.'
        : 'مش قادر أوصل للمساعد دلوقتي. جرّب تاني.');
    } finally {
      busy = false; const s2 = $('aiSend'); if (s2) s2.disabled = false;
    }
  }

  /* ---------- الزرار في المكتبة ---------- */
  function mountBtn() {
    if ($('aiBtn')) return;
    const labels = [...document.querySelectorAll('label[for="file"]')];
    const label = labels.find(l => l.closest('.intro')) || labels[labels.length - 1];
    if (!label) return;
    const b = document.createElement('button');
    b.id = 'aiBtn'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z"/><path d="M18 15l.9 2.3L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.7z"/></svg> sha3rawy AI';
    b.onclick = () => { buildSheet(); $('aiSheet').classList.add('on'); render(); };
    label.insertAdjacentElement('afterend', b);
  }
  mountBtn();
  setInterval(mountBtn, 1500);

  window.__sha3rawyAi = { open: () => { buildSheet(); $('aiSheet').classList.add('on'); render(); }, ask: q => { buildSheet(); $('aiSheet').classList.add('on'); render(); $('aiInput').value = q; return submit(); }, guard, keyTerms, model: MODEL_NAME };
})();
