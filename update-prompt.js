/* sha3rawy: نسخة ظاهرة + تنبيه تحديث — عشان مفيش حد يفضل يجرّب نسخة قديمة.
   بيقارن نسخة الصفحة اللي شغالة دلوقتي بنسخة عامل الخدمة المنشورة، ولو الجديدة
   أحدث بيطلع شريط «تحديث» بضغطة واحدة. */
(() => {
  const PAGE_VERSION = 156;
  const $ = id => document.getElementById(id);
  let reg = null, bar = null, chip = null, offered = false;

  const css = document.createElement('style');
  css.textContent = `
  #upChip{position:fixed;inset-inline-start:8px;bottom:84px;z-index:60;border:1px solid var(--line,#e2e8f2);
    background:rgba(255,255,255,.92);color:var(--muted,#66738d);border-radius:999px;padding:3px 8px;
    font:700 10.5px var(--font,system-ui);opacity:.8;backdrop-filter:blur(6px)}
  #upBar{position:fixed;inset-inline:10px;bottom:84px;z-index:126;display:none;align-items:center;gap:8px;
    background:var(--accent,#315de7);color:#fff;border-radius:14px;padding:10px 12px;
    box-shadow:0 8px 24px rgba(16,24,40,.24);font:700 12.5px var(--font,system-ui)}
  body.tools #upChip{display:none!important}
  #upBar.on{display:flex}
  #upBar span{flex:1}
  #upBar button{border:0;background:#fff;color:var(--accent,#315de7);border-radius:10px;padding:8px 12px;
    font:800 12.5px var(--font,system-ui)}
  `;
  document.head.append(css);

  async function swVersion() {
    try {
      const r = await fetch('sha3rawy-sw.js?ts=' + Date.now(), {cache: 'no-store'});
      const t = await r.text();
      const m = t.match(/study-v(\d+)/);
      return m ? Number(m[1]) : 0;
    } catch (e) { return 0; }
  }

  /* تنبيه التحديث من غير رقم نسخة: الرقم مكانه الشارة، والشارة بتقول النسخة اللي شغالة فعلاً.
     قبل كده كان بيكتب PAGE_VERSION + 1، فالصفحة اللي شغالة v128 كانت بتوري v129 ما نزلتش. */
  /* الشارة وشريط التحديث يقعدوا فوق أي شريط سفلي (شريط الصفحات، شريط الأدوات، شريط التنقل)
     بدل ما يغطوا زراير أو رقم صفحة. */
  function lift() {
    let top = innerHeight;
    document.querySelectorAll('.bar,nav,#pager').forEach(el => {
      if (!el.offsetParent) return;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.height < 260 && r.width > 60 && r.top > innerHeight * 0.5) top = Math.min(top, r.top);
    });
    const b = Math.max(84, Math.round(innerHeight - top + 6));
    if (chip) chip.style.bottom = b + 'px';
    if (bar) bar.style.bottom = b + 'px';
  }
  addEventListener('resize', lift);
  /* الدخول والخروج من القراءة بيغيّر شرايط الشاشة، فبنعيد الحساب مع كل تغيير في كلاس body. */
  try { new MutationObserver(lift).observe(document.body, {attributes:true, attributeFilter:['class']}); } catch (e) {}
  setTimeout(lift, 600);

  function showHint() {
    if (offered || !bar) return;
    offered = true;
    bar.querySelector('span').textContent = 'فيه تحديث جاهز — اضغط للتحديث';
    lift();
    bar.classList.add('on');
  }

  async function check() {
    try {
      const v = await swVersion();
      if (v && v > PAGE_VERSION) showHint();
      if (reg) await reg.update().catch(() => {});
    } catch (e) {}
  }

  function mount() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'upBar';
    bar.innerHTML = '<span></span><button type="button">تحديث</button>';
    bar.querySelector('button').onclick = async () => {
      try {
        if (reg && reg.waiting) reg.waiting.postMessage({type: 'SKIP_WAITING'});
        if (reg) await reg.update().catch(() => {});
      } catch (e) {}
      location.reload();
    };
    document.body.append(bar);
    chip = document.createElement('button');
    chip.id = 'upChip';
    chip.type = 'button';
    chip.textContent = 'v' + PAGE_VERSION;
    chip.title = 'نسخة التطبيق — اضغط للتحديث';
    chip.onclick = async () => {
      const v = await swVersion();
      const s = $('status');
      if (!v) { if (s) s.textContent = 'مش قادر أتأكد من النسخة دلوقتي'; return; }
      if (v > PAGE_VERSION) { showHint(); return; }
      if (s) s.textContent = 'أحدث نسخة مثبّتة على جهازك (v' + PAGE_VERSION + ')';
      try { if (reg) await reg.update(); } catch (e) {}
    };
    document.body.append(chip);
    lift();
  }

  async function start() {
    if (!('serviceWorker' in navigator)) return;
    mount();
    try { reg = await navigator.serviceWorker.getRegistration(); } catch (e) {}
    if (!reg) { try { reg = await navigator.serviceWorker.register('sha3rawy-sw.js'); } catch (e) { return; } }
    /* عامل خدمة مستني: منخمّنش رقم، بنقرا النسخة المنشورة فعلاً ونقارنها باللي شغال */
    if (reg.waiting && navigator.serviceWorker.controller) check();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) check();
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => check());
    check();
    setInterval(check, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    /* رجوعه للتطبيق من تاب تاني: نعيد القراءة عشان الشارة ما تفضلش قديمة */
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
