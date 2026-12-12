/* عدّاد إطارات مخفي: اضغط مطوّل على شارة النسخة (v…) يظهر، واضغط مطوّل تاني يختفي.
   بيوري fps وأطول إطار وعدد الصفحات المرسومة والذاكرة — عشان نقدر نقرا أرقام من جهازه نفسه. */
(() => {
  const $ = id => document.getElementById(id);
  let on = false, pill = null, frames = 0, worst = 0, last = 0, t0 = 0, timer = null, suppress = false;

  const css = document.createElement('style');
  css.textContent = `#fpsPill{position:fixed;inset-inline-start:8px;bottom:116px;z-index:127;display:none;
    background:#0b1220ee;color:#9fe8ff;border-radius:10px;padding:6px 9px;
    font:700 11px/1.25 ui-monospace,SFMono-Regular,Menlo,monospace;direction:ltr;pointer-events:none;
    box-shadow:0 6px 18px #0006;white-space:nowrap}`;
  document.head.append(css);

  function ensure() {
    if (pill) return pill;
    pill = document.createElement('div');
    pill.id = 'fpsPill';
    document.body.append(pill);
    return pill;
  }
  function loop(t) {
    if (!on) return;
    if (last) { frames++; const d = t - last; if (d > worst) worst = d; }
    last = t;
    requestAnimationFrame(loop);
  }
  function paint() {
    if (!on) return;
    const p = ensure();
    let bytes = 0;
    document.querySelectorAll('canvas').forEach(c => { bytes += c.width * c.height * 4; });
    const pages = document.querySelectorAll('#continuousPages canvas').length;
    const span = performance.now() - t0;
    const fps = span > 0 ? Math.round(frames * 1000 / span) : 0;
    p.textContent = fps + 'fps  max ' + Math.round(worst) + 'ms  ' + Math.round(bytes / 1048576) + 'MB  ' + pages + 'pg';
    frames = 0; worst = 0; t0 = performance.now(); last = 0;
  }
  function toggle() {
    on = !on;
    if (on) {
      ensure().style.display = 'block';
      frames = 0; worst = 0; t0 = performance.now(); last = 0;
      requestAnimationFrame(loop);
      timer = setInterval(paint, 700);
      try { $('status').textContent = 'عدّاد الإطارات شغال'; } catch (e) {}
    } else {
      clearInterval(timer); timer = null;
      if (pill) pill.style.display = 'none';
    }
  }
  function bind() {
    const chip = $('upChip');
    if (!chip || chip.dataset.fm) return;
    chip.dataset.fm = '1';
    let press = null;
    chip.addEventListener('pointerdown', () => { press = setTimeout(() => { suppress = true; toggle(); }, 650); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => chip.addEventListener(k, () => clearTimeout(press)));
    chip.addEventListener('click', e => { if (suppress) { suppress = false; e.stopPropagation(); e.preventDefault(); } }, true);
  }
  bind();
  const iv = setInterval(() => { if ($('upChip')) { bind(); clearInterval(iv); } }, 800);
  setTimeout(() => { try { bind(); } catch (e) {} }, 2500);
})();
