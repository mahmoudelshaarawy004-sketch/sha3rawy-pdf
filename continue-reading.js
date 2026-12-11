/* كمّل قراءة: شريط فوق المكتبة بيرجّعه لآخر ملف فتحه وآخر صفحة وقف عندها،
   وكمان بيحوّل "Page 4" في كروت الملفات لعربي واضح. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };

  const css = document.createElement('style');
  css.textContent = `
  #crStrip{display:flex;align-items:center;gap:10px;margin:2px 0 6px;padding:12px 14px;border-radius:18px;
    background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 16%,var(--surface)),var(--surface));
    border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));box-shadow:var(--shadow-sm,0 1px 2px rgba(0,0,0,.06))}
  #crStrip .crIc{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--accent);color:var(--accent-ink,#062a24);flex-shrink:0}
  #crStrip .crTxt{flex:1;min-width:0;display:block}
  #crStrip .crTxt b{display:block;font-size:14px;font-weight:750;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #crStrip .crTxt small{display:block;font-size:11.5px;color:var(--muted);font-weight:600;margin-top:2px}
  #crStrip button{border:0;border-radius:12px;padding:9px 14px;background:var(--accent);color:var(--accent-ink,#062a24);font-weight:750;font-size:13px;flex-shrink:0}
  #crStrip .crX{border:0;background:transparent;color:var(--muted);font-size:15px;padding:2px 4px;flex-shrink:0}
  `;
  document.head.append(css);

  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('studypdf', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function files() {
    try {
      const d = await db();
      return await new Promise((res, rej) => {
        const tx = d.transaction('pdf', 'readonly');
        const rq = tx.objectStore('pdf').getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => rej(rq.error);
      });
    } catch (e) { return []; }
  }

  async function openAt(f, page) {
    const card = [...document.querySelectorAll('#library .filecard')]
      .find(c => (c.textContent || '').includes(f.name));
    if (!card) return;
    (card.querySelector('button') || card).click();
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 250));
      if ((($('title') && $('title').textContent) || '').trim() === f.name) break;
    }
    if (page > 1) {
      await new Promise(r => setTimeout(r, 400));
      const j = $('pagejump');
      if (j) { j.value = String(page); j.dispatchEvent(new Event('change', {bubbles: true})); }
    }
  }

  let last = null;

  async function paint() {
    const host = $('libraryPanel');
    if (!host) return;
    const list = await files();
    if (!list.length) { const old = $('crStrip'); if (old) old.remove(); return; }
    const sorted = [...list].sort((a, b) => (b.last || 0) - (a.last || 0));
    const f = sorted[0];
    const page = Math.max(1, Number(read('page:' + f.id, 1)) || 1);
    if (last && last.id === f.id && last.page === page && $('crStrip')) return;
    last = {id: f.id, page};
    const old = $('crStrip');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'crStrip';
    el.innerHTML = '<span class="crIc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px"><path d="M8 5l11 7-11 7z"/></svg></span>' +
      '<span class="crTxt"><b></b><small></small></span>' +
      '<button type="button">كمّل</button><button type="button" class="crX" aria-label="إخفاء">✕</button>';
    el.querySelector('b').textContent = f.name;
    el.querySelector('small').textContent = page > 1 ? 'وقفت عند صفحة ' + page : 'لسه مفتحتهوش — ابدأ من الأول';
    el.querySelector('button').onclick = () => openAt(f, page);
    el.querySelector('.crX').onclick = () => { el.remove(); last = null; };
    const anchor = host.querySelector('.intro') || host.firstElementChild;
    if (anchor && anchor.parentElement) anchor.insertAdjacentElement('afterend', el);
    else host.prepend(el);
  }

  /* "Page 4" -> "صفحة 4" في كروت الملفات */
  function arabize() {
    document.querySelectorAll('#library .meta, #library .filecard small, #library .filecard div').forEach(el => {
      if (el.children.length) return;
      const t = el.textContent || '';
      if (!/Page \d+/.test(t)) return;
      el.textContent = t
        .replace(/Page (\d+)/g, 'صفحة $1')
        .replace(/PPTX/g, 'عرض')
        .replace(/(\d+(?:\.\d+)?)\s*MB/g, '$1 ميجا')
        .replace(/\s*·\s*$/,'');
    });
  }


  /* شارة على كل كارت في المكتبة: كام علامة وكام صفحة فيها رسم بالقلم */
  function markCounts() {
    const map = new Map();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      let name = null, n = 0, ink = false;
      if (k.startsWith('ann:')) { name = k.slice(4).split(':')[0]; ink = false; }
      else if (k.startsWith('ink:')) { name = k.slice(4).split(':')[0]; ink = true; }
      else continue;
      if (!name) continue;
      try { n = (JSON.parse(localStorage.getItem(k)) || []).length; } catch (e) { n = 0; }
      if (!n) continue;
      if (!map.has(name)) map.set(name, {marks: 0, ink: 0});
      map.get(name)[ink ? 'ink' : 'marks'] += n;
    }
    return map;
  }
  function badges() {
    const lib = $('library');
    if (!lib) return;
    const m = markCounts();
    lib.querySelectorAll('.filecard').forEach(card => {
      const nm = ((card.querySelector('.filename') || {}).textContent || '').trim();
      const c = m.get(nm);
      let b = card.querySelector('.crBadge');
      if (!c) { if (b) b.remove(); return; }
      if (!b) {
        b = document.createElement('span');
        b.className = 'crBadge';
        const meta = card.querySelector('.meta'), prog = card.querySelector('.progress');
        if (meta && meta.parentElement) meta.after(b);
        else if (prog && prog.parentElement) prog.parentElement.insertBefore(b, prog);
        else card.append(b);
      }
      const bits = [];
      if (c.marks) bits.push(c.marks + ' علامة');
      if (c.ink) bits.push(c.ink + ' رسم');
      b.textContent = bits.join(' · ');
    });
  }
  const badgeCss = document.createElement('style');
  badgeCss.textContent = '.filecard .crBadge{display:inline-block;align-self:center;margin:4px 0 0;font-size:11px;font-weight:700;color:var(--accent,#315de7);background:color-mix(in srgb,var(--accent) 12%,var(--surface));border-radius:999px;padding:3px 9px;text-align:center;white-space:nowrap}';
  document.head.append(badgeCss);

  let t = 0;
  function kick() { clearTimeout(t); t = setTimeout(() => { paint(); arabize(); badges(); }, 400); }

  const lib = $('library');
  if (lib) new MutationObserver(kick).observe(lib, {childList: true});
  const main = document.querySelector('main');
  if (main) new MutationObserver(() => { if ($('libraryPanel') && !$('libraryPanel').hidden) kick(); }).observe(main, {attributes: true, attributeFilter: ['hidden']});
  kick();
  window.__sha3rawyContinue = {paint};
})();
