/* المصطلحات المحفوظة: شيل مصطلح، وعلّم على اللي محتاج مراجعة (ضغطة طويلة). */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const css = document.createElement('style');
  css.textContent = `
  #cards button{position:relative;padding-inline-start:30px!important}
  #cards .teX{position:absolute;inset-inline-start:4px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:50%;
    display:grid;place-items:center;font-size:11px;font-style:normal;background:var(--accent-soft,#eef1f7);color:var(--muted);line-height:1}
  #cards .teX:active{background:#ffd7d7;color:#b42318}
  #cards .teFlag{position:absolute;inset-inline-end:5px;top:6px;width:7px;height:7px;border-radius:50%;background:#f59e0b}
  #cards button.teOn{border-color:#f59e0b!important}
  #teSum{display:none;align-items:center;gap:8px;margin:0 0 10px;padding:10px 12px;border-radius:14px;
    background:color-mix(in srgb,var(--accent) 10%,var(--surface,#fff));border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line,#e4e8ef));
    font-size:12.5px;font-weight:700;color:var(--ink)}
  #teSum.on{display:flex}
  #teSum span{flex:1;min-width:0}
  #teSum button{border:0;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:750;background:var(--accent,#315de7);color:#fff}
  #teToast{position:fixed;inset-inline:0;bottom:84px;margin:auto;width:max-content;max-width:80vw;z-index:95;background:#142334;color:#fff;
    font-size:12.5px;font-weight:650;padding:9px 14px;border-radius:999px;opacity:0;transform:translateY(8px);transition:opacity .18s,transform .18s;pointer-events:none}
  #teToast.on{opacity:1;transform:none}
  `;
  document.head.append(css);

  const sum = document.createElement('div');
  sum.id = 'teSum';
  sum.innerHTML = '<span id="teSumTxt"></span><button id="teSumGo">ابدأ المراجعة</button>';

  const toast = document.createElement('div');
  toast.id = 'teToast';
  document.body.append(toast);
  let tt = 0;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('on'), 1900);
  }

  const flagged = () => {
    const f = read('revNeed', []);
    return Array.isArray(f) ? f : [];
  };
  function setFlag(term, on) {
    const f = new Set(flagged());
    if (on) f.add(term); else f.delete(term);
    write('revNeed', [...f]);
  }

  function decorate() {
    const host = $('cards');
    if (!host) return;
    const fl = new Set(flagged());
    const panel = $('studyPanel');
    if (panel && !$('teSum')) {
      const h2 = panel.querySelector('h2');
      if (h2 && h2.parentElement === panel) h2.after(sum); else panel.insertBefore(sum, panel.firstChild);
    }
    if ($('teSumTxt')) {
      $('teSumTxt').textContent = fl.size
        ? fl.size + (fl.size === 1 ? ' مصطلح محتاج مراجعة' : ' مصطلحات محتاجة مراجعة')
        : '';
      sum.classList.toggle('on', fl.size > 0);
    }
    host.querySelectorAll('button').forEach(btn => {
      if (!btn.dataset.teTerm) {
        const t0 = (btn.textContent || '').trim();
        if (!t0) return;
        btn.dataset.teTerm = t0;
      }
      const term = btn.dataset.teTerm;
      if (!btn.querySelector('.teX')) {
        const x = document.createElement('i');
        x.className = 'teX';
        x.textContent = '✕';
        x.title = 'شيل المصطلح';
        btn.append(x);
      }
      const on = fl.has(term);
      btn.classList.toggle('teOn', on);
      let dot = btn.querySelector('.teFlag');
      if (on && !dot) { dot = document.createElement('i'); dot.className = 'teFlag'; btn.append(dot); }
      if (!on && dot) dot.remove();
    });
  }

  function removeTerm(term) {
    const list = read('cards', []);
    write('cards', (Array.isArray(list) ? list : []).filter(x => x !== term));
    setFlag(term, false);
    const tc = $('termCount');
    if (tc) tc.textContent = String(read('cards', []).length);
    const nav = $('navStudy');
    if (nav) nav.click();          /* التطبيق بيرسم الكروت من جديد */
    setTimeout(decorate, 120);
    say('اتشال: ' + term);
  }

  window.addEventListener('click', async e => {
    const go = e.target && e.target.closest ? e.target.closest('#teSumGo') : null;
    if (go) {
      e.preventDefault(); e.stopImmediatePropagation();
      const r = $('reviewStart');
      if (r) r.click();
      return;
    }
    const x = e.target && e.target.closest ? e.target.closest('#cards .teX') : null;
    if (!x) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const term = x.parentElement.dataset.teTerm || '';
    if (!term) return;
    if (await window.__sha3rawyConfirm('تحذف «' + term + '» من المصطلحات المحفوظة؟', 'احذف')) removeTerm(term);
  }, true);

  /* ضغطة طويلة = علّم/شيل علامة "محتاج مراجعة" */
  let press = null, longTimer = 0, swallow = false;
  window.addEventListener('pointerdown', e => {
    const btn = e.target && e.target.closest ? e.target.closest('#cards button') : null;
    if (!btn || (e.target.closest && e.target.closest('.teX'))) return;
    press = btn;
    clearTimeout(longTimer);
    longTimer = setTimeout(() => {
      if (!press) return;
      const term = press.dataset.teTerm || '';
      if (!term) return;
      const on = !new Set(flagged()).has(term);
      setFlag(term, on);
      decorate();
      say(on ? 'علّمت «' + term + '» إنه محتاج مراجعة' : 'شلت علامة «' + term + '»');
      swallow = true;
      press = null;
    }, 600);
  }, true);
  /* الضغطة الطويلة بتمنع الضغطة العادية اللي بعدها (كانت بتفتح القاموس) */
  window.addEventListener('click', e => {
    if (swallow && e.target && e.target.closest && e.target.closest('#cards button')) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
    swallow = false;
  }, true);

  const cancel = () => { clearTimeout(longTimer); press = null; };
  window.addEventListener('pointerup', cancel, true);
  window.addEventListener('pointercancel', cancel, true);
  window.addEventListener('pointermove', e => { if (press && e.pointerType === 'mouse' && e.buttons === 0) cancel(); }, true);

  const host = $('cards');
  if (host) new MutationObserver(() => decorate()).observe(host, { childList: true });
  const study = $('studyPanel');
  if (study) new MutationObserver(() => { if (!study.hidden) decorate(); }).observe(study, { attributes: true, attributeFilter: ['hidden'] });
  setTimeout(decorate, 800);
  window.addEventListener('click', e => {
    const nav = e.target && e.target.closest ? e.target.closest('#navStudy, #save') : null;
    if (nav) setTimeout(decorate, 150);
  }, true);

  window.__sha3rawyTerms = { decorate, flagged };
})();
