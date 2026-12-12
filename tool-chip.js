/* شارة الأداة الشغالة: بتقول لك فوق الشاشة انت شغال بإيه دلوقتي —
   قلم ولا تظليل ولا ممحاة — بلون القلم نفسه. الضغط عليها بيفصل الأداة.
   ملف صغير لوحده عشان التطبيق يفضل خفيف. */
(() => {
  const $ = id => document.getElementById(id);
  const TOOLS = [
    {id: 'erase21', name: 'ممحاة'},
    {id: 'ipErase', name: 'ممحاة'},
    {id: 'highlight', name: 'تظليل'},
    {id: 'draw', name: 'قلم'}
  ];
  let chip = null, label = null, dot = null, last = '';

  const css = document.createElement('style');
  css.textContent = `
  #toolChip{
    position:fixed;left:50%;top:calc(60px + env(safe-area-inset-top));transform:translateX(-50%);
    z-index:12;display:none;align-items:center;gap:8px;
    padding:7px 13px;border-radius:999px;border:0;
    background:color-mix(in srgb,var(--ink,#142638) 86%,transparent);
    color:#fff;font:700 12.5px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;
    box-shadow:0 6px 18px #0b1a3a33;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
    max-width:78vw;
  }
  #toolChip.on{display:inline-flex}
  #toolChip .dot{width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 2px #ffffff55;flex:0 0 auto}
  #toolChip .lb2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #toolChip .x{opacity:.65;font-size:13px;font-weight:800;margin-inline-start:2px}
  body:not(.reading) #toolChip{display:none!important}
  body.uiSearchOn #toolChip{display:none!important}
  body.tools #toolChip{display:none!important}
  #toolChip.hide{display:none!important}
  `;
  document.head.append(css);

  function build() {
    if (chip) return;
    chip = document.createElement('button');
    chip.type = 'button';
    chip.id = 'toolChip';
    chip.setAttribute('aria-live', 'polite');
    dot = document.createElement('span');
    dot.className = 'dot';
    label = document.createElement('span');
    label.className = 'lb2';
    const x = document.createElement('span');
    x.className = 'x';
    x.textContent = '×';
    chip.append(dot, label, x);
    chip.onclick = () => {
      const armed = TOOLS.find(t => { const b = $(t.id); return b && b.classList.contains('primary'); });
      if (armed && $(armed.id)) $(armed.id).click();
    };
    (document.getElementById('reader') || document.body).append(chip);
  }

  function armedTool() {
    for (const t of TOOLS) {
      const b = $(t.id);
      if (b && b.classList.contains('primary') && b.offsetParent !== null) return t;
    }
    return null;
  }

  function sync() {
    build();
    if (!chip) return;
    const t = armedTool();
    if (!t) { chip.classList.remove('on'); last = ''; return; }
    let colour = '#e9b900';
    if (t.name === 'قلم') {
      const c = $('color');
      colour = (c && c.value) || '#e9b900';
    } else if (t.name === 'تظليل') {
      colour = '#f5d76e';
    } else {
      colour = '#9aa7bb';
    }
    const sig = t.name + colour;
    if (sig !== last) {
      label.textContent = t.name;
      dot.style.background = colour;
      last = sig;
    }
    chip.classList.add('on');
  }

  /* أي تغيير في الأزرار أو اللون بيعيد الحساب */
  const watch = () => {
    for (const t of TOOLS) {
      const b = $(t.id);
      if (!b || b.dataset.tcWatch) continue;
      b.dataset.tcWatch = '1';
      new MutationObserver(sync).observe(b, {attributes: true, attributeFilter: ['class', 'style']});
    }
    const c = $('color');
    if (c && !c.dataset.tcWatch) { c.dataset.tcWatch = '1'; c.addEventListener('input', sync); }
  };

  const boot = () => { build(); watch(); sync(); };
  boot();
  document.addEventListener('DOMContentLoaded', boot);
  setTimeout(boot, 1200);
  setTimeout(boot, 3000);
  setInterval(() => { watch(); sync(); }, 800);
  window.__sha3rawyToolChip = {sync};
})();
