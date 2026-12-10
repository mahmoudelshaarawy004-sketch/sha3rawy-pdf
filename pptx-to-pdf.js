/* sha3rawy PDF: تحويل ملف PowerPoint (pptx) إلى PDF داخل المتصفح.
   من غير إنترنت، من غير مكتبات خارجية، ومن غير رفع الملف لأي مكان.
   كل شريحة بتتـرسم على canvas بخط النظام، وبتتكتب PDF بصور JPEG. */
(() => {
  'use strict';
  if (window.__sha3rawyPptxPdf) return;

  const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const PAGE_W = 595, PAGE_H = 842;   // A4 بالنقاط
  const SCALE = 1.7;                  // بكسل لكل نقطة
  const MARGIN = 46;
  const FONT = '"Segoe UI",system-ui,"Noto Naskh Arabic","Noto Sans Arabic",Tahoma,sans-serif';
  const font = (size, weight) => (weight || 400) + ' ' + size + 'px ' + FONT;

  const isDeck = f => !!f && (/\.pptx?$/i.test(f.name || '') || /presentationml|ms-powerpoint/i.test(f.type || ''));

  /* ---------------- قارئ ZIP صغير (بدون أي مكتبة) ---------------- */
  async function openZip(buffer) {
    const u8 = new Uint8Array(buffer), dv = new DataView(buffer);
    let eocd = -1;
    for (let i = u8.length - 22; i >= 0 && i >= u8.length - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف مش ملف PowerPoint صالح');
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const index = new Map();
    for (let i = 0; i < count && p + 46 <= u8.length; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const nameLen = dv.getUint16(p + 28, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen));
      index.set(name, {
        method: dv.getUint16(p + 10, true),
        size: dv.getUint32(p + 20, true),
        offset: dv.getUint32(p + 42, true)
      });
      p += 46 + nameLen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return {u8, dv, index};
  }

  async function readText(zip, name) {
    const entry = zip.index.get(name);
    if (!entry) return '';
    const dv = zip.dv;
    const start = entry.offset + 30 + dv.getUint16(entry.offset + 26, true) + dv.getUint16(entry.offset + 28, true);
    const raw = zip.u8.subarray(start, start + entry.size);
    if (entry.method === 0) return new TextDecoder().decode(raw);
    if (entry.method !== 8) throw new Error('طريقة ضغط غير مدعومة داخل الملف');
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new TextDecoder().decode(new Uint8Array(await new Response(stream).arrayBuffer()));
  }

  function slideNames(zip) {
    return [...zip.index.keys()]
      .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
      .sort((a, b) => parseInt(a.match(/(\d+)\.xml$/)[1], 10) - parseInt(b.match(/(\d+)\.xml$/)[1], 10));
  }

  /* ---------------- نص الشرائح ---------------- */
  function readShape(el) {
    const off = el.getElementsByTagNameNS('*', 'off')[0];
    const ext = el.getElementsByTagNameNS('*', 'ext')[0];
    const ph = el.getElementsByTagNameNS('*', 'ph')[0];
    const type = ph ? (ph.getAttribute('type') || 'body') : '';
    const paras = [];
    for (const p of el.getElementsByTagNameNS('*', 'p')) {
      let text = '', size = 0;
      for (const r of p.getElementsByTagNameNS('*', 'r')) {
        for (const t of r.getElementsByTagNameNS('*', 't')) text += t.textContent;
        const rPr = r.getElementsByTagNameNS('*', 'rPr')[0];
        const sz = rPr && rPr.getAttribute('sz');
        if (sz) size = Math.max(size, +sz);
      }
      if (!text) {
        const ts = p.getElementsByTagNameNS('*', 't');
        if (!ts.length) continue;
        for (const t of ts) text += t.textContent;
      }
      if (!size) {
        const d = p.getElementsByTagNameNS('*', 'defRPr')[0];
        const sz = d && d.getAttribute('sz');
        if (sz) size = +sz;
      }
      const pPr = p.getElementsByTagNameNS('*', 'pPr')[0];
      const lvl = pPr && pPr.getAttribute('lvl') ? Math.min(4, +pPr.getAttribute('lvl')) : 0;
      const noBullet = !!(pPr && pPr.getElementsByTagNameNS('*', 'buNone').length);
      text = text.replace(/\s+/g, ' ').trim();
      if (text) paras.push({text, size: size / 100, lvl, noBullet});
    }
    return {
      x: off ? +off.getAttribute('x') || 0 : 0,
      y: off ? +off.getAttribute('y') || 0 : 0,
      title: type === 'title' || type === 'ctrTitle',
      paras
    };
  }

  function slideModel(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const shapes = [];
    for (const el of doc.getElementsByTagNameNS('*', 'sp')) shapes.push(readShape(el));
    for (const el of doc.getElementsByTagNameNS('*', 'graphicFrame')) shapes.push(readShape(el));
    const filled = shapes.filter(s => s.paras.length).sort((a, b) => (a.y - b.y) || (a.x - b.x));
    if (!filled.length) return {title: '', titleSize: 0, body: []};

    const biggest = s => s.paras.reduce((m, p) => Math.max(m, p.size || 0), 0);
    let head = filled.find(s => s.title) || null;
    if (!head) {
      const top = filled[0], first = top.paras[0];
      const looksLikeTitle = (first.size || 0) >= 24 && first.text.length <= 110 && top.paras.length <= 2;
      head = looksLikeTitle ? top : null;
    }
    if (!head) return {title: '', titleSize: 0, body: filled.flatMap(s => s.paras)};
    const body = [];
    for (const s of filled) {
      s.paras.forEach((p, i) => {
        if (s === head && i === 0) return;
        body.push(p);
      });
    }
    return {title: head.paras[0].text, titleSize: head.paras[0].size || biggest(head), body};
  }

  /* ---------------- رسم الشريحة ---------------- */
  function wrapLines(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? line + ' ' + w : w;
      if (!line || ctx.measureText(next).width <= maxW) line = next;
      else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  }

  function layoutBody(ctx, paras, avail, k) {
    const items = [];
    let h = 0;
    for (const p of paras) {
      const size = Math.max(9.5, Math.min(17, (p.size || 14) * k));
      const indent = MARGIN + p.lvl * 15;
      const rtl = ARABIC.test(p.text);
      const text = (p.noBullet ? '' : '•  ') + p.text;
      ctx.font = font(size, 400);
      const lines = wrapLines(ctx, text, PAGE_W - indent - MARGIN - 10);
      for (const line of lines) {
        items.push({text: line, size, lh: size * 1.62, rtl, x: rtl ? PAGE_W - indent : indent});
        h += size * 1.62;
      }
      items.push({lh: size * 0.42});
      h += size * 0.42;
    }
    return {items, h, avail};
  }

  function drawSlide(ctx, deck, model, index, total) {
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = font(9, 400);
    ctx.fillStyle = '#8a93a6';
    ctx.fillText(deck.slice(0, 62), MARGIN, 28);
    ctx.fillStyle = '#315de7';
    ctx.fillRect(MARGIN, 35, 44, 2.5);

    let y = 66;
    if (model.title) {
      const size = Math.max(17, Math.min(24, model.titleSize || 24));
      const rtl = ARABIC.test(model.title);
      ctx.font = font(size, 700);
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = '#17243b';
      const x = rtl ? PAGE_W - MARGIN : MARGIN;
      for (const line of wrapLines(ctx, model.title, PAGE_W - MARGIN * 2)) {
        ctx.fillText(line, x, y + size * 0.88);
        y += size * 1.34;
      }
      y += 6;
      ctx.fillStyle = '#e2e7f3';
      ctx.fillRect(MARGIN, y, PAGE_W - MARGIN * 2, 1);
      y += 16;
    }

    const avail = PAGE_H - 58 - y;
    let k = 1, lay = layoutBody(ctx, model.body, avail, k);
    while (lay.h > avail && k > 0.62) { k -= 0.06; lay = layoutBody(ctx, model.body, avail, k); }
    for (const it of lay.items) {
      if (it.text) {
        ctx.font = font(it.size, 400);
        ctx.direction = it.rtl ? 'rtl' : 'ltr';
        ctx.textAlign = it.rtl ? 'right' : 'left';
        ctx.fillStyle = '#22304a';
        ctx.fillText(it.text, it.x, y + it.size * 0.92);
      }
      y += it.lh;
    }

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = font(9, 400);
    ctx.fillStyle = '#9aa4b8';
    ctx.fillText((index + 1) + ' / ' + total, PAGE_W / 2, PAGE_H - 26);
    ctx.restore();
  }

  /* ---------------- كاتب PDF (JPEG لكل صفحة) ---------------- */
  function buildPdf(pages) {
    const enc = new TextEncoder();
    const parts = [];
    let len = 0;
    const put = d => {
      const b = typeof d === 'string' ? enc.encode(d) : d;
      parts.push(b);
      len += b.length;
      return len;
    };
    const offsets = [];
    const openObj = n => { offsets[n] = len; put(n + ' 0 obj\n'); };

    put('%PDF-1.4\n');
    put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const total = 2 + pages.length * 3;
    const kids = pages.map((_, i) => (3 + i * 3) + ' 0 R');
    openObj(1); put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    openObj(2); put('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>\nendobj\n');

    pages.forEach((pg, i) => {
      const pageObj = 3 + i * 3, contentObj = pageObj + 1, imgObj = pageObj + 2;
      openObj(pageObj);
      put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + ']' +
          ' /Resources << /XObject << /Im0 ' + imgObj + ' 0 R >> /ProcSet [/PDF /ImageC] >>' +
          ' /Contents ' + contentObj + ' 0 R >>\nendobj\n');
      const stream = 'q ' + PAGE_W + ' 0 0 ' + PAGE_H + ' 0 0 cm /Im0 Do Q\n';
      openObj(contentObj);
      put('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream\nendobj\n');
      openObj(imgObj);
      put('<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpeg.length + ' >>\nstream\n');
      put(pg.jpeg);
      put('\nendstream\nendobj\n');
    });

    const xrefAt = len;
    let xref = 'xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n';
    for (let i = 1; i <= total; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    put(xref);
    put('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF\n');

    const out = new Uint8Array(len);
    let at = 0;
    for (const b of parts) { out.set(b, at); at += b.length; }
    return out;
  }

  /* ---------------- التحويل ---------------- */
  async function convert(file, onStep) {
    const zip = await openZip(await file.arrayBuffer());
    const names = slideNames(zip);
    if (!names.length) throw new Error('مفيش شرائح في الملف ده');
    const deck = file.name.replace(/\.pptx?$/i, '');
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_W * SCALE);
    canvas.height = Math.round(PAGE_H * SCALE);
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);
    const pages = [];
    for (let i = 0; i < names.length; i++) {
      if (onStep) onStep(i + 1, names.length);
      drawSlide(ctx, deck, slideModel(await readText(zip, names[i])), i, names.length);
      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.82));
      if (!blob) throw new Error('المتصفح مش قادر يرسم الشرائح');
      pages.push({jpeg: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height});
    }
    return {bytes: buildPdf(pages), name: deck + '.pdf', count: names.length, pages};
  }

  /* ---------------- الواجهة ---------------- */
  function notice(text) {
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;z-index:90;left:50%;bottom:26px;transform:translateX(-50%);' +
      'background:#142344;color:#fff;font:600 13px/1.6 system-ui,sans-serif;padding:12px 18px;' +
      'border-radius:14px;box-shadow:0 10px 30px #0b1a3a55;max-width:86vw;text-align:center';
    el.textContent = text;
    document.body.append(el);
    return {set(m) { el.textContent = m; }, close() { el.remove(); }};
  }

  function done(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2600);
  }

  function hook() {
    window.addEventListener('change', async event => {
      const input = event.target;
      if (!input || input.id !== 'file') return;
      const file = input.files && input.files[0];
      if (!isDeck(file)) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      const box = notice('بفتح ملف الشرائح…');
      try {
        const result = await convert(file, (i, n) => box.set('بتحوّل الشريحة ' + i + ' من ' + n + '…'));
        box.set('بجهّز الـ PDF…');
        const pdf = new File([result.bytes], result.name, {type: 'application/pdf', lastModified: Date.now()});
        const dt = new DataTransfer();
        dt.items.add(pdf);
        input.files = dt.files;
        box.close();
        done('تم تحويل الملف لـ PDF وهو دلوقتي في مكتبتك');
        setTimeout(() => input.dispatchEvent(new Event('change', {bubbles: true})), 0);
      } catch (err) {
        box.close();
        console.error('pptx-to-pdf', err);
        alert('مش قادر أحوّل الملف ده لـ PDF. جرّب تحوّله من PowerPoint نفسه وبعدين ضيفه.');
      }
    }, true);

    const accept = () => {
      const input = document.getElementById('file');
      if (!input) return setTimeout(accept, 300);
      input.accept = 'application/pdf,.pdf,.pptx,.ppt,' +
        'application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint';
    };
    accept();
  }

  window.__sha3rawyPptxPdf = {convert, buildPdf, openZip};

  if (typeof document === 'undefined') {
    module.exports = {openZip, readText, slideNames, buildPdf, convert};
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hook);
  } else {
    hook();
  }
})();
