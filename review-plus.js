/* مراجعة المصطلحات: كروت واحدة واحدة، بعدّاد وتقدّم، وتقدر تقول "عرفتها" أو
   "مش متأكد" فالكلمة ترجع تاني في الآخر، وفي النهاية ملخّص. */
(() => {
  const $ = id => document.getElementById(id);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const flagged = () => { const f = read('revNeed', []); return Array.isArray(f) ? f : []; };
  /* نفس جدول المراجعة المتباعدة اللي في التطبيق (srs): كل مصطلح له فاصل
     بالأيام وتاريخ استحقاق. قبل كده البانل ده ماكانش بيسجّل أي تقييم، فكان
     بيقول «مستحق اليوم: ٣ من ٣» كل يوم للأبد. */
  const srsAll = () => { const s = read('srs', {}); return s && typeof s === 'object' ? s : {}; };
  const isDue = t => { const e = srsAll()[t]; return !e || !(e.due > Date.now()); };
  function gradeSrs(term, ok) {
    const s = srsAll();
    const cur = s[term] || { n: 0, iv: 0 };
    let iv = ok ? Math.max(2, Math.round((cur.iv || 0) * 1.8)) : 1;
    iv = Math.min(iv, 60);
    s[term] = { n: (cur.n || 0) + 1, iv, due: Date.now() + iv * 864e5, last: Date.now() };
    write('srs', s);
  }
  function refreshDue() {
    const el = $('dueInfo');
    if (!el) return;
    const all = terms();
    const due = all.filter(isDue).length;
    el.textContent = !all.length
      ? 'لا مصطلحات محفوظة بعد — احفظ من القاموس بعلامة ☆'
      : 'مستحق اليوم: ' + due + ' من ' + all.length;
  }
  function setFlag(term, on) {
    const f = new Set(flagged());
    if (on) f.add(term); else f.delete(term);
    write('revNeed', [...f]);
  }

  const css = document.createElement('style');
  css.textContent = `
  #rvPanel{position:fixed;inset:0;z-index:92;background:var(--bg,#f4f6f9);display:none;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom));direction:rtl}
  #rvPanel.on{display:flex}
  #rvPanel header{display:flex;align-items:center;gap:10px;padding:4px 0 8px;height:auto;background:transparent;border:0;color:var(--ink)}
  #rvPanel header span{display:block;flex:1;min-width:0;font-weight:800;font-size:15px;color:var(--ink);text-align:start}
  #rvPanel header button{width:36px;height:36px;border-radius:12px;border:0;background:var(--accent-soft,#eef1f7);color:var(--ink);font-size:15px}
  #rvBar{height:6px;border-radius:99px;background:var(--accent-soft,#eef1f7);overflow:hidden;margin:2px 0 10px}
  #rvBar i{display:block;height:100%;background:var(--accent,#315de7);width:0;transition:width .2s}
  #rvCard{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:var(--surface,#fff);border:1px solid var(--line,#e4e8ef);border-radius:20px;padding:22px 16px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.05)}
  #rvTerm{font-size:26px;font-weight:800;color:var(--ink);line-height:1.35;word-break:break-word}
  #rvMean{font-size:15px;line-height:1.7;color:var(--ink);white-space:pre-wrap;max-height:42vh;overflow:auto;display:none}
  #rvMean.on{display:block}
  #rvMean small{display:block;color:var(--muted);font-size:12px;margin-top:6px}
  #rvMean .rvAr{font-size:22px;font-weight:800;color:var(--ink);line-height:1.6}
  #rvMean .rvLat{font-size:12.5px;color:var(--muted);margin-top:6px;direction:ltr}
  #rvCard button{border:0;border-radius:14px;padding:12px 18px;font-weight:750;font-size:14px;background:var(--accent,#315de7);color:#fff}
  #rvCard button.ghost{background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7)}
  #rvMean .rvTr{border:0;border-radius:11px;padding:9px 14px;font:750 13px var(--font,system-ui);background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7);margin-top:10px}
  #rvMean .rvSrc{display:block;color:var(--muted,#66738d);font-size:11.5px;margin-top:8px}
  #rvGrade{display:none;gap:10px;width:100%}
  #rvGrade.on{display:flex}
  #rvGrade button{flex:1}
  #rvGrade #rvAgain{background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7)}
  #rvFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 2px 0;font-size:12px;color:var(--muted);font-weight:650}
  #rvFoot button{border:0;background:transparent;color:var(--accent,#315de7);font-weight:750;font-size:12.5px;padding:6px}
  #rvDone{flex:1;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
  #rvDone.on{display:flex}
  #rvDone b{font-size:22px;color:var(--ink)}
  #rvDone p{margin:0;color:var(--muted);font-size:14px;line-height:1.7}
  #rvDone button{border:0;border-radius:14px;padding:12px 18px;font-weight:750;font-size:14px;background:var(--accent,#315de7);color:#fff}
  #rvDone button.ghost{background:var(--accent-soft,#eef1f7);color:var(--accent,#315de7)}
  `;
  document.head.append(css);

  const panel = document.createElement('div');
  panel.id = 'rvPanel';
  panel.innerHTML = '<header><span>مراجعة المصطلحات</span><button id="rvClose" title="إغلاق">✕</button></header>'
    + '<div id="rvBar"><i></i></div>'
    + '<div id="rvCard">'
    + '<div id="rvTerm"></div>'
    + '<div id="rvMean"></div>'
    + '<button id="rvShow">إظهار المعنى</button>'
    + '<div id="rvGrade"><button id="rvKnew">عرفتها ✓</button><button id="rvAgain">مش متأكد ↺</button></div>'
    + '</div>'
    + '<div id="rvDone"><b>خلصت المراجعة</b><p id="rvSummary"></p>'
    + '<button id="rvRedo">راجع اللي مش متأكد</button><button class="ghost" id="rvExit">إغلاق</button></div>'
    + '<div id="rvFoot"><span id="rvPos"></span><button id="rvShuffle">خلط الترتيب</button></div>';
  document.body.append(panel);

  let queue = [], pos = 0, knew = 0, again = [], seen = 0, shuffled = false;
  const cache = {};

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function terms() {
    const t = read('cards', []);
    return Array.isArray(t) ? t.filter(x => typeof x === 'string' && x.trim()) : [];
  }
  /* القاموس نفسه جوّه سكربت التطبيق، فبنقراه من صفحة التطبيق مرة واحدة */
  async function loadDict() {
    if (window.__rvDict) return window.__rvDict;
    try {
      const res = await fetch('./sha3rawy-4.0.html', { cache: 'force-cache' });
      const html = await res.text();
      const i = html.indexOf('const dict=[');
      if (i < 0) return null;
      const start = html.indexOf('[', i);
      let depth = 0, k = start;
      for (; k < html.length; k++) {
        const c = html[k];
        if (c === '[') depth++;
        else if (c === ']') { depth--; if (!depth) { k++; break; } }
      }
      const arr = new Function('return ' + html.slice(start, k))();
      if (Array.isArray(arr) && arr.length) { window.__rvDict = arr; return arr; }
    } catch (e) {}
    return null;
  }

  async function meaning(term) {
    if (Object.prototype.hasOwnProperty.call(cache, term)) return cache[term];
    const dict = await loadDict();
    if (dict) {
      const q = term.toLowerCase();
      const hit = dict.find(row => row.some(x => String(x).toLowerCase() === q));
      const txt = hit ? hit.join(' — ') : '';
      cache[term] = txt;
      if (hit) cache[term + '|row'] = hit;
      return txt;
    }
    /* لو مقدرناش نقرا القاموس، بنستخدم خانة القاموس في التطبيق */
    const input = $('term'), out = $('result'), btn = $('lookup');
    if (!input || !out || !btn) return '';
    const before = out.textContent;
    input.value = term;
    btn.click();
    for (let i = 0; i < 8; i++) {
      await new Promise(r => setTimeout(r, 40));
      if (out.textContent && out.textContent !== before) break;
    }
    const txt = (out.textContent || '').trim();
    cache[term] = txt;
    return txt;
  }
  function paint() {
    const done = pos >= queue.length;
    $('rvDone').classList.toggle('on', done);
    $('rvCard').style.display = done ? 'none' : 'flex';
    $('rvBar').firstElementChild.style.width = (queue.length ? Math.round(100 * pos / queue.length) : 0) + '%';
    $('rvPos').textContent = done ? '' : 'كلمة ' + (pos + 1) + ' من ' + queue.length;
    if (done) {
      $('rvSummary').textContent = (extraOnly ? 'مراجعة زيادة (مفيش حاجة مستحقة النهاردة) · ' : '')
        + 'عرفت ' + knew + ' من ' + seen + (again.length ? ' · ' + again.length + ' محتاجين مراجعة' : ' · كلهم تمام');
      $('rvRedo').style.display = again.length ? 'inline-block' : 'none';
      return;
    }
    const t = queue[pos];
    $('rvTerm').textContent = t;
    const m = $('rvMean');
    m.textContent = '';
    m.classList.remove('on');
    $('rvShow').style.display = 'inline-block';
    $('rvGrade').classList.remove('on');
  }
  /* الكلمات اللي مش في القاموس المحلي (DNA, PCR...) بنجيب معناها من ترجمة مجانية
     مرة واحدة، وبنخزّنها عشان تيجي فوراً في المرات الجاية. */
  const trCache = t => { try { return localStorage.getItem('tr:' + String(t).toLowerCase()) || ''; } catch (e) { return ''; } };
  const trSave = (t, v) => { try { localStorage.setItem('tr:' + String(t).toLowerCase(), v); } catch (e) {} };
  async function translate(term) {
    const cached = trCache(term);
    if (cached) return cached;
    if (navigator.onLine === false) throw new Error('offline');
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=en&tl=ar&q=' + encodeURIComponent(term);
    const r = await fetch(url, {cache: 'no-store'});
    if (!r.ok) throw new Error('http');
    const j = await r.json();
    const out = (j && j[0] ? j[0].map(x => (x && x[0]) || '').join('') : '').trim();
    if (!out) throw new Error('empty');
    trSave(term, out);
    return out;
  }
  function showTranslated(m, term, text) {
    m.innerHTML = '';
    const ar = document.createElement('div');
    ar.className = 'rvAr';
    ar.textContent = text;
    const src = document.createElement('span');
    src.className = 'rvSrc';
    src.textContent = 'ترجمة تلقائية لـ «' + term + '» — القاموس المحلي مش فيه';
    m.append(ar, src);
    m.classList.add('on');
  }
  async function reveal() {
    const t = queue[pos];
    if (!t) return;
    $('rvShow').style.display = 'none';
    const m = $('rvMean');
    m.textContent = 'بيدوّر…';
    m.classList.add('on');
    const txt = await meaning(t);
    const bad = !txt || /لا توجد مطابقة|غير موجود|مفيش|نتيجة في القاموس/.test(txt);
    if (bad) {
      const cached = trCache(t);
      if (cached) {
        showTranslated(m, t, cached);
      } else {
        m.textContent = 'مش موجود في القاموس المحلي';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rvTr';
        b.textContent = 'ترجم الكلمة';
        b.onclick = async () => {
          b.disabled = true;
          b.textContent = 'بيدوّر…';
          try {
            const txt = await translate(t);
            showTranslated(m, t, txt);
          } catch (e) {
            b.disabled = false;
            b.textContent = 'ترجم الكلمة';
            const note = document.createElement('span');
            note.className = 'rvSrc';
            note.textContent = e.message === 'offline' ? 'محتاج نت عشان يترجم' : 'الترجمة مش بترد دلوقتي، جرّب تاني';
            m.append(note);
          }
        };
        m.append(b);
        m.classList.add('on');
      }
    } else {
      const row = cache[t + '|row'];
      if (row) {
        const ar = row[2] || '', en = row[1] || '', la = row[0] || '';
        m.innerHTML = '<div class="rvAr"></div><div class="rvLat"></div>';
        m.firstChild.textContent = ar;
        m.lastChild.textContent = [la, en].filter(Boolean).join(' · ');
      } else {
        m.textContent = txt;
      }
    }
    $('rvGrade').classList.add('on');
  }
  function grade(ok) {
    if (pos >= queue.length) return;
    seen++;
    gradeSrs(queue[pos], ok);
    if (ok) { knew++; setFlag(queue[pos], false); }
    else { again.push(queue[pos]); setFlag(queue[pos], true); }
    pos++;
    refreshDue();
    paint();
  }
  let extraOnly = false;
  function open() {
    const all = terms();
    const fl = new Set(flagged());
    const due = all.filter(isDue);
    extraOnly = all.length > 0 && due.length === 0;
    /* المستحق الأول، بعده اللي علّمه هو كمحتاج مراجعة، وبعده الباقي */
    const rest = all.filter(x => !due.includes(x));
    queue = due.concat(rest.filter(x => fl.has(x))).concat(rest.filter(x => !fl.has(x)));
    refreshDue();
    pos = 0; knew = 0; again = []; seen = 0;
    if (shuffled) shuffle(queue);
    panel.classList.add('on');
    if (!queue.length) {
      $('rvCard').style.display = 'none';
      $('rvDone').classList.add('on');
      $('rvSummary').textContent = 'مفيش مصطلحات محفوظة. علّم على كلمة في القارئ واحفظها الأول.';
      $('rvRedo').style.display = 'none';
      return;
    }
    paint();
  }

  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target.closest('#reviewStart, #rvClose, #rvShow, #rvKnew, #rvAgain, #rvRedo, #rvExit, #rvShuffle') : null;
    if (!t) return;
    if (t.id === 'reviewStart') {
      e.preventDefault(); e.stopImmediatePropagation(); open();
    } else if (t.id === 'rvClose' || t.id === 'rvExit') {
      e.preventDefault(); panel.classList.remove('on');
    } else if (t.id === 'rvShow') { e.preventDefault(); reveal(); }
    else if (t.id === 'rvKnew') { e.preventDefault(); grade(true); }
    else if (t.id === 'rvAgain') { e.preventDefault(); grade(false); }
    else if (t.id === 'rvShuffle') {
      e.preventDefault(); shuffled = !shuffled; t.style.color = shuffled ? 'var(--accent,#315de7)' : '';
      t.textContent = shuffled ? 'خلط مفعّل' : 'خلط الترتيب';
    } else if (t.id === 'rvRedo') {
      e.preventDefault();
      queue = again.slice(); again = []; pos = 0; knew = 0; seen = 0;
      if (shuffled) shuffle(queue);
      paint();
    }
  }, true);

  window.__sha3rawyReview = { open };
})();
