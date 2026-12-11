/* sha3rawy: تثبيت التطبيق على الشاشة الرئيسية.
   - كروم/إيدج/أندرويد: بنمسك beforeinstallprompt وبنعرض زرار التثبيت بنفسنا.
   - آيفون/سفاري: التثبيت مش بيتعرض كزرار، فبنشرح الخطوات (زر المشاركة ← إضافة إلى الشاشة الرئيسية).
   - لو الرابط مفتوح جوه متصفح واتساب/فيسبوك/انستجرام: التثبيت مستحيل هناك، فبنقول له يفتحه في سفاري/كروم الأول.
   - لو التطبيق متثبت أصلاً (standalone) مفيش أي حاجة بتظهر. */
(() => {
  const KEY = 'installHint:v1';
  const HIDE_DAYS = 10;
  const standalone = () =>
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches);

  let deferred = null;
  let installed = false;
  try { installed = localStorage.getItem(KEY + ':done') === '1'; } catch (e) {}
  if (standalone() || installed) return;

  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|TikTok|MicroMessenger|Twitter/i.test(ua) ||
    (/Android/i.test(ua) && /\bwv\b/.test(ua));

  function dismissedRecently() {
    try {
      const t = Number(localStorage.getItem(KEY) || 0);
      return t && Date.now() - t < HIDE_DAYS * 864e5;
    } catch (e) { return false; }
  }

  const css = document.createElement('style');
  css.textContent = `
  #insBar{display:flex;align-items:center;gap:10px;margin:10px 0 4px;padding:10px 12px;
    border:1px solid var(--accent-soft,#eef1ff);background:var(--accent-soft,#eef1ff);
    border-radius:var(--radius,14px);color:var(--ink,#121a2b);font:400 13px/1.45 var(--font,system-ui)}
  #insBar .ico{flex:0 0 auto;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;
    background:var(--accent,#3b5bfd);color:#fff}
  #insBar .ico svg{width:16px;height:16px}
  #insBar .tx{flex:1 1 auto;min-width:0}
  #insBar .tx b{display:block;font-size:13.5px;font-weight:700}
  #insBar .tx small{color:var(--muted,#66738d);font-size:11.5px}
  #insBar .go{flex:0 0 auto;padding:8px 12px;border:0;border-radius:10px;background:var(--accent,#3b5bfd);
    color:var(--accent-ink,#fff);font:700 12.5px var(--font,system-ui)}
  #insBar .x{flex:0 0 auto;width:26px;height:26px;border:0;background:transparent;color:var(--muted,#66738d);
    font-size:15px;line-height:1}
  body.reading #insBar{display:none}
  #insWrap{position:fixed;inset:0;z-index:70;display:none;align-items:flex-end;justify-content:center;
    background:rgba(8,12,22,.45);backdrop-filter:blur(2px)}
  #insWrap.on{display:flex}
  #insCard{width:100%;max-width:440px;background:var(--surface,#fff);color:var(--ink,#121a2b);
    border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));
    box-shadow:var(--shadow-lg,0 -8px 30px rgba(0,0,0,.25));font:400 14px/1.6 var(--font,system-ui);
    animation:insUp .22s ease-out}
  @keyframes insUp{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}
  #insCard h3{margin:0 0 4px;font-size:16px}
  #insCard p{margin:0 0 12px;color:var(--muted,#66738d);font-size:13px}
  #insCard ol{margin:0;padding:0;list-style:none;display:grid;gap:10px}
  #insCard li{display:flex;gap:10px;align-items:flex-start}
  #insCard li svg{width:15px;height:15px;display:inline-block;vertical-align:-2px}
  #insCard .n{flex:0 0 22px;height:22px;border-radius:50%;background:var(--accent-soft,#eef1ff);
    color:var(--accent,#3b5bfd);font-weight:700;font-size:12px;display:grid;place-items:center;margin-top:2px}
  #insCard b{font-weight:700}
  #insClose{margin-top:14px;width:100%;padding:11px;border:1px solid var(--line,#e2e8f2);border-radius:12px;
    background:transparent;color:var(--ink,#121a2b);font:600 14px var(--font,system-ui)}
  `;
  document.head.append(css);

  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v11m0 0l-4-4m4 4l4-4"/><path d="M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"/></svg>';
  const shareIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 12H5a2 2 0 00-2 2v6a2 2 0 002 2h14a2 2 0 002-2v-6a2 2 0 00-2-2h-1"/></svg>';

  const bar = document.createElement('div');
  bar.id = 'insBar';
  bar.innerHTML = '<span class="ico">' + icon + '</span>' +
    '<span class="tx"><b>ثبّت التطبيق على شاشتك</b><small>يفتح أسرع، وملفاتك معاك، ومن غير شريط متصفح</small></span>' +
    '<button class="go" type="button">تثبيت</button><button class="x" type="button" aria-label="إغلاق">✕</button>';

  const wrap = document.createElement('div');
  wrap.id = 'insWrap';
  wrap.innerHTML = '<div id="insCard"></div>';
  document.body.append(wrap);
  const card = wrap.firstChild;

  function sheet() {
    const steps = [];
    if (inApp) {
      steps.push('التثبيت مش شغال جوه متصفح واتساب أو فيسبوك. افتح الرابط في <b>سفاري</b> أو <b>كروم</b> من قائمة (⋯) اللي فوق.');
    }
    if (isIOS) {
      steps.push('اضغط زر <b>المشاركة</b> ' + shareIcon + ' اللي في شريط سفاري تحت (المربع اللي فيه سهم لفوق).');
      steps.push('انزل في قائمة المشاركة نفسها واختار <b>إضافة إلى الصفحة الرئيسية</b>.');
      steps.push('اضغط <b>إضافة</b> فوق، وهتلاقي التطبيق على شاشتك زي أي تطبيق.');
    } else {
      steps.push('اضغط <b>⋮</b> فوق على يمين المتصفح.');
      steps.push('اختار <b>تثبيت التطبيق</b>؛ ولو مش موجودة، هتلاقي <b>إضافة إلى الشاشة الرئيسية</b> جوه قائمة المشاركة.');
      steps.push('أكّد <b>تثبيت</b>، وهيفتح بعدها في نافذة لوحده زي أي تطبيق.');
    }
    card.innerHTML = '<h3>ثبّت التطبيق على شاشتك</h3>' +
      '<p>يفتح أسرع، وملفاتك تفضل معاك، ومفيش شريط متصفح.</p><ol>' +
      steps.map((s, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + s + '</span></li>').join('') +
      '</ol><button id="insClose">تمام</button>';
    wrap.classList.add('on');
    card.querySelector('#insClose').onclick = () => wrap.classList.remove('on');
  }

  function mount() {
    const panel = document.querySelector('#libraryPanel');
    const intro = panel && panel.querySelector('.intro');
    if (intro && intro.parentNode) intro.parentNode.insertBefore(bar, intro.nextSibling);
    else document.body.append(bar);
  }
  mount();

  bar.querySelector('.go').addEventListener('click', async () => {
    if (deferred) {
      try {
        deferred.prompt();
        const res = await deferred.userChoice;
        deferred = null;
        if (res && res.outcome === 'accepted') { hide(true); return; }
        /* لو قفل نافذة التثبيت بنفسه: الزرار يفضل مكانه عشان يقدر يجرب تاني */
        return;
      } catch (e) { deferred = null; }
    }
    sheet();
  });
  bar.querySelector('.x').addEventListener('click', () => hide(false));

  wrap.addEventListener('click', e => { if (e.target === wrap) wrap.classList.remove('on'); });

  function hide(forever) {
    bar.remove();
    wrap.remove();
    try { localStorage.setItem(KEY + (forever ? ':done' : ''), forever ? '1' : String(Date.now())); } catch (e) {}
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener('appinstalled', () => {
    try { localStorage.setItem(KEY + ':done', '1'); } catch (e) {}
    bar.remove(); wrap.remove();
  });

  if (dismissedRecently()) { bar.remove(); wrap.remove(); return; }
})();
