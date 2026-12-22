(() => {
  'use strict';
  const root = document.documentElement;
  const themeButton = document.querySelector('[data-theme-toggle]');
  const updateThemeLabel = () => themeButton?.setAttribute('aria-label', `Switch to ${root.classList.contains('dark') ? 'light' : 'dark'} mode`);
  updateThemeLabel();
  themeButton?.addEventListener('click', () => {
    root.classList.toggle('dark');
    try { localStorage.setItem('namahnest-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (e) {}
    updateThemeLabel();
  });
  const menuButton = document.getElementById('menu-toggle');
  const menu = document.getElementById('mobile-menu');
  const closeMenu = () => { if (!menu) return; menu.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Open navigation'); };
  menuButton?.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    menuButton.setAttribute('aria-expanded', String(!menu.hidden));
    menuButton.setAttribute('aria-label', menu.hidden ? 'Open navigation' : 'Close navigation');
  });
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { closeMenu(); menuButton.focus(); } });
  const filters = [...document.querySelectorAll('[data-filter]')];
  const filterPlans = category => {
    if (!filters.some(button => button.dataset.filter === category)) category = 'all';
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    let count = 0;
    document.querySelectorAll('[data-plan-category]').forEach(card => {
      card.hidden = category !== 'all' && card.dataset.planCategory !== category;
      if (!card.hidden) count++;
    });
    const status = document.querySelector('[data-filter-status]');
    if (status) status.textContent = `${count} ${count === 1 ? 'plan' : 'plans'} shown`;
  };
  filters.forEach(button => button.addEventListener('click', () => {
    filterPlans(button.dataset.filter);
    const url = new URL(location.href);
    if (button.dataset.filter === 'all') url.searchParams.delete('category'); else url.searchParams.set('category', button.dataset.filter);
    history.replaceState(null, '', url);
  }));
  if (filters.length) filterPlans(new URLSearchParams(location.search).get('category') || 'all');
  document.getElementById('docs-search')?.addEventListener('input', e => {
    const query = e.target.value.trim().toLowerCase();
    let count = 0;
    document.querySelectorAll('[data-doc-card]').forEach(card => {
      card.hidden = !card.dataset.docSearch.includes(query);
      if (!card.hidden) count++;
    });
    document.getElementById('docs-search-status').textContent = `${count} ${count === 1 ? 'guide' : 'guides'} found`;
    document.getElementById('docs-no-results').hidden = count !== 0;
  });
  document.querySelectorAll('[data-gallery]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-gallery]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
    document.querySelectorAll('[data-gallery-panel]').forEach(panel => panel.hidden = panel.dataset.galleryPanel !== button.dataset.gallery);
  }));
  const toolPanel = document.querySelector('[data-tool-id][data-tool-daily-limit]');
  if (toolPanel) {
    const toolId = toolPanel.dataset.toolId;
    const dailyLimit = Number(toolPanel.dataset.toolDailyLimit) || 20;
    const usageMessage = toolPanel.querySelector('[data-tool-usage]');
    const japanese = location.pathname.startsWith('/jp/');
    const today = () => {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };
    const storageKey = `namahnest-tool-usage:${toolId}`;
    const readUses = () => {
      try {
        const record = JSON.parse(localStorage.getItem(storageKey) || 'null');
        return record?.date === today() && Number.isInteger(record.uses) ? Math.max(0, record.uses) : 0;
      } catch { return 0; }
    };
    const updateUsage = () => {
      const uses = readUses();
      const left = Math.max(0, dailyLimit - uses);
      usageMessage.textContent = japanese
        ? `このツールは1日${dailyLimit}回まで無料で利用できます。残り${left}回です。利用回数はこのブラウザーに保存され、毎日リセットされます。`
        : `Free daily limit: ${dailyLimit} uses. ${left} ${left === 1 ? 'use' : 'uses'} remaining. Usage is stored in this browser and resets daily.`;
      const blocked = left === 0;
      toolPanel.querySelectorAll('[data-action], #tool-file').forEach(control => { control.disabled = blocked; });
      if (blocked) usageMessage.textContent += japanese ? ' 本日の利用上限に達しました。' : ' You have reached today’s limit.';
      return !blocked;
    };
    const recordUse = () => {
      try {
        const record = JSON.parse(localStorage.getItem(storageKey) || 'null');
        const uses = record?.date === today() && Number.isInteger(record.uses) ? record.uses : 0;
        localStorage.setItem(storageKey, JSON.stringify({ date: today(), uses: Math.min(dailyLimit, uses + 1) }));
      } catch { /* Storage may be disabled; the tool remains available. */ }
      updateUsage();
    };
    updateUsage();
    document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
      if (!updateUsage()) button.disabled = true;
    }, { capture: true }));
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', async () => {
    const action = button.dataset.action;
    const status = document.querySelector('[data-tool-status]');
    const text = document.getElementById('tool-text');
    const fileInput = document.getElementById('tool-file');
    const download = (blob, name) => { const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); };
    if (toolPanel && !updateUsage()) return;
    try {
      if (action === 'percentage' || action === 'bmi') {
        const inputA = document.getElementById('calc-a'), inputB = document.getElementById('calc-b');
        if (!inputA.value.trim() || !inputB.value.trim()) throw new Error('Enter numbers in both fields.');
        const a = Number(inputA.value), b = Number(inputB.value);
        if (action === 'bmi' && (!(a > 0) || !(b > 0))) throw new Error('Enter positive numbers in both fields.');
        if (action === 'percentage' && (!Number.isFinite(a) || !Number.isFinite(b))) throw new Error('Enter numbers in both fields.');
        status.textContent = action === 'percentage' ? `${a}% of ${b} is ${Number((a * b / 100).toFixed(4))}.` : `Your BMI is ${(a / ((b / 100) ** 2)).toFixed(1)}.`;
      } else if (action === 'json-format' || action === 'json-minify') {
        const value = JSON.parse(text.value);
        text.value = JSON.stringify(value, null, action === 'json-format' ? 2 : 0);
        status.textContent = location.pathname.startsWith('/jp/') ? 'JSON の形式は正しいです。' : 'Valid JSON.';
      } else if (action === 'encode' || action === 'decode') {
        const value = action === 'encode' ? encodeURIComponent(text.value) : decodeURIComponent(text.value);
        text.value = value;
        status.textContent = location.pathname.startsWith('/jp/') ? '変換結果をテキスト欄に表示しました。' : 'Done. The result is in the text box.';
      } else if (action === 'print-pdf') {
        if (!text.value.trim()) throw new Error('Enter some text first.');
        const popup = window.open('', '_blank');
        if (!popup) throw new Error('Allow pop-ups to open the print dialog.');
        popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Document</title><style>body{font:16px/1.6 system-ui;max-width:760px;margin:48px auto;white-space:pre-wrap}@media print{body{margin:0}}</style></head><body></body></html>`);
        popup.document.title = document.getElementById('tool-title')?.value.trim() || 'My document';
        popup.document.body.textContent = text.value; popup.document.close(); popup.focus(); popup.print();
      } else if (action === 'resize' || action === 'convert') {
        const file = fileInput.files[0]; if (!file) throw new Error('Choose an image first.');
        const image = await createImageBitmap(file);
        const width = action === 'resize' ? Math.round(Number(document.getElementById('tool-width').value)) : image.width;
        if (!(width > 0) || width > 12000) throw new Error('Enter a width between 1 and 12,000 pixels.');
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = Math.max(1, Math.round(image.height * width / image.width));
        const mime = document.getElementById('tool-format').value;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Your browser could not create the converted image.');
        if (mime === 'image/jpeg') { context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); }
        context.drawImage(image, 0, 0, canvas.width, canvas.height); image.close?.();
        const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.92));
        if (!blob) throw new Error('This image could not be converted to that format.');
        if (blob.type && blob.type !== mime) throw new Error('This browser does not support the selected output format.');
        download(blob, `${file.name.replace(/\.[^.]+$/, '')}.${mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1]}`);
        status.textContent = `Done. Downloaded ${canvas.width} Ã— ${canvas.height} image.`;
      }
      if (toolPanel) recordUse();
    } catch (error) { if (status) status.textContent = error instanceof SyntaxError ? 'That JSON is not valid. Check the syntax and try again.' : error.message || 'Could not complete this action.'; }
  }));
  document.getElementById('tool-file')?.addEventListener('change', async event => {
    if (event.target.accept.includes('application/pdf')) {
      const file = event.target.files[0], status = document.querySelector('[data-tool-status]'); if (!file) return;
      if (toolPanel && !updateUsage()) return;
      try { const bytes = new Uint8Array(await file.arrayBuffer()); const raw = new TextDecoder('latin1').decode(bytes); const count = [...raw.matchAll(/\/Type\s*\/Page\b/g)].length; status.textContent = count ? `Estimated page count: ${count}. PDF file size: ${(file.size / 1024).toFixed(1)} KB.` : `Could not detect page objects in this PDF (${(file.size / 1024).toFixed(1)} KB). It may use compressed or unusual structure.`; }
      catch { status.textContent = 'Could not read this PDF. Try another file.'; return; }
      if (toolPanel) recordUse();
    }
  });
  }
  const form = document.getElementById('contact-form');
  if (form) {
    const params = new URLSearchParams(location.search);
    const interest = document.getElementById('interest');
    if ([...interest.options].some(option => option.value === params.get('plan'))) interest.value = params.get('plan');
    if (form.hasAttribute('data-web3forms')) {
      let submitting = false;
      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (submitting || !form.reportValidity() || document.getElementById('website').value || form.elements.namedItem('botcheck').checked) return;
        const status = document.getElementById('contact-status');
        const button = form.querySelector('button[type="submit"]');
        const originalLabel = button.innerHTML;
        const data = Object.fromEntries(new FormData(form));
        delete data.website;
        delete data.redirect;
        data.subject = `NamahNest enquiry: ${data.interest}`;
        submitting = true;
        button.disabled = true;
        button.textContent = 'Sendingâ€¦';
        form.setAttribute('aria-busy', 'true');
        status.textContent = 'Sending your messageâ€¦';
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        try {
          const response = await fetch(form.action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(data),
            signal: controller.signal
          });
          const result = await response.json();
          if (!response.ok || result.success !== true) throw new Error('Submission failed');
          form.reset();
          status.textContent = "Thanks! Your message has been sent. We'll get back to you by email.";
        } catch (error) {
          status.textContent = error.name === 'AbortError'
            ? 'The request timed out, so we could not confirm delivery. Your details are still here. Please try again later or use the email link.'
            : 'We could not confirm that your message was sent. Your details are still here. Please try again or use the email link.';
        } finally {
          clearTimeout(timeout);
          submitting = false;
          button.disabled = false;
          button.innerHTML = originalLabel;
          form.removeAttribute('aria-busy');
        }
      });
    }
    if (!form.hasAttribute('action')) form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity() || document.getElementById('website').value) return;
      const data = new FormData(form);
      const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nCompany: ${data.get('company')}\nInterest: ${data.get('interest')}\n\n${data.get('message')}`;
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(`NamahNest enquiry: ${data.get('interest')}`)}&body=${encodeURIComponent(body)}`;
      document.getElementById('contact-status').textContent = 'Your email draft is ready. Send it from your email app to complete your enquiry.';
    });
  }
  document.querySelector('[data-newsletter]')?.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('newsletter-email').value;
    const contactEmail = document.getElementById('contact-form')?.dataset.email || document.documentElement.dataset.contactEmail;
    if (!contactEmail) return;
    location.href = `mailto:${contactEmail}?subject=Newsletter%20signup&body=${encodeURIComponent(`Please send occasional NamahNest updates to ${email}.`)}`;
    document.querySelector('[data-newsletter-status]').textContent = 'Send the signup request from your email app to subscribe.';
  });
})();

