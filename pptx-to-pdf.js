/* sha3rawy PDF: تحويل ملف PowerPoint (pptx) إلى PDF جوه المتصفح.
   كل شريحة بتترسم على canvas بنفس مقاسها الحقيقي: الخلفية، الصور، الأشكال، والنص
   في مكانه. من غير إنترنت، من غير مكتبات خارجية، ومن غير رفع الملف لأي مكان. */
(() => {
  'use strict';
  if (window.__sha3rawyPptxPdf) return;

  const RENDER_W = 1600;
  const EMU_PT = 12700;
  const FONT_STACK = '"Segoe UI","Noto Sans Arabic","Noto Naskh Arabic",Tahoma,Arial,system-ui,sans-serif';
  const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

  /* ---------------- ZIP ---------------- */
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

  function entryBytes(zip, name) {
    const entry = zip.index.get(name);
    if (!entry) return null;
    const dv = zip.dv;
    const start = entry.offset + 30 + dv.getUint16(entry.offset + 26, true) + dv.getUint16(entry.offset + 28, true);
    const raw = zip.u8.subarray(start, start + entry.size);
    if (entry.method === 0) return raw;
    if (entry.method !== 8) throw new Error('طريقة ضغط غير مدعومة داخل الملف');
    return raw; // deflated; caller uses inflate
  }

  async function inflate(raw) {
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function readBinary(zip, name) {
    const entry = zip.index.get(name);
    if (!entry) return null;
    const raw = entryBytes(zip, name);
    if (entry.method === 0) return raw;
    return inflate(raw);
  }

  async function readText(zip, name) {
    const entry = zip.index.get(name);
    if (!entry) return '';
    const bytes = await readBinary(zip, name);
    return new TextDecoder().decode(bytes);
  }

  function slideNames(zip) {
    return [...zip.index.keys()]
      .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
      .sort((a, b) => parseInt(a.match(/(\d+)\.xml$/)[1], 10) - parseInt(b.match(/(\d+)\.xml$/)[1], 10));
  }

  /* ---------------- XML ---------------- */
  const parseXml = text => new DOMParser().parseFromString(text, 'application/xml');
  const kid = (el, name) => {
    if (!el) return null;
    for (const c of el.children) if (c.localName === name) return c;
    return null;
  };
  const kids = (el, name) => {
    const out = [];
    if (!el) return out;
    for (const c of el.children) if (c.localName === name) out.push(c);
    return out;
  };
  const all = (el, name) => (el ? [...el.getElementsByTagNameNS('*', name)] : []);
  const num = (el, name, dflt) => {
    const v = el && el.getAttribute(name);
    return v === null || v === undefined || v === '' ? dflt : +v;
  };
  const pt = emu => (+emu || 0) / EMU_PT;

  /* ---------------- ألوان ---------------- */
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  const hex2rgb = h => {
    const s = (h || '#000').replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16);
    return {r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255};
  };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('');

  function applyMods(hex, el) {
    let {r, g, b} = hex2rgb(hex);
    for (const m of [...el.children]) {
      const v = (+m.getAttribute('val') || 0) / 100000;
      const t = m.localName;
      if (t === 'lumMod') { r *= v; g *= v; b *= v; }
      else if (t === 'lumOff') { r += 255 * v; g += 255 * v; b += 255 * v; }
      else if (t === 'tint') { r = r * v + 255 * (1 - v); g = g * v + 255 * (1 - v); b = b * v + 255 * (1 - v); }
      else if (t === 'shade') { r *= v; g *= v; b *= v; }
    }
    return rgb2hex(r, g, b);
  }

  /* عنصر لون واحد: srgbClr / schemeClr / sysClr / prstClr */
  function colorEl(el, theme) {
    if (!el) return null;
    const t = el.localName;
    if (t === 'srgbClr') return applyMods('#' + (el.getAttribute('val') || '000000'), el);
    if (t === 'schemeClr') {
      const name = el.getAttribute('val');
      const base = theme && theme[name] ? theme[name] : '#000000';
      return applyMods(base, el);
    }
    if (t === 'sysClr') return applyMods('#' + (el.getAttribute('lastClr') || '000000'), el);
    if (t === 'prstClr') return '#' + ({black: '000000', white: 'FFFFFF', red: 'FF0000', blue: '0000FF', green: '008000', gray: '808080'}[el.getAttribute('val')] || '000000');
    return null;
  }

  function colorFrom(container, theme) {
    if (!container) return null;
    const holder = kid(container, 'solidFill') || container;
    for (const c of holder.children) {
      if (/^(srgbClr|schemeClr|sysClr|prstClr)$/.test(c.localName)) return colorEl(c, theme);
    }
    return null;
  }

  /* تعبئة شكل: solidFill / gradFill / noFill / blipFill(متجاهَل) */
  function fillOf(spPr, theme) {
    if (!spPr) return null;
    const solid = kid(spPr, 'solidFill');
    if (solid) return {type: 'solid', color: colorFrom(solid, theme) || '#ffffff'};
    const grad = kid(spPr, 'gradFill');
    if (grad) {
      const stops = kids(kid(grad, 'gsLst'), 'gs').map(gs => ({
        pos: num(gs, 'pos', 0) / 100000,
        color: colorFrom(gs, theme) || '#ffffff'
      }));
      const lin = kid(grad, 'lin');
      const ang = lin ? (num(lin, 'ang', 0) / 60000) : 90;
      if (stops.length) return {type: 'grad', stops, ang};
    }
    if (kid(spPr, 'noFill')) return {type: 'none'};
    return null;
  }

  /* حدود الشكل */
  function lineOf(spPr, theme) {
    if (!spPr) return null;
    const ln = kid(spPr, 'ln');
    if (!ln) return null;
    if (kid(ln, 'noFill')) return null;
    const solid = kid(ln, 'solidFill');
    const color = solid ? (colorFrom(solid, theme) || '#000000') : null;
    if (!color) return null;
    return {color, width: pt(num(ln, 'w', 12700)) || 0.75};
  }

  /* ---------------- العلاقات (rels) ---------------- */
  const relsPathFor = part => {
    const i = part.lastIndexOf('/');
    return part.slice(0, i + 1) + '_rels/' + part.slice(i + 1) + '.rels';
  };
  function resolvePath(base, target) {
    if (!target) return '';
    if (target.charAt(0) === '/') return target.slice(1);
    const parts = base.split('/');
    parts.pop();
    for (const seg of target.split('/')) {
      if (seg === '..') parts.pop();
      else if (seg !== '.') parts.push(seg);
    }
    return parts.join('/');
  }
  async function readRels(zip, part) {
    const map = new Map();
    const text = await readText(zip, relsPathFor(part));
    if (!text) return map;
    for (const r of all(parseXml(text), 'Relationship')) {
      map.set(r.getAttribute('Id'), {
        type: r.getAttribute('Type') || '',
        target: resolvePath(part, r.getAttribute('Target') || ''),
        external: r.getAttribute('TargetMode') === 'External'
      });
    }
    return map;
  }
  const relTarget = (rels, id) => (rels.get(id) || {}).target || '';

  /* ---------------- الثيم والألوان الأساسية ---------------- */
  async function readTheme(zip, path) {
    const raw = {};
    if (!path) return raw;
    const doc = parseXml(await readText(zip, path));
    const scheme = all(doc, 'clrScheme')[0];
    if (scheme) for (const c of scheme.children) raw[c.localName] = colorFrom(c, null) || '#000000';
    return raw;
  }
  function themeWithMap(raw, clrMap) {
    const out = Object.assign({}, raw);
    if (clrMap) for (const a of clrMap.attributes) if (raw[a.value]) out[a.name] = raw[a.value];
    return out;
  }

  /* ---------------- الماستر واللاي أوت ---------------- */
  const NV = {sp: 'nvSpPr', pic: 'nvPicPr', graphicFrame: 'nvGraphicFramePr', cxnSp: 'nvCxnSpPr', grpSp: 'nvGrpSpPr'};
  function phOf(el) {
    const nv = kid(el, NV[el.localName] || 'nvSpPr');
    const ph = kid(kid(nv, 'nvPr'), 'ph');
    if (!ph) return null;
    return {type: ph.getAttribute('type') || 'body', idx: num(ph, 'idx', 0)};
  }
  function xfrmOf(el) {
    const xf = kid(kid(el, 'spPr'), 'xfrm') || (el.localName === 'graphicFrame' ? kid(el, 'xfrm') : null);
    if (!xf) return null;
    const off = kid(xf, 'off'), ext = kid(xf, 'ext');
    return {
      x: num(off, 'x', 0), y: num(off, 'y', 0),
      w: num(ext, 'cx', 0), h: num(ext, 'cy', 0),
      rot: num(xf, 'rot', 0) / 60000,
      flipH: xf.getAttribute('flipH') === '1',
      flipV: xf.getAttribute('flipV') === '1'
    };
  }
  const spTreeOf = doc => (doc ? all(doc, 'spTree')[0] : null);

  function findPh(spTree, ph) {
    if (!spTree || !ph) return null;
    let byType = null;
    for (const el of spTree.children) {
      const p = phOf(el);
      if (!p) continue;
      if (ph.idx && p.idx === ph.idx && p.type === ph.type) return el;
      if (ph.idx && p.idx === ph.idx && !byType) byType = el;
      if (p.type === ph.type && !byType) byType = el;
    }
    return byType;
  }

  /* خصائص النص الافتراضية: ماستر ← لاي أوت ← الشكل نفسه */
  function levelsOf(styleEl, theme) {
    const out = {};
    if (!styleEl) return out;
    for (let i = 1; i <= 9; i++) {
      const lvl = kid(styleEl, 'lvl' + i + 'pPr');
      if (!lvl) continue;
      const d = kid(lvl, 'defRPr');
      const bu = kid(lvl, 'buChar');
      out[i] = {
        algn: lvl.getAttribute('algn') || null,
        size: d ? num(d, 'sz', 0) / 100 : 0,
        bold: !!(d && d.getAttribute('b') === '1'),
        italic: !!(d && d.getAttribute('i') === '1'),
        color: d ? colorFrom(d, theme) : null,
        bullet: kid(lvl, 'buNone') ? '' : (bu ? bu.getAttribute('char') : (kid(lvl, 'buAutoNum') ? '#' : undefined)),
        marL: num(lvl, 'marL', 0),
        indent: num(lvl, 'indent', 0)
      };
    }
    return out;
  }

  async function readMaster(zip, path, cache) {
    if (cache.has(path)) return cache.get(path);
    const doc = parseXml(await readText(zip, path));
    const root = doc.documentElement;
    const rels = await readRels(zip, path);
    let themePath = '';
    for (const r of rels.values()) if (/\/theme$/.test(r.type)) themePath = r.target;
    const rawTheme = await readTheme(zip, themePath);
    const clrMap = kid(root, 'clrMap');
    const theme = themeWithMap(rawTheme, clrMap);
    const tx = kid(root, 'txStyles');
    const master = {
      path, doc, rels, theme,
      styles: {
        title: levelsOf(kid(tx, 'titleStyle'), theme),
        body: levelsOf(kid(tx, 'bodyStyle'), theme),
        other: levelsOf(kid(tx, 'otherStyle'), theme)
      },
      spTree: spTreeOf(doc)
    };
    cache.set(path, master);
    return master;
  }

  async function readLayout(zip, path, cache, masterCache) {
    if (cache.has(path)) return cache.get(path);
    const doc = parseXml(await readText(zip, path));
    const rels = await readRels(zip, path);
    let masterPath = '';
    for (const r of rels.values()) if (/\/slideMaster$/.test(r.type)) masterPath = r.target;
    const master = masterPath ? await readMaster(zip, masterPath, masterCache) : null;
    const layout = {path, doc, rels, master, spTree: spTreeOf(doc), bg: kid(kid(doc.documentElement, 'cSld'), 'bg')};
    cache.set(path, layout);
    return layout;
  }

  async function readPresentation(zip) {
    const path = 'ppt/presentation.xml';
    const doc = parseXml(await readText(zip, path));
    const sldSz = kid(doc.documentElement, 'sldSz');
    return {
      cx: num(sldSz, 'cx', 9144000),
      cy: num(sldSz, 'cy', 6858000),
      layoutCache: new Map(),
      masterCache: new Map()
    };
  }

  async function slideContext(zip, pres, slidePath) {
    const rels = await readRels(zip, slidePath);
    let layoutPath = '';
    for (const r of rels.values()) if (/\/slideLayout$/.test(r.type)) layoutPath = r.target;
    const layout = layoutPath ? await readLayout(zip, layoutPath, pres.layoutCache, pres.masterCache) : null;
    const master = layout ? layout.master : null;
    const doc = parseXml(await readText(zip, slidePath));
    return {doc, rels, layout, master, theme: (master && master.theme) || {}};
  }

  /* ---------------- هندسة العناصر النائبة ---------------- */
  function placeholderRect(el, ctx) {
    const own = xfrmOf(el);
    if (own) return own;
    const ph = phOf(el);
    if (!ph) return null;
    const laySp = findPh(ctx.layout && ctx.layout.spTree, ph);
    if (laySp) {
      const xf = xfrmOf(laySp);
      if (xf) return xf;
      const masSp = findPh(ctx.master && ctx.master.spTree, phOf(laySp) || ph);
      if (masSp) {
        const mxf = xfrmOf(masSp);
        if (mxf) return mxf;
      }
    }
    const masSp2 = findPh(ctx.master && ctx.master.spTree, ph);
    if (masSp2) {
      const mxf = xfrmOf(masSp2);
      if (mxf) return mxf;
    }
    return null;
  }

  function defaultRect(ph, W, H) {
    if (ph && /^(title|ctrTitle)$/.test(ph.type)) {
      return {x: W * 0.07, y: H * 0.05, w: W * 0.86, h: H * 0.2, rot: 0, flipH: false, flipV: false};
    }
    return {x: W * 0.07, y: H * 0.28, w: W * 0.86, h: H * 0.6, rot: 0, flipH: false, flipV: false};
  }

  /* سلسلة أنماط النص لشكل: ماستر ← لاي أوت ← الشكل */
  function styleChain(el, ctx) {
    const ph = phOf(el);
    const laySp = findPh(ctx.layout && ctx.layout.spTree, ph || {type: 'body', idx: 0});
    const type = ph ? ph.type : '';
    let base = ctx.master && ctx.master.styles ? ctx.master.styles.other : {};
    if (ctx.master && ctx.master.styles) {
      if (/^(title|ctrTitle)$/.test(type)) base = ctx.master.styles.title;
      else if (/^(body|obj|subTitle|halfBody)$/.test(type)) base = ctx.master.styles.body;
    }
    const masSp = findPh(ctx.master && ctx.master.spTree, ph || {type: 'body', idx: 0});
    const masLevels = masSp ? levelsOf(kid(kid(masSp, 'txBody'), 'lstStyle'), ctx.theme) : {};
    const layLevels = laySp ? levelsOf(kid(kid(laySp, 'txBody'), 'lstStyle'), ctx.theme) : {};
    const ownLevels = levelsOf(kid(kid(el, 'txBody'), 'lstStyle'), ctx.theme);
    return lvl => {
      const n = Math.max(1, Math.min(9, lvl + 1));
      return Object.assign({size: 0, bold: false, italic: false, color: null, bullet: undefined, marL: 0, indent: 0, algn: null},
        base[n] || base[1] || {}, masLevels[n] || {}, layLevels[n] || {}, ownLevels[n] || {});
    };
  }

  /* ---------------- النص ---------------- */
  function runProps(rPr, defRPr, style, theme) {
    const rSz = rPr ? num(rPr, 'sz', 0) : 0;
    const dSz = defRPr ? num(defRPr, 'sz', 0) : 0;
    const size = (rSz ? rSz / 100 : 0) || (dSz ? dSz / 100 : 0) || style.size || 18;
    const bold = !!((rPr && rPr.getAttribute('b') === '1') || (defRPr && defRPr.getAttribute('b') === '1') || style.bold);
    const italic = !!((rPr && rPr.getAttribute('i') === '1') || (defRPr && defRPr.getAttribute('i') === '1') || style.italic);
    const color = (rPr && colorFrom(rPr, theme)) || (defRPr && colorFrom(defRPr, theme)) || style.color || '#000000';
    return {size, bold, italic, color};
  }

  function spacingOf(el) {
    if (!el) return null;
    const pct = kid(el, 'spcPct');
    if (pct) return {mul: num(pct, 'val', 100000) / 100000};
    const pts = kid(el, 'spcPts');
    if (pts) return {pts: num(pts, 'val', 0) / 100};
    return null;
  }

  function parseParas(txBody, style, theme) {
    const out = [];
    if (!txBody) return out;
    for (const p of kids(txBody, 'p')) {
      const pPr = kid(p, 'pPr');
      const lvl = num(pPr, 'lvl', 0);
      const st = style(lvl);
      const defRPr = kid(pPr, 'defRPr');
      const buNone = kid(pPr, 'buNone'), buChar = kid(pPr, 'buChar'), buAuto = kid(pPr, 'buAutoNum');
      let bullet = st.bullet;
      if (buNone) bullet = '';
      else if (buChar) bullet = buChar.getAttribute('char') || '•';
      else if (buAuto) bullet = '#';
      const runs = [];
      for (const c of p.children) {
        if (c.localName === 'r' || c.localName === 'fld') {
          const t = kid(c, 't');
          const text = t ? t.textContent : '';
          if (!text) continue;
          runs.push(Object.assign({text}, runProps(kid(c, 'rPr'), defRPr, st, theme)));
        } else if (c.localName === 'br') {
          runs.push({text: '\n', br: true, size: st.size || 18, color: st.color || '#000000', bold: false, italic: false});
        }
      }
      const text = runs.map(r => r.text).join('');
      const lnSpc = spacingOf(kid(pPr, 'lnSpc'));
      const spcBef = spacingOf(kid(pPr, 'spcBef'));
      const spcAft = spacingOf(kid(pPr, 'spcAft'));
      if (!text.trim()) { out.push({empty: true, size: st.size || 18, lnSpc, spcBef, spcAft}); continue; }
      const algn = (pPr && pPr.getAttribute('algn')) || st.algn || null;
      const rtlAttr = pPr ? pPr.getAttribute('rtl') : null;
      const rtl = rtlAttr === '1' ||
        (rtlAttr !== '0' && ARABIC.test(text) && (!algn || algn === 'r' || algn === 'ctr'));
      out.push({
        runs, text, lvl, bullet, algn, rtl, lnSpc, spcBef, spcAft,
        marL: st.marL, indent: st.indent,
        size: Math.max.apply(null, runs.map(r => r.size))
      });
    }
    return out;
  }

  function bodyProps(txBody) {
    const bp = kid(txBody, 'bodyPr');
    const norm = kid(bp, 'normAutofit');
    return {
      ins: {
        l: pt(num(bp, 'lIns', 91440)), r: pt(num(bp, 'rIns', 91440)),
        t: pt(num(bp, 'tIns', 45720)), b: pt(num(bp, 'bIns', 45720))
      },
      anchor: (bp && bp.getAttribute('anchor')) || 't',
      wrap: !(bp && bp.getAttribute('wrap') === 'none'),
      scale: norm ? num(norm, 'fontScale', 100000) / 100000 : 1
    };
  }

  /* ---------------- الصور ---------------- */
  const imgCache = new Map();
  async function loadImage(zip, path) {
    if (imgCache.has(path)) return imgCache.get(path);
    let bmp = null;
    try {
      const bytes = await readBinary(zip, path);
      const type = /\.png$/i.test(path) ? 'image/png' : /\.jpe?g$/i.test(path) ? 'image/jpeg'
        : /\.gif$/i.test(path) ? 'image/gif' : /\.bmp$/i.test(path) ? 'image/bmp' : '';
      if (bytes && type) bmp = await createImageBitmap(new Blob([bytes], {type}));
    } catch (e) { bmp = null; }
    imgCache.set(path, bmp);
    return bmp;
  }

  function srcRectOf(el) {
    const sr = kid(kid(el, 'blipFill'), 'srcRect');
    if (!sr) return null;
    return {
      l: num(sr, 'l', 0) / 100000, r: num(sr, 'r', 0) / 100000,
      t: num(sr, 't', 0) / 100000, b: num(sr, 'b', 0) / 100000
    };
  }

  function geomOf(el) {
    const g = kid(kid(el, 'spPr'), 'prstGeom');
    return g ? g.getAttribute('prst') : null;
  }

  /* ---------------- المشي على شجرة الأشكال ---------------- */
  const rootTransform = () => ({ax: 1 / EMU_PT, bx: 0, ay: 1 / EMU_PT, by: 0});

  function walkShapes(spTree, tr, out) {
    if (!spTree) return out;
    for (const el of spTree.children) {
      const t = el.localName;
      if (t === 'sp' || t === 'pic' || t === 'cxnSp' || t === 'graphicFrame') out.push({el, tr});
      else if (t === 'grpSp') {
        const xf = kid(kid(el, 'grpSpPr'), 'xfrm');
        let next = tr;
        if (xf) {
          const off = kid(xf, 'off'), ext = kid(xf, 'ext'), chOff = kid(xf, 'chOff'), chExt = kid(xf, 'chExt');
          const cx = num(ext, 'cx', 0), cy = num(ext, 'cy', 0);
          const chx = num(chExt, 'cx', 0) || cx, chy = num(chExt, 'cy', 0) || cy;
          const kx = chx ? cx / chx : 1, ky = chy ? cy / chy : 1;
          next = {
            ax: tr.ax * kx,
            bx: tr.ax * (num(off, 'x', 0) - num(chOff, 'x', 0) * kx) + tr.bx,
            ay: tr.ay * ky,
            by: tr.ay * (num(off, 'y', 0) - num(chOff, 'y', 0) * ky) + tr.by
          };
        }
        walkShapes(el, next, out);
      }
    }
    return out;
  }

  /* ---------------- مسارات وأشكال ---------------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, rr); return; }
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function pathFor(ctx, rect, prst) {
    const x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    if (prst === 'ellipse' || prst === 'circle') {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
      return;
    }
    if (prst === 'roundRect') { roundRectPath(ctx, x, y, w, h, Math.min(Math.abs(w), Math.abs(h)) * 0.17); return; }
    if (prst === 'line') { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); return; }
    if (prst === 'triangle') {
      ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); return;
    }
    if (prst === 'diamond') {
      ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); return;
    }
    if (prst === 'chevron') {
      const k = Math.min(Math.abs(w) * 0.25, Math.abs(h) * 0.5);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w - k, y); ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - k, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x + k, y + h / 2); ctx.closePath(); return;
    }
    ctx.beginPath(); ctx.rect(x, y, w, h);
  }

  function applyFill(ctx, fill, rect) {
    if (!fill || fill.type === 'none') return false;
    if (fill.type === 'solid') { ctx.fillStyle = fill.color; return true; }
    if (fill.type === 'grad' && fill.stops.length) {
      const a = ((fill.ang || 0) * Math.PI) / 180;
      const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
      const len = Math.abs(rect.w * Math.cos(a)) + Math.abs(rect.h * Math.sin(a));
      const g = ctx.createLinearGradient(
        cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2,
        cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2
      );
      for (const s of fill.stops) g.addColorStop(Math.max(0, Math.min(1, s.pos)), s.color);
      ctx.fillStyle = g;
      return true;
    }
    return false;
  }

  /* ---------------- تنسيق النص ---------------- */
  const fontStr = (style, size) =>
    (style.italic ? 'italic ' : '') + (style.bold ? '700' : '400') + ' ' + size.toFixed(2) + 'px ' + FONT_STACK;

  function wordsOf(p) {
    const words = [];
    for (const run of p.runs) {
      if (run.br) { words.push({br: true}); continue; }
      const parts = run.text.replace(/\s+/g, ' ').split(' ');
      for (const w of parts) if (w) words.push({text: w, style: run});
    }
    return words;
  }

  function buildLines(ctx, p, maxW, scale) {
    const words = wordsOf(p);
    const lines = [];
    let cur = [], curW = 0;
    for (const w of words) {
      if (w.br) { lines.push(cur); cur = []; curW = 0; continue; }
      const size = w.style.size * scale;
      ctx.font = fontStr(w.style, size);
      const ww = ctx.measureText(w.text).width;
      const sp = cur.length ? ctx.measureText(' ').width : 0;
      if (cur.length && curW + sp + ww > maxW) { lines.push(cur); cur = []; curW = 0; }
      cur.push(w);
      curW += (cur.length > 1 ? sp : 0) + ww;
    }
    if (cur.length) lines.push(cur);
    return lines;
  }

  function lineWidth(ctx, words, scale) {
    let total = 0;
    words.forEach((w, i) => {
      ctx.font = fontStr(w.style, w.style.size * scale);
      total += ctx.measureText(w.text).width;
      if (i < words.length - 1) total += ctx.measureText(' ').width;
    });
    return total;
  }

  function layoutParas(ctx, paras, maxW, scale) {
    const items = [];
    let h = 0;
    for (const p of paras) {
      const size = (p.size || 18) * scale;
      const lh = p.lnSpc && p.lnSpc.pts ? p.lnSpc.pts * scale
        : size * 1.2 * (p.lnSpc && p.lnSpc.mul ? p.lnSpc.mul : 1);
      if (p.spcBef && p.spcBef.pts) { const s = p.spcBef.pts * scale; items.push({space: s}); h += s; }
      if (p.empty) { items.push({blank: true, h: lh}); h += lh; continue; }
      const indent = Math.max(0, p.marL ? pt(p.marL) : p.lvl * 22);
      const firstIndent = p.indent ? pt(p.indent) : 0;
      const availW = Math.max(24, maxW - indent);
      const lines = buildLines(ctx, p, availW, scale);
      const bullet = p.bullet === undefined ? (p.lvl ? '•' : '') : p.bullet;
      lines.forEach((words, i) => {
        items.push({
          words, size, lh, indent, availW,
          align: p.algn, rtl: p.rtl,
          bullet: i === 0 ? bullet : '',
          gap: Math.max(3, -firstIndent)
        });
        h += lh;
      });
      if (p.spcAft && p.spcAft.pts) { const s = p.spcAft.pts * scale; items.push({space: s}); h += s; }
    }
    return {items, h};
  }

  function drawTextLine(ctx, item, y, boxLeft, boxW, scale) {
    if (!item.words || !item.words.length) return;
    const w = lineWidth(ctx, item.words, scale);
    const align = item.align || (item.rtl ? 'r' : 'l');
    let x;
    if (align === 'ctr') x = boxLeft + (boxW - w) / 2;
    else if (align === 'r') x = boxLeft + boxW - w;
    else x = boxLeft;
    const baseY = y + item.lh * 0.78;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const first = item.words[0].style;
    const uniform = item.words.every(wd =>
      wd.style.size === first.size && wd.style.bold === first.bold &&
      wd.style.italic === first.italic && wd.style.color === first.color);
    if (uniform) {
      ctx.font = fontStr(first, first.size * scale);
      ctx.fillStyle = first.color;
      ctx.direction = item.rtl ? 'rtl' : 'ltr';
      ctx.fillText(item.words.map(wd => wd.text).join(' '), x, baseY);
      ctx.direction = 'ltr';
      return;
    }
    if (item.rtl) {
      let cursor = x + w;
      item.words.forEach((word, i) => {
        const size = word.style.size * scale;
        ctx.font = fontStr(word.style, size);
        ctx.fillStyle = word.style.color;
        const isAr = ARABIC.test(word.text);
        ctx.direction = isAr ? 'rtl' : 'ltr';
        ctx.textAlign = isAr ? 'right' : 'left';
        const ww = ctx.measureText(word.text).width;
        if (isAr) ctx.fillText(word.text, cursor, baseY);
        else ctx.fillText(word.text, cursor - ww, baseY);
        cursor -= ww;
        if (i < item.words.length - 1) cursor -= ctx.measureText(' ').width;
      });
    } else {
      let cursor = x;
      item.words.forEach((word, i) => {
        const size = word.style.size * scale;
        ctx.font = fontStr(word.style, size);
        ctx.fillStyle = word.style.color;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillText(word.text, cursor, baseY);
        cursor += ctx.measureText(word.text).width;
        if (i < item.words.length - 1) cursor += ctx.measureText(' ').width;
      });
    }
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
  }

  function drawTextBox(ctx, el, rect, ctxSlide, opts) {
    const txBody = kid(el, 'txBody');
    if (!txBody) return;
    const bp = bodyProps(txBody);
    const style = (opts && opts.style) || styleChain(el, ctxSlide);
    if (opts && opts.anchor) bp.anchor = opts.anchor;
    if (opts && opts.ins) bp.ins = opts.ins;
    const paras = parseParas(txBody, style, ctxSlide.theme);
    if (!paras.length) return;
    const boxLeft = rect.x + bp.ins.l;
    const boxTop = rect.y + bp.ins.t;
    const boxW = Math.max(2, rect.w - bp.ins.l - bp.ins.r);
    const boxH = Math.max(2, rect.h - bp.ins.t - bp.ins.b);
    let scale = Math.min(1, bp.scale || 1);
    let lay = layoutParas(ctx, paras, boxW, scale);
    let guard = 0;
    while (lay.h > boxH && scale > 0.4 && guard++ < 30) {
      scale *= 0.94;
      lay = layoutParas(ctx, paras, boxW, scale);
    }
    let y = boxTop;
    if (bp.anchor === 'ctr') y = boxTop + (boxH - lay.h) / 2;
    else if (bp.anchor === 'b') y = boxTop + boxH - lay.h;
    for (const item of lay.items) {
      if (item.space) { y += item.space; continue; }
      if (item.blank) { y += item.h; continue; }
      const indent = item.indent || 0;
      const left = item.rtl ? boxLeft : boxLeft + indent;
      const width = Math.max(10, boxW - indent);
      if (item.bullet) {
        const size = item.size;
        const rightSide = item.align === 'r' || (item.align !== 'l' && item.rtl);
        ctx.font = fontStr({bold: false, italic: false}, size);
        ctx.fillStyle = (item.words[0] && item.words[0].style.color) || '#000';
        ctx.textAlign = rightSide ? 'left' : 'right';
        ctx.direction = 'ltr';
        const gap = item.gap || 3;
        const bx = rightSide ? left + width + gap : left - gap;
        const ch = item.bullet === '#' ? '1.' : item.bullet;
        ctx.fillText(ch, bx, y + item.lh * 0.78);
        ctx.textAlign = 'left';
      }
      drawTextLine(ctx, item, y, left, width, scale);
      y += item.lh;
    }
  }

  /* ---------------- رسم العناصر ---------------- */
  function rectOfXf(xf, tr) {
    return {
      x: tr.ax * xf.x + tr.bx, y: tr.ay * xf.y + tr.by,
      w: xf.w * tr.ax, h: xf.h * tr.ay
    };
  }

  function themeFillFallback(el, ctxSlide) {
    const style = kid(el, 'style');
    if (!style) return null;
    const ref = kid(style, 'fillRef');
    if (!ref) return null;
    const idx = num(ref, 'idx', 0);
    if (!idx) return null;
    const color = colorFrom(ref, ctxSlide.theme);
    return color ? {type: 'solid', color} : null;
  }

  function drawSp(ctx, el, rect, ctxSlide) {
    const spPr = kid(el, 'spPr');
    const prst = geomOf(el);
    let fill = fillOf(spPr, ctxSlide.theme);
    if (!fill && !phOf(el)) fill = themeFillFallback(el, ctxSlide);
    const line = lineOf(spPr, ctxSlide.theme);
    if (prst === 'line') {
      if (line) {
        ctx.strokeStyle = line.color;
        ctx.lineWidth = Math.max(0.4, line.width);
        ctx.beginPath();
        ctx.moveTo(rect.x, rect.y);
        ctx.lineTo(rect.x + rect.w, rect.y + rect.h);
        ctx.stroke();
      }
    } else {
      pathFor(ctx, rect, prst);
      if (applyFill(ctx, fill, rect)) ctx.fill();
      if (line) {
        ctx.strokeStyle = line.color;
        ctx.lineWidth = Math.max(0.4, line.width);
        ctx.stroke();
      }
    }
    drawTextBox(ctx, el, rect, ctxSlide);
  }

  async function drawPicture(ctx, el, rect, ctxSlide, zip) {
    const blip = all(el, 'blip')[0];
    const embed = blip ? [...blip.attributes].find(a => a.localName === 'embed') : null;
    const path = embed ? relTarget(ctxSlide.rels, embed.value) : '';
    const bmp = path ? await loadImage(zip, path) : null;
    const prst = geomOf(el);
    const line = lineOf(kid(el, 'spPr'), ctxSlide.theme);
    ctx.save();
    if (prst === 'ellipse' || prst === 'circle' || prst === 'roundRect') {
      pathFor(ctx, rect, prst);
      ctx.clip();
    }
    if (bmp) {
      const sr = srcRectOf(el);
      const sx = bmp.width * (sr ? sr.l : 0);
      const sy = bmp.height * (sr ? sr.t : 0);
      const sw = Math.max(1, bmp.width * (1 - (sr ? sr.l + sr.r : 0)));
      const sh = Math.max(1, bmp.height * (1 - (sr ? sr.t + sr.b : 0)));
      ctx.drawImage(bmp, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h);
    } else if (line) {
      ctx.fillStyle = '#eef2f8';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    ctx.restore();
    if (line) {
      pathFor(ctx, rect, prst);
      ctx.strokeStyle = line.color;
      ctx.lineWidth = Math.max(0.4, line.width);
      ctx.stroke();
    }
  }

  function arrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, size * 0.45);
    ctx.lineTo(-size, -size * 0.45);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawConnector(ctx, el, xf, tr, ctxSlide) {
    const ln = kid(kid(el, 'spPr'), 'ln');
    const color = ln && kid(ln, 'solidFill') ? (colorFrom(kid(ln, 'solidFill'), ctxSlide.theme) || '#000000') : '#000000';
    const width = Math.max(0.5, pt(num(ln, 'w', 12700)));
    let x1 = xf.x, y1 = xf.y, x2 = xf.x + xf.w, y2 = xf.y + xf.h;
    if (xf.flipH) { const t = x1; x1 = x2; x2 = t; }
    if (xf.flipV) { const t = y1; y1 = y2; y2 = t; }
    const a = rectOfXf({x: x1, y: y1, w: 0, h: 0}, tr);
    const b = rectOfXf({x: x2, y: y2, w: 0, h: 0}, tr);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const size = Math.max(4, width * 3.2);
    const tail = kid(ln, 'tailEnd');
    const head = kid(ln, 'headEnd');
    if (tail && tail.getAttribute('type') && tail.getAttribute('type') !== 'none') arrowHead(ctx, b.x, b.y, angle, size, color);
    if (head && head.getAttribute('type') && head.getAttribute('type') !== 'none') arrowHead(ctx, a.x, a.y, angle + Math.PI, size, color);
  }

  const tint = (hex, k) => {
    const {r, g, b} = hex2rgb(hex);
    return rgb2hex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k);
  };

  function drawTable(ctx, el, rect, ctxSlide) {
    const tbl = all(el, 'tbl')[0];
    if (!tbl) return;
    const tblPr = kid(tbl, 'tblPr');
    const firstRow = !tblPr || tblPr.getAttribute('firstRow') !== '0';
    const bandRow = !tblPr || tblPr.getAttribute('bandRow') !== '0';
    const accent = (ctxSlide.theme && ctxSlide.theme.accent1) || '#4472C4';
    const cols = kids(kid(tbl, 'tblGrid'), 'gridCol').map(c => num(c, 'w', 0));
    const totalW = cols.reduce((a, b) => a + b, 0) || 1;
    const rows = kids(tbl, 'tr');
    const totalH = rows.reduce((a, r) => a + num(r, 'h', 0), 0) || 1;
    const sx = rect.w / totalW, sy = rect.h / totalH;
    let y = rect.y;
    rows.forEach((row, ri) => {
      const rh = num(row, 'h', 0) * sy;
      let x = rect.x;
      for (let i = 0; i < cols.length; i++) {
        const cell = kids(row, 'tc')[i];
        const cw = cols[i] * sx;
        const cellRect = {x, y, w: cw, h: rh};
        if (cell) {
          const tcPr = kid(cell, 'tcPr');
          let fill = fillOf(tcPr, ctxSlide.theme);
          if (!fill) {
            if (firstRow && ri === 0) fill = {type: 'solid', color: accent};
            else if (bandRow && (ri - (firstRow ? 1 : 0)) % 2 === 1) fill = {type: 'solid', color: tint(accent, 0.85)};
          }
          pathFor(ctx, cellRect, 'rect');
          if (applyFill(ctx, fill, cellRect)) ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
          const txBody = kid(cell, 'txBody');
          if (txBody) {
            const header = firstRow && ri === 0;
            const style = () => ({
              size: 18, bold: header, italic: false,
              color: header ? '#ffffff' : '#222222',
              bullet: '', marL: 0, indent: 0, algn: 'ctr'
            });
            drawTextBox(ctx, {localName: 'sp', txBody, children: [txBody]}, cellRect, ctxSlide, {
              style,
              anchor: (tcPr && tcPr.getAttribute('anchor')) || 'ctr',
              ins: {l: 5, r: 5, t: 3, b: 3}
            });
          }
        }
        x += cw;
      }
      y += rh;
    });
  }

  async function drawItem(ctx, item, ctxSlide, zip) {
    const el = item.el, tr = item.tr;
    const xf = xfrmOf(el) || placeholderRect(el, ctxSlide);
    if (!xf) return;
    const rect = rectOfXf(xf, tr);
    if (rect.w === 0 && rect.h === 0) return;
    if (el.localName === 'pic') { await drawPicture(ctx, el, rect, ctxSlide, zip); return; }
    if (el.localName === 'cxnSp') { drawConnector(ctx, el, xf, tr, ctxSlide); return; }
    if (el.localName === 'graphicFrame') { drawTable(ctx, el, rect, ctxSlide); return; }
    const rot = xf.rot || 0;
    if (rot) {
      ctx.save();
      const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.translate(-cx, -cy);
      drawSp(ctx, el, rect, ctxSlide);
      ctx.restore();
    } else {
      drawSp(ctx, el, rect, ctxSlide);
    }
  }

  /* ---------------- الخلفية ---------------- */
  function drawBackground(ctx, bgEl, theme, W, H) {
    if (!bgEl) return false;
    const bgPr = kid(bgEl, 'bgPr');
    if (bgPr) {
      const fill = fillOf(bgPr, theme);
      if (fill && applyFill(ctx, fill, {x: 0, y: 0, w: W, h: H})) {
        ctx.fillRect(0, 0, W, H);
        return true;
      }
      return false;
    }
    const ref = kid(bgEl, 'bgRef');
    if (ref) {
      const c = colorFrom(ref, theme);
      if (c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); return true; }
    }
    return false;
  }

  /* ---------------- رسم الشريحة كاملة ---------------- */
  async function drawSlide(ctx, zip, pres, ctxSlide, W, H) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const slideBg = kid(kid(ctxSlide.doc.documentElement, 'cSld'), 'bg');
    let painted = drawBackground(ctx, slideBg, ctxSlide.theme, W, H);
    if (!painted && ctxSlide.layout) painted = drawBackground(ctx, ctxSlide.layout.bg, ctxSlide.theme, W, H);
    if (!painted && ctxSlide.master) {
      const masterBg = kid(kid(ctxSlide.master.doc.documentElement, 'cSld'), 'bg');
      drawBackground(ctx, masterBg, ctxSlide.theme, W, H);
    }
    const tr = rootTransform();
    const own = spTreeOf(ctxSlide.doc);
    const layers = [];
    if (ctxSlide.master) layers.push(ctxSlide.master.spTree);
    if (ctxSlide.layout) layers.push(ctxSlide.layout.spTree);
    layers.push(own);
    for (const tree of layers) {
      if (!tree) continue;
      const isOwn = tree === own;
      for (const item of walkShapes(tree, tr, [])) {
        if (!isOwn && phOf(item.el)) continue;
        try {
          await drawItem(ctx, item, ctxSlide, zip);
        } catch (e) {
          console.warn('sha3rawy: عنصر ما اترسمش', item.el.localName, e && e.message);
        }
      }
    }
  }

  /* ---------------- كاتب PDF (JPEG لكل صفحة) ---------------- */
  function buildPdf(pages, pageW, pageH) {
    const W = Math.round(pageW * 100) / 100, H = Math.round(pageH * 100) / 100;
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
    const kidsRef = pages.map((_, i) => (3 + i * 3) + ' 0 R');
    openObj(1); put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    openObj(2); put('<< /Type /Pages /Kids [' + kidsRef.join(' ') + '] /Count ' + pages.length + ' >>\nendobj\n');

    pages.forEach((pg, i) => {
      const pageObj = 3 + i * 3, contentObj = pageObj + 1, imgObj = pageObj + 2;
      openObj(pageObj);
      put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + ']' +
          ' /Resources << /XObject << /Im0 ' + imgObj + ' 0 R >> /ProcSet [/PDF /ImageC] >>' +
          ' /Contents ' + contentObj + ' 0 R >>\nendobj\n');
      const stream = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q\n';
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
    const pres = await readPresentation(zip);
    const names = slideNames(zip);
    if (!names.length) throw new Error('مفيش شرائح في الملف ده');
    const W = pres.cx / EMU_PT, H = pres.cy / EMU_PT;
    const scale = RENDER_W / W;
    const canvas = document.createElement('canvas');
    canvas.width = RENDER_W;
    canvas.height = Math.max(1, Math.round(H * scale));
    const ctx = canvas.getContext('2d');
    const deck = (file.name || 'presentation').replace(/\.pptx?$/i, '');
    const pages = [];
    for (let i = 0; i < names.length; i++) {
      if (onStep) onStep(i + 1, names.length);
      const ctxSlide = await slideContext(zip, pres, names[i]);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      try {
        await drawSlide(ctx, zip, pres, ctxSlide, W, H);
      } catch (e) {
        console.error('sha3rawy: شريحة ' + (i + 1), e);
      }
      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.86));
      if (!blob) throw new Error('المتصفح مش قادر يرسم الشرائح');
      pages.push({jpeg: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height});
    }
    return {bytes: buildPdf(pages, W, H), name: deck + '.pdf', count: names.length, pages};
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

  const isDeck = f => !!f && (/\.pptx?$/i.test(f.name || '') || /presentationml|ms-powerpoint/i.test(f.type || ''));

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
        const result = await convert(file, (i, n) => box.set('برسم الشريحة ' + i + ' من ' + n + '…'));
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
        if (/\.ppt$/i.test(file.name || '')) {
          alert('ملف PowerPoint القديم ده (ppt) محتاج تحوّله لـ pptx أو PDF من PowerPoint الأول.');
        } else {
          alert('مش قادر أحوّل الملف ده لـ PDF. جرّب تحوّله من PowerPoint نفسه وبعدين ضيفه.');
        }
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
