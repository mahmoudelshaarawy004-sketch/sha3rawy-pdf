/* sha3rawy: فتح ملف PowerPoint (.pptx) جوه القارئ مباشرة.
   بيعرّف مستند شرائح بنفس الواجهة اللي القارئ بيتعامل بيها مع PDF.js
   (numPages + getPage → getViewport/render/getTextContent)، فالقراءة والتكبير
   والتقليب والبحث والترجمة والحفظ أوفلاين كلهم بيشتغلوا زي ما هما. */
(() => {
  const api = () => window.__sha3rawyPptxPdf;

  const SERIF = /times|serif|roman|cambria|georgia|garamond|palatino|minion|constantia|caslon|baskerville|didot|merriweather|playfair|century|perpetua/i;
  const MONO = /courier|consolas|mono|menlo|monaco/i;
  function cssStack(family) {
    const name = String(family || '').replace(/["']/g, '').trim();
    const arabic = '"Noto Sans Arabic","Noto Naskh Arabic",Tahoma';
    if (!name) return 'Arial,' + arabic + ',sans-serif';
    if (MONO.test(name)) return '"' + name + '",ui-monospace,Menlo,Consolas,monospace';
    if (SERIF.test(name)) return '"' + name + '","Times New Roman","Liberation Serif",Georgia,"Noto Naskh Arabic",serif';
    return '"' + name + '",Arial,' + arabic + ',sans-serif';
  }

  function viewportOf(deck, scale) {
    const s = scale > 0 ? scale : 1;
    const w = deck.width * s, h = deck.height * s;
    const make = sc => ({
      width: deck.width * sc,
      height: deck.height * sc,
      scale: sc,
      rotation: 0,
      rawDims: {pageWidth: deck.width, pageHeight: deck.height, pageX: 0, pageY: 0, rotation: 0},
      transform: [sc, 0, 0, -sc, 0, deck.height * sc],
      convertToViewportPoint: (x, y) => [x * sc, (deck.height - y) * sc],
      convertToViewportRectangle: r => [r[0] * sc, (deck.height - r[3]) * sc, r[2] * sc, (deck.height - r[1]) * sc],
      clone: (o = {}) => make(o.scale || sc)
    });
    return make(s);
  }

  function textContentFrom(runs, deck) {
    const styles = {};
    const keys = new Map();
    const items = [];
   بيعرّف مستند شرائح بنفس الواجهة اللي القارئ بيتعامل بيها مع PDF.js
   (numPages + getPage → getViewport/render/getTextContent)، فالقراءة والتكبير
   والتقليب والبحث والترجمة والحفظ أوفلاين كلهم بيشتغلوا زي ما هما. */
(() => {
  const api = () => window.__sha3rawyPptxPdf;

  const SERIF = /times|serif|roman|cambria|georgia|garamond|palatino|minion|constantia|caslon|baskerville|didot|merriweather|playfair|century|perpetua/i;
  const MONO = /courier|consolas|mono|menlo|monaco/i;
  function cssStack(family) {
    const name = String(family || '').replace(/["']/g, '').trim();
    const arabic = '"Noto Sans Arabic","Noto Naskh Arabic",Tahoma';
    if (!name) return 'Arial,' + arabic + ',sans-serif';
    if (MONO.test(name)) return '"' + name + '",ui-monospace,Menlo,Consolas,monospace';
    if (SERIF.test(name)) return '"' + name + '","Times New Roman","Liberation Serif",Georgia,"Noto Naskh Arabic",serif';
    return '"' + name + '",Arial,' + arabic + ',sans-serif';
  }

  function viewportOf(deck, scale) {
    const s = scale > 0 ? scale : 1;
    const w = deck.width * s, h = deck.height * s;
    const make = sc => ({
      width: deck.width * sc,
      height: deck.height * sc,
      scale: sc,
      rotation: 0,
      rawDims: {pageWidth: deck.width, pageHeight: deck.height, pageX: 0, pageY: 0, rotation: 0},
      transform: [sc, 0, 0, -sc, 0, deck.height * sc],
      convertToViewportPoint: (x, y) => [x * sc, (deck.height - y) * sc],
      convertToViewportRectangle: r => [r[0] * sc, (deck.height - r[3]) * sc, r[2] * sc, (deck.height - r[1]) * sc],
      clone: (o = {}) => make(o.scale || sc)
    });
    return make(s);
  }

  function textContentFrom(runs, deck) {
    const styles = {};
    const keys = new Map();
    const items = [];
    const seen = new Set();
    for (const r of runs) {
      if (!r || !r.str || !String(r.str).trim()) continue;
      /* نفس الجزء ممكن يرجع مرتين لو الرسم اتنفذ أكتر من مرة؛ من غير الفلتر النص بيتضاعف */
      const sig = String(r.str) + '|' + Math.round(r.x || 0) + '|' + Math.round(r.y || 0) + '|' + Math.round(r.w || 0);
      if (seen.has(sig)) continue;
      seen.add(sig);
      const family = r.family || '';
      let key = keys.get(family);
      if (!key) {
        key = 'f' + keys.size;
        keys.set(family, key);
        styles[key] = {fontFamily: cssStack(family), ascent: 0.8, descent: -0.2, vertical: false};
      }
      const size = Math.max(1, r.size || 12);
      items.push({
        str: r.str,
        dir: r.rtl ? 'rtl' : 'ltr',
        width: Math.max(1, r.w || 1),
        height: size,
        transform: [size, 0, 0, size, r.x || 0, deck.height - (r.y || 0)],
        fontName: key,
        hasEOL: false
      });
    }
    return {items, styles, lang: ''};
  }

  function makePage(deck, n) {
    let textPromise = null;
    return {
      pageNumber: n,
      getViewport: ({scale}) => viewportOf(deck, scale),
      render({canvasContext, viewport, transform}) {
        const dpr = transform && transform[0] ? transform[0] : 1;
        const promise = deck.draw(canvasContext, n, viewport && viewport.scale ? viewport.scale : 1, dpr)
          .then(runs => { deck.textCache.set(n, runs); return runs; })
          .catch(err => {
            console.error('sha3rawy slides: الشريحة ' + n, err);
            throw err;
          });
        return {promise};
      },
      getTextContent() {
        if (!textPromise) {
          textPromise = (async () => {
            const c = document.createElement('canvas');
            c.width = Math.round(deck.width);
            c.height = Math.round(deck.height);
            const runs = await deck.draw(c.getContext('2d'), n, 1, 1);
            c.width = 0;
            c.height = 0;
            return textContentFrom(runs, deck);
          })();
        }
        return textPromise;
      },
      cleanup() {}
    };
  }

  async function open(data) {
    if (!api() || !api().openDeck) throw new Error('محرك الشرائح لسه بيحمّل');
    const deck = await api().openDeck(data);
    deck.textCache = new Map();
    return {
      kind: 'slides',
      numPages: deck.count,
      async getPage(n) { return makePage(deck, n); },
      destroy() { deck.textCache.clear(); }
    };
  }

  /* نص الشريحة الحالية في #pagetext: البحث والترجمة بيقروا من المكان ده */
  let activeDoc = null;
  const slideText = new Map();
  function wirePagetext() {
    const pageEl = document.getElementById('page');
    const ta = document.getElementById('pagetext');
    if (!pageEl || !ta || pageEl.dataset.ptWired) return;
    pageEl.dataset.ptWired = '1';
    const sync = async () => {
      if (!activeDoc) return;
      const m = /(\d+)\s*\/\s*(\d+)/.exec(pageEl.textContent || '');
      if (!m) return;
      const n = +m[1];
      if (!n) return;
      let text = slideText.get(n);
      if (text === undefined) {
        try {
          const t = await (await activeDoc.getPage(n)).getTextContent();
          text = (t.items || []).map(i => i.str).filter(Boolean).join('\n');
        } catch (e) { text = ''; }
        slideText.set(n, text);
      }
      if (text && ta.value !== text) ta.value = text;
    };
    new MutationObserver(sync).observe(pageEl, {childList: true, characterData: true, subtree: true});
    setInterval(sync, 600);
    sync();
  }

  window.__sha3rawySlides = {
    async open(data) {
      const doc = await open(data);
      activeDoc = doc;
      slideText.clear();
      setTimeout(wirePagetext, 0);
      return doc;
    }
  };
  window.__sha3rawySlidesEnabled = true;

  /* لو المستخدم فتح PDF بعد الشرائح: وقّف كاتب النص فوراً عشان ما يغطّيش على نص الـPDF */
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input || input.id !== 'file') return;
    const file = input.files && input.files[0];
    if (file && !/\.pptx$/i.test(file.name || '')) {
      activeDoc = null;
      slideText.clear();
    }
  }, true);

  /* استقبال .pptx من زرار الإضافة */
  const accept = () => {
    const input = document.getElementById('file');
    if (!input) return setTimeout(accept, 300);
    const want = 'application/pdf,.pdf,.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation';
    if (input.getAttribute('accept') !== want) input.setAttribute('accept', want);
  };
  accept();
})();
