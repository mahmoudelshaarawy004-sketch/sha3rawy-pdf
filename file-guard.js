(() => {
  /* شكل حديث: ملف ستايل منفصل، بيتحمّل قبل أي حاجة تانية */
  if (!document.querySelector('link[data-theme]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = './theme.css';
    link.dataset.theme = '1';
    (document.head || document.documentElement).append(link);
  }
  /* قاعدة البيانات: لازم تتفتح من هنا قبل أي موديول، ولو لقيناها اتولدت فاضية (من غير
     مخزن pdf) بنعيد بناءها — من غير كده كل إضافة محاضرة بتفشل للأبد على الجهاز ده. */
  (() => {
    const NAME = 'studypdf';
    const open = () => new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open(NAME, 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = () => { try { r.result.createObjectStore('pdf', { keyPath: 'id' }); } catch (e) {} };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => {};
    });
    (async () => {
      try {
        let db = await open();
        if (db.objectStoreNames.contains('pdf')) { db.close(); return; }
        db.close();
        await new Promise(res => {
          const d = indexedDB.deleteDatabase(NAME);
          d.onsuccess = res; d.onerror = res; d.onblocked = res;
        });
        db = await open();
        const fixed = db.objectStoreNames.contains('pdf');
        db.close();
        /* القاعدة القديمة كانت مفتوحة في مكان تاني — نعيد التحميل مرة واحدة بس */
        if (fixed && !sessionStorage.getItem('dbfix-reloaded')) {
          sessionStorage.setItem('dbfix-reloaded', '1');
          location.reload();
        }
      } catch (e) {}
    })();
  })();

  const unsupported = 'الصيغة دي مش مدعومة هنا. افتح PDF أو ملف PowerPoint (pptx) بس.';

  const isPdf = f => /\.pdf$/i.test(f.name || '') || f.type === 'application/pdf';
  const isDeck = f => /\.pptx$/i.test(f.name || '') || /presentationml|ms-powerpoint/i.test(f.type || '');

  /* PDF و PowerPoint الاتنين مدعومين دلوقتي؛ أي صيغة تانية بتتوقف برسالة واضحة */
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input || input.id !== 'file') return;
    const file = input.files && input.files[0];
    if (!file) return;
    if (isPdf(file) || isDeck(file)) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    alert(unsupported);
    input.value = '';
  }, true);

  const has = src => !!document.querySelector('script[src$="' + src + '"]');
  const load = src => new Promise(res => {
    if (has(src)) return res(true);
    const el = document.createElement('script');
    el.src = './' + src;
    el.onload = () => res(true);
    el.onerror = () => res(false);
    document.body.append(el);
  });

  /* ملفات صغيرة منفصلة عشان التطبيق يفضل خفيف: الترجمة، المحوّل، وعارض الشرائح */
  load('translate-fix.js')
    .then(() => load('pptx-to-pdf.js'))
    .then(() => load('pptx-slides.js'))
    .then(() => load('annotations.js'))
    .then(() => load('read-aloud.js'))
    .then(() => load('page-organise.js'))
    .then(() => load('sign.js'))
    .then(() => load('ui.js'))
    .then(() => load('photo-to-pdf.js'))
    .then(() => load('library-search.js'))
    .then(() => load('marks-list.js'))
    .then(() => load('page-image.js'))
    .then(() => load('find-all.js'))
    .then(() => load('review-plus.js'))
    .then(() => load('terms-edit.js'))
    .then(() => load('library-marked.js'))
    .then(() => load('badge-jump.js'))
    .then(() => load('mark-jump.js'))
    .then(() => load('library-when.js'))
    .then(() => load('install-app.js'))
    .then(() => load('page-edit.js'))
    .then(() => load('select-translate.js'))
    .then(() => load('selection-bar.js'))
    .then(() => load('page-scrubber.js'))
    .then(() => load('ink-plus.js'))
    .then(() => load('update-prompt.js'))
    .then(() => load('continue-reading.js'))
    .then(() => load('folders.js'))
    .then(() => load('compress.js'))
    .then(() => load('ocr.js'))
    .then(() => load('page-end-fix.js'))
    .then(() => load('text-sheet.js'))
    .then(() => load('thumbs.js'))
    .then(() => load('tool-chip.js'))
    .then(() => load('frame-meter.js'))
    .then(() => load('confirm-sheet.js'))
    .then(() => load('open-with.js'))
    .then(() => load('resume-offset.js'))
    .then(() => load('pagejump-retry.js'))
    .then(() => load('word-pick.js'))
    .then(() => load('ai-chat.js'));
})();
