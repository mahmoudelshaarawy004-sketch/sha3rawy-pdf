(() => {
  const pdfMessage = 'الملف ده مش PDF ومش هيفتح هنا. حوّله PDF الأول وبعدين ضيفه.';
  const extraMessage = 'الصيغة دي مش مدعومة هنا. حوّل الملف لـ PDF الأول، وبعدها ضيفه من زرار ＋ PDF.';
  const pptxNote = 'دي معاينة نصية بس؛ تنسيق الشرائح والصور ممكن يختلفوا عن PowerPoint الأصلي.';

  document.addEventListener('change', event => {
    const input = event.target;
    if (!input || input.id !== 'file') return;
    const file = input.files && input.files[0];
    if (!file) return;
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') return;
    event.stopImmediatePropagation();
    event.preventDefault();
    alert(pdfMessage);
    input.value = '';
  }, true);

  const updateExtraPreview = () => {
    const panel = document.getElementById('multiPanel');
    const title = document.getElementById('multiTitle');
    const content = document.getElementById('multiContent');
    if (!panel || panel.hidden || !title || !content) return;
    const filename = title.textContent.trim();
    if (/\.pptx$/i.test(filename) && content.querySelector('article') && !content.querySelector('[data-file-guard-pptx]')) {
      const note = document.createElement('p');
      note.dataset.fileGuardPptx = '1';
      note.textContent = pptxNote;
      content.prepend(note);
    }
    for (const node of content.querySelectorAll('p')) {
      if (node.textContent.trim().startsWith('تم حفظ الملف. المعاينة لهذه الصيغة غير مدعومة')) {
        node.textContent = extraMessage;
      }
    }
  };

  new MutationObserver(updateExtraPreview).observe(document.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden']});
  updateExtraPreview();

  /* تحميل محوّل PowerPoint إلى PDF (ملف منفصل عشان يفضل صغير وآمن للتعديل) */
  if (!document.querySelector('script[src$="pptx-to-pdf.js"]')) {
    const loader = document.createElement('script');
    loader.src = './pptx-to-pdf.js';
    document.body.append(loader);
  }

  /* تحميل الترجمة (ملف منفصل عشان يفضل صغير وآمن للتعديل) */
  if (!document.querySelector('script[src$="translate-fix.js"]')) {
    const translator = document.createElement('script');
    translator.src = './translate-fix.js';
    document.body.append(translator);
  }
})();
