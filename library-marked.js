/* المكتبة: فلتر «معلّمة» يعرض بس الملفات اللي عليها تظليل/رسم. */
(() => {
  const $ = id => document.getElementById(id);

  const css = document.createElement('style');
  css.textContent = `
  #lmToggle{white-space:nowrap}
  #lmToggle.on{background:var(--accent,#315de7);color:#fff;border-color:transparent}
  #library.lmOn .filecard:not(.lmHit){display:none!important}
  #lmEmpty{display:none;border:1px dashed var(--line,#c9d4de);border-radius:16px;padding:22px;text-align:center;
    color:var(--muted);font-size:13px;line-height:1.7;background:var(--surface,#fff)}
  #lmEmpty.on{display:block}
  `;
  document.head.append(css);

  const btn = document.createElement('button');
  btn.id = 'lmToggle';
  btn.type = 'button';
  btn.textContent = 'معلّمة';

  const empty = document.createElement('div');
  empty.id = 'lmEmpty';
  empty.textContent = 'مفيش محاضرات عليها تظليل أو رسم لسه. علّم على أي سطر في القارئ وارجع هنا.';

  let on = false;

  function place() {
    const controls = document.querySelector('.libcontrols');
    const lib = $('library');
    if (lib && lib.parentElement && !$('lmEmpty')) lib.parentElement.insertBefore(empty, lib.nextSibling);
    const sort = $('sort');
    if (sort && !sort.querySelector('option[value="marks"]')) {
      const o = document.createElement('option');
      o.value = 'marks';
      o.textContent = 'الأكثر تعليماً';
      sort.append(o);
    }
    if (!controls || $('lmToggle')) return;
    const fav = $('favFilter');
    if (fav && fav.parentElement === controls) fav.after(btn); else controls.append(btn);
  }

  /* عدد العلامات والرسومات لكل ملف، من نفس مفاتيح التطبيق */
  function counts() {
    const map = {};
    const read = k => { try { return JSON.parse(localStorage.getItem(k)) ?? []; } catch (e) { return []; } };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      let name = '', n = 0;
      if (k.indexOf('ann:') === 0) {
        name = k.slice(4).split(':')[0];
        const v = read(k);
        n = Array.isArray(v) ? v.length : 0;
      } else if (k.indexOf('ink:') === 0) {
        name = k.slice(4).split(':')[0];
        const v = read(k);
        n = Array.isArray(v) && v.length ? 1 : 0;
      } else continue;
      if (!name) continue;
      map[name] = (map[name] || 0) + n;
    }
    return map;
  }

  function order() {
    const lib = $('library'), sort = $('sort');
    if (!lib || !sort || sort.value !== 'marks') return;
    const c = counts();
    const cards = [...lib.querySelectorAll('.filecard')];
    const key = card => ((card.querySelector('.filename') || {}).textContent || '').trim();
    const want = cards.slice().sort((a, b) => (c[key(b)] || 0) - (c[key(a)] || 0));
    /* لو الترتيب مظبوط خلاص، منلمسش الـDOM (وإلا الـobserver هيلف على نفسه) */
    if (want.every((card, i) => card === cards[i])) return;
    want.forEach(card => lib.append(card));
  }

  function paint() {
    const lib = $('library');
    if (!lib) return;
    let hits = 0;
    lib.querySelectorAll('.filecard').forEach(card => {
      const has = !!card.querySelector('.crBadge');
      card.classList.toggle('lmHit', has);
      if (has) hits++;
    });
    lib.classList.toggle('lmOn', on);
    order();
    btn.classList.toggle('on', on);
    btn.textContent = on ? 'معلّمة (' + hits + ')' : 'معلّمة';
    empty.classList.toggle('on', on && hits === 0);
  }

  window.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target.closest('#lmToggle') : null;
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    on = !on;
    paint();
  }, true);

  window.addEventListener('change', e => {
    const t = e.target;
    if (!t || t.id !== 'sort') return;
    if (t.value === 'marks') setTimeout(() => { order(); paint(); }, 60);
  }, true);

  const lib = $('library');
  if (lib) new MutationObserver(() => paint()).observe(lib, { childList: true, subtree: true });
  const panel = $('libraryPanel');
  if (panel) new MutationObserver(() => { if (!panel.hidden) setTimeout(paint, 500); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(() => { if (!$('lmToggle')) place(); if (on) paint(); }, 1500);
  place();
  setTimeout(paint, 900);

  window.__sha3rawyMarkedFilter = { paint };
})();
