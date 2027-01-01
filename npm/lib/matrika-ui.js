/* MatrikaOS preview — desktop, window manager and apps. Needs window.MatrikaCore. */
(function () {
  'use strict';
  const C = window.MatrikaCore;
  const D = JSON.parse(document.getElementById('data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const bn = C.toBn;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const nib = (v, n) => Array.from({ length: n }, (_, i) => C.NIBBLES[(v >> (4 * (n - 1 - i))) & 15]).join('');
  const bits = (v, n) => bn(v.toString(2).padStart(n, '0'));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('matrika.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('matrika.' + k, JSON.stringify(v)); } catch { /* private mode: no saving */ } },
  };

  /* ------------------------------------------------------------ icons */
  const I = {
    editor: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    term: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5"/>',
    files: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',
    mem: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    ref: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6M9 11h4"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    step: '<path d="M6 5v14l9-7zM17 5v14" />',
    end: '<path d="M5 5v14l7-7zM12 5v14l7-7z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/>',
    min: '<path d="M6 12h12"/>', max: '<rect x="5.5" y="5.5" width="13" height="13" rx="2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', open: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H10l2 2h5.5A2.5 2.5 0 0 1 20 9.5V10M4 7.5v9A2.5 2.5 0 0 0 6.5 19h11l3-8H7z"/>',
    save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>', kb: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/>',
  };
  const svg = (name, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${I[name]}</svg>`;
  const LOGO = $('#logo-src').innerHTML;

  /* ------------------------------------------------------------ files */
  const examples = D.files.filter((f) => f.example);
  const saved = store.get('files', {});
  const files = new Map();
  D.files.forEach((f) => files.set(f.name, { name: f.name, content: f.content, example: !!f.example, original: f.content }));
  Object.keys(saved).forEach((name) => {
    if (D.program && name === D.program.name) return; // a fresh run from the CLI wins over a stored copy
    const f = files.get(name);
    if (f) f.content = saved[name]; else files.set(name, { name, content: saved[name], example: false, original: null });
  });
  let current = D.program ? D.program.name : (store.get('current', null) || (examples[0] && examples[0].name));
  if (!files.has(current)) current = files.keys().next().value;
  function persist() {
    const out = {};
    files.forEach((f) => { if (!f.example || f.content !== f.original) out[f.name] = f.content; });
    store.set('files', out);
    store.set('current', current);
  }

  /* ------------------------------------------------------------ window manager */
  const desktop = $('#desktop');
  const dock = $('#dock');
  const apps = {};
  let z = 10;
  let active = null;

  function defineApp(id, def) {
    apps[id] = def;
    const b = h(`<button type="button" data-app="${id}" title="${esc(def.title)}"><span class="tile">${svg(def.icon)}</span><span class="tip">${esc(def.short || def.title)}</span></button>`);
    b.addEventListener('click', () => toggle(id));
    if (def.dockSep) dock.append(h('<span class="sep"></span>'));
    dock.append(b);
    const l = h(`<button type="button"><span class="tile">${svg(def.icon)}</span><span><b>${esc(def.title)}</b><small>${esc(def.hint)}</small></span></button>`);
    l.addEventListener('click', () => { closeLauncher(); open(id); });
    $('#launcher-apps').append(l);
  }

  function build(id) {
    const def = apps[id];
    const w = h(`<section class="win" id="win-${id}" role="dialog" aria-label="${esc(def.title)}" hidden>
      <div class="bar"><span class="tile">${svg(def.icon)}</span><span class="title">${esc(def.title)}</span>
        <div class="ctl"><button type="button" class="min" aria-label="ছোট করুন">${svg('min')}</button><button type="button" class="mx" aria-label="বড় করুন">${svg('max')}</button><button type="button" class="close" aria-label="বন্ধ করুন">${svg('close')}</button></div></div>
      <div class="content"></div><div class="grip" aria-hidden="true"></div></section>`);
    desktop.append(w);
    def.win = w;
    def.mount($('.content', w), w);
    w.addEventListener('pointerdown', () => focus(id), true);
    $('.close', w).addEventListener('click', () => close(id));
    $('.min', w).addEventListener('click', () => minimize(id));
    $('.mx', w).addEventListener('click', () => w.classList.toggle('max'));
    const bar = $('.bar', w);
    bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) w.classList.toggle('max'); });
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || innerWidth <= 760 || w.classList.contains('max')) return;
      const dx = e.clientX - w.offsetLeft; const dy = e.clientY - w.offsetTop;
      bar.setPointerCapture(e.pointerId);
      const move = (ev) => {
        w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, ev.clientX - dx)) + 'px';
        w.style.top = Math.min(innerHeight - 180, Math.max(0, ev.clientY - dy)) + 'px';
      };
      const up = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); w.dataset.placed = 'user'; saveLayout(); };
      bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up);
    });
    const grip = $('.grip', w);
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const sx = e.clientX; const sy = e.clientY; const sw = w.offsetWidth; const sh = w.offsetHeight;
      grip.setPointerCapture(e.pointerId);
      const move = (ev) => { w.style.width = Math.max(280, sw + ev.clientX - sx) + 'px'; w.style.height = Math.max(160, sh + ev.clientY - sy) + 'px'; if (def.onResize) def.onResize(); };
      const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); w.dataset.placed = 'user'; saveLayout(); };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up);
    });
    return w;
  }

  function layout(id) {
    // Until the tab has a real size, lay out for a typical laptop screen.
    const [vw, vh] = sized() ? viewport() : [1280, 800]; const W = vw; const H = vh - 32 - 48; const g = 14; const top = g;
    const left = Math.max(g, Math.round((W - Math.min(W - 2 * g, 1500)) / 2));
    const span = Math.min(W - 2 * g, 1500);
    const colA = Math.round(span * 0.54); const colB = span - colA - g;
    const editorH = Math.round(H * 0.62);
    const rects = {
      editor: [left, top, colA, editorH],
      term: [left, top + editorH + g, colA, H - editorH - g * 2],
      cpu: [left + colA + g, top, colB, Math.min(H - g, 620)],
      mem: [left + colA + g + 24, top + 80, Math.max(360, colB - 24), Math.min(420, H - 100)],
      files: [left + 40, top + 40, 380, Math.min(520, H - 60)],
      ref: [left + Math.round(span * 0.18), top + 30, Math.min(760, span - 40), Math.min(640, H - 40)],
      about: [W / 2 - 260, top + 40, 520, Math.min(600, H - 60)],
    };
    return rects[id] || [left + 60, top + 60, 520, 420];
  }
  // A tab opened in the background can report a 0×0 window for a moment.
  // Lay windows out only once the size is real, and again when it changes.
  function viewport() {
    const d = document.documentElement;
    return [Math.max(innerWidth, d.clientWidth || 0), Math.max(innerHeight, d.clientHeight || 0)];
  }
  function sized() { const [w, h] = viewport(); return w >= 320 && h >= 320; }
  function place(id) {
    const w = apps[id].win; if (!w) return;
    const saved = savedLayout[id];
    const [vw, vh] = viewport();
    const ok = saved && saved[2] >= 320 && saved[3] >= 200 && saved[0] + 80 <= vw && saved[1] < vh - 100 && saved[0] + saved[2] > 80;
    const rc = ok ? saved : layout(id);
    w.dataset.placed = ok ? 'user' : 'auto';
    Object.assign(w.style, { left: rc[0] + 'px', top: rc[1] + 'px', width: (sized() ? Math.min(rc[2], vw - 16) : rc[2]) + 'px', height: rc[3] + 'px' });
  }
  function saveLayout() {
    const out = {};
    Object.keys(apps).forEach((id) => { const w = apps[id].win; if (w) out[id] = [w.offsetLeft, w.offsetTop, w.offsetWidth, w.offsetHeight]; });
    store.set('layout', out);
  }
  const savedLayout = store.get('layout', {});

  function open(id, opts = {}) {
    const def = apps[id];
    const w = def.win || build(id);
    if (w.hidden) {
      place(id);
      w.hidden = false;
      if (!opts.quiet) { w.classList.add('opening'); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.remove('opening'))); }
      if (def.onOpen) def.onOpen();
    }
    focus(id);
    syncDock();
    return w;
  }
  function close(id) { const w = apps[id].win; if (!w) return; w.hidden = true; if (apps[id].onClose) apps[id].onClose(); if (active === id) { active = null; focusTop(); } syncDock(); }
  function minimize(id) { close(id); }
  function toggle(id) { const w = apps[id].win; if (w && !w.hidden && active === id) minimize(id); else open(id); }
  function focus(id) {
    active = id;
    Object.keys(apps).forEach((k) => { const w = apps[k].win; if (w) w.classList.toggle('active', k === id); });
    apps[id].win.style.zIndex = ++z;
    $('#appname').textContent = apps[id].title;
    syncDock();
  }
  function focusTop() {
    let best = null; let bz = -1;
    Object.keys(apps).forEach((k) => { const w = apps[k].win; if (w && !w.hidden && +w.style.zIndex > bz) { bz = +w.style.zIndex; best = k; } });
    if (best) focus(best); else $('#appname').textContent = 'ডেস্কটপ';
  }
  function syncDock() {
    $$('#dock button[data-app]').forEach((b) => { const w = apps[b.dataset.app].win; b.classList.toggle('running', !!w && !w.hidden); b.classList.toggle('front', !!w && !w.hidden && active === b.dataset.app); });
  }

  /* ------------------------------------------------------------ toasts */
  function toast(text, kind = '') {
    const t = h(`<div class="toast ${kind}" role="status">${esc(text)}</div>`);
    $('#toasts').append(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, 3200);
  }

  /* ------------------------------------------------------------ run state */
  let machine = null;
  let program = null; // { name, source, asm, lineOf: [] }
  let timer = null;
  let speedIdx = store.get('speed', 2);
  const SPEEDS = [1000, 500, 220, 70, 8];
  const listeners = new Set();
  const emit = (ev) => listeners.forEach((fn) => fn(ev));

  function load(name, source) {
    stop();
    const asm = C.assemble(source);
    program = { name, source, asm, lineOf: asm.listing.map((x) => x.line) };
    if (!asm.bytes.length) { machine = null; emit({ type: 'load' }); return false; }
    machine = C.createMachine(asm.bytes);
    emit({ type: 'load' });
    return true;
  }
  function stepOnce() {
    if (!machine || machine.halted) return;
    const s = machine.step();
    emit({ type: 'step', s });
    if (machine.halted) { stop(); emit({ type: 'halt' }); }
  }
  function play() {
    if (!machine) return;
    if (machine.halted) restart();
    if (timer) return;
    const tick = () => {
      stepOnce();
      if (machine && !machine.halted) timer = setTimeout(tick, SPEEDS[speedIdx]); else timer = null;
      emit({ type: 'state' });
    };
    timer = setTimeout(tick, 0);
    emit({ type: 'state' });
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; emit({ type: 'state' }); } }
  function restart() { stop(); if (machine) { machine.reset(); emit({ type: 'load' }); } }
  function toEnd() {
    if (!machine) return;
    stop();
    while (!machine.halted) { const s = machine.step(); if (s && s.printed) emit({ type: 'print', s }); }
    emit({ type: 'step', s: null, quiet: true });
    emit({ type: 'halt' });
  }
  /** Assemble the file and start it. mode: 'play' | 'step' | 'end' */
  function runFile(name, mode = 'play') {
    const f = files.get(name);
    if (!f) return false;
    const ok = load(name, f.content);
    const a = program.asm;
    emit({ type: 'assembled', asm: a, name });
    if (!ok) {
      // Boyon refused the program: say why, instead of "no instructions"
      const first = a.messages.find((m) => m.startsWith('ত্রুটি:'));
      if (a.errors && first) toast(`প্রোগ্রামটি চালানো যায়নি। ${first.replace(/^ত্রুটি: /, '')}`, 'err');
      else toast('কোনো নির্দেশ পাওয়া যায়নি। আগে প্রোগ্রাম লিখুন।', 'err');
      open('editor');
      return false;
    }
    open('cpu', { quiet: true }); open('term', { quiet: true });
    if (apps.editor.win && !apps.editor.win.hidden) focus('editor');
    if (mode === 'play') play(); else if (mode === 'end') toEnd();
    return true;
  }
  const isPlaying = () => !!timer;

  /* ------------------------------------------------------------ app: editor */
  defineApp('editor', {
    title: 'সম্পাদক', icon: 'editor', hint: 'বাংলা অ্যাসেম্বলি লিখুন ও চালান',
    mount(root) {
      root.innerHTML = `<div class="toolbar">
          <select class="btn" aria-label="ফাইল" data-pick></select>
          <button class="btn ghost" type="button" data-new title="নতুন ফাইল">${svg('plus')}নতুন</button>
          <button class="btn ghost" type="button" data-open title="কম্পিউটার থেকে খুলুন">${svg('open')}খুলুন</button>
          <button class="btn ghost" type="button" data-save title="ডাউনলোড (Ctrl+S)">${svg('save')}সংরক্ষণ</button>
          <span class="grow"></span>
          <button class="btn ghost" type="button" data-kb aria-pressed="false" title="বাংলা কি">${svg('kb')}কি</button>
          <button class="btn" type="button" data-step title="প্রথম নির্দেশে থামুন">${svg('step')}ধাপে ধাপে</button>
          <button class="btn primary" type="button" data-run title="চালান (Ctrl+Enter)">${svg('play')}চালান</button>
          <input type="file" accept=".বয়ন,.txt,text/plain" hidden data-file>
        </div>
        <div class="editor"><div class="gutter" aria-hidden="true"></div>
          <div class="code-wrap"><div class="hl"></div><textarea spellcheck="false" autocapitalize="off" autocomplete="off" lang="bn" aria-label="বাংলা অ্যাসেম্বলি"></textarea></div></div>
        <div class="keys" hidden></div>
        <div class="ebar" data-ebar hidden></div>
        <div class="statusbar"><span class="msg" aria-live="polite"></span><span data-pos></span><span data-count></span></div>`;
      const ta = $('textarea', root); const gutter = $('.gutter', root); const hl = $('.hl', root);
      const pick = $('[data-pick]', root); const msg = $('.msg', root); const keys = $('.keys', root);
      let marks = new Map(); let execLine = 0;
      const lh = () => parseFloat(getComputedStyle(ta).lineHeight) || 26;

      function fillPick() {
        pick.innerHTML = '';
        const mk = (label, list) => { if (!list.length) return; const g = document.createElement('optgroup'); g.label = label; list.forEach((f) => { const o = document.createElement('option'); o.value = f.name; o.textContent = f.name; g.append(o); }); pick.append(g); };
        const all = Array.from(files.values());
        mk('আমার ফাইল', all.filter((f) => !f.example));
        mk('উদাহরণ', all.filter((f) => f.example));
        pick.value = current;
      }
      function gutterDraw() {
        const n = ta.value.split('\n').length;
        let html = '';
        for (let i = 1; i <= n; i++) {
          const m = marks.get(i);
          html += `<div class="${m ? m : ''}${i === execLine ? ' exec' : ''}">${bn(i)}</div>`;
        }
        gutter.innerHTML = html;
        gutter.scrollTop = ta.scrollTop;
      }
      function hlDraw() {
        if (!execLine) { hl.style.display = 'none'; return; }
        hl.style.display = 'block';
        hl.style.top = (10 + (execLine - 1) * lh() - ta.scrollTop) + 'px';
      }
      function lint() {
        const a = C.assemble(ta.value);
        marks = new Map();
        a.messages.forEach((m) => { const x = m.match(/লাইন ([০-৯]+)/); if (x) marks.set(Number(x[1].replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))), 'err'); });
        a.warnings.forEach((w) => marks.set(w.line, marks.get(w.line) || 'warn'));
        $('[data-count]', root).textContent = `${bn(a.words.length)}টি নির্দেশ`;
        const first = a.messages[0] || (a.warnings[0] && a.warnings[0].text);
        msg.className = 'msg' + (a.messages.length ? ' err' : a.warnings.length ? ' warn' : '');
        msg.textContent = first || (a.words.length ? 'প্রস্তুত' : 'লিখতে শুরু করুন');
        gutterDraw();
      }
      function pos() {
        const before = ta.value.slice(0, ta.selectionStart).split('\n');
        $('[data-pos]', root).textContent = `লাইন ${bn(before.length)}, কলাম ${bn(before[before.length - 1].length + 1)}`;
      }
      function show(name) {
        current = name; const f = files.get(name);
        ta.value = f ? f.content : '';
        execLine = 0; fillPick(); lint(); pos(); hlDraw(); persist();
        apps.editor.win && ($('.title', apps.editor.win).textContent = `সম্পাদক — ${name}`);
        emit({ type: 'file' });
      }
      apps.editor.show = show;
      apps.editor.setExec = (line) => {
        execLine = line || 0; gutterDraw(); hlDraw();
        if (execLine) { const y = (execLine - 1) * lh(); if (y < ta.scrollTop || y > ta.scrollTop + ta.clientHeight - 2 * lh()) ta.scrollTop = y - ta.clientHeight / 3; }
      };
      apps.editor.insert = (text) => {
        const s = ta.selectionStart; const e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
        ta.selectionStart = ta.selectionEnd = s + text.length; ta.focus(); ta.dispatchEvent(new Event('input'));
      };

      let lintTimer;
      ta.addEventListener('input', () => {
        const eb = $('[data-ebar]', root); if (eb && !eb.hidden) eb.classList.add('stale');
        const f = files.get(current); if (f) f.content = ta.value; persist();
        execLine = 0; hlDraw();
        clearTimeout(lintTimer); lintTimer = setTimeout(lint, 120); gutterDraw();
      });
      ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; hlDraw(); });
      ['click', 'keyup', 'select'].forEach((ev) => ta.addEventListener(ev, pos));
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') { e.preventDefault(); apps.editor.insert('  '); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runFile(current, 'play'); }
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); download(); }
      });
      pick.addEventListener('change', () => show(pick.value));
      $('[data-run]', root).addEventListener('click', () => runFile(current, 'play'));
      $('[data-step]', root).addEventListener('click', () => { if (runFile(current, 'step')) focus('cpu'); });
      $('[data-new]', root).addEventListener('click', newFile);
      $('[data-save]', root).addEventListener('click', download);
      const fileIn = $('[data-file]', root);
      $('[data-open]', root).addEventListener('click', () => fileIn.click());
      fileIn.addEventListener('change', async () => {
        const f = fileIn.files[0]; if (!f) return;
        const buf = new Uint8Array(await f.arrayBuffer());
        const text = buf[0] === 0xff && buf[1] === 0xfe ? new TextDecoder('utf-16le').decode(buf.subarray(2)) : new TextDecoder().decode(buf);
        const name = uniqueName(f.name.normalize('NFC'));
        files.set(name, { name, content: text.replace(/^\uFEFF/, ''), example: false, original: null });
        show(name); toast(`${name} খোলা হয়েছে`); fileIn.value = '';
      });
      // Bengali key palette
      const ops = Object.keys(C.OPCODES).map((k) => k.normalize('NFC'));
      keys.innerHTML = ops.map((o) => `<button type="button" class="k-op" data-ins="${esc(o)} ">${esc(o)}</button>`).join('') +
        ['সাময়িক-', '০ষ', '০ব', ',', ':', '-- '].map((k) => `<button type="button" data-ins="${esc(k)}">${esc(k.trim() || k)}</button>`).join('') +
        '০১২৩৪৫৬৭৮৯'.split('').map((d) => `<button type="button" data-ins="${d}">${d}</button>`).join('');
      keys.addEventListener('click', (e) => { const b = e.target.closest('[data-ins]'); if (b) apps.editor.insert(b.dataset.ins); });
      const kb = $('[data-kb]', root);
      kb.addEventListener('click', () => { keys.hidden = !keys.hidden; kb.setAttribute('aria-pressed', String(!keys.hidden)); store.set('keys', !keys.hidden); });
      if (store.get('keys', false)) { keys.hidden = false; kb.setAttribute('aria-pressed', 'true'); }
      show(current);
      apps.editor.lint = lint;
    },
    onResize() { apps.editor.setExec && apps.editor.setExec(0); },
  });

  function uniqueName(name) {
    if (!/\.বয়ন$/.test(name)) name = name.replace(/\.[^.]*$/, '') + '.বয়ন';
    if (!files.has(name)) return name;
    const base = name.replace(/\.বয়ন$/, ''); let i = 2;
    while (files.has(`${base} (${bn(i)}).বয়ন`)) i++;
    return `${base} (${bn(i)}).বয়ন`;
  }
  function newFile() {
    const name = uniqueName('নতুন.বয়ন');
    files.set(name, { name, content: '-- আমার প্রোগ্রাম\nআদান সাময়িক-১ ০\nপ্রদর্শন সাময়িক-১\nথামো\n', example: false, original: null });
    open('editor'); apps.editor.show(name); persist(); syncFiles();
  }
  function download() {
    const f = files.get(current); if (!f) return;
    const blob = new Blob([f.content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`${f.name} ডাউনলোড হয়েছে`);
  }

  /* ------------------------------------------------------------ result */
  // The one clear answer: what the program printed, and whether it finished.
  function resultHtml(big) {
    const m = machine;
    if (!m) return '';
    const outs = m.outputs;
    const shown = outs.slice(-12);
    // Name the register once when every value came from the same one.
    const one = outs.length && outs.every((o) => o.reg === outs[0].reg);
    const tiles = shown.map((o) => `<div class="out"><span class="v">${bn(o.value)}</span>${one ? '' : `<span class="l">সাময়িক-${bn(o.reg)}</span>`}</div>`).join('');
    const src = one ? `<p class="src">সাময়িক-${bn(outs[0].reg)} থেকে দেখানো</p>` : '';
    const more = outs.length > shown.length ? `<div class="out more"><span class="v">+${bn(outs.length - shown.length)}</span><span class="l">আগের মান</span></div>` : '';
    let state; let cls;
    const range = program && program.asm ? program.asm.warnings.filter((w) => w.kind === 'range') : [];
    if (m.halted && m.error) { state = `প্রোগ্রাম থেমে গেছে: ${esc(m.error)}`; cls = 'fail'; }
    else if (m.halted && range.length) { state = 'প্রোগ্রাম শেষ হয়েছে, কিন্তু উত্তরটি সঠিক নয়'; cls = 'warn'; }
    else if (m.halted) { state = 'প্রোগ্রাম সফলভাবে শেষ হয়েছে'; cls = 'ok'; }
    else if (isPlaying()) { state = 'চলছে…'; cls = 'run'; }
    else if (m.steps) { state = 'থেমে আছে। চালিয়ে যেতে এক ধাপ বা চালান চাপুন'; cls = 'run'; }
    else { state = 'চালান চাপলে উত্তর এখানে দেখাবে'; cls = 'idle'; }
    const none = !outs.length
      ? `<p class="none">${m.halted ? 'প্রোগ্রাম কিছু দেখায়নি। কোনো মান দেখাতে <code>প্রদর্শন সাময়িক-১</code> লিখুন।' : 'এখনো কিছু দেখানো হয়নি'}</p>`
      : '';
    // Tell people at the answer itself when a number did not fit, not only in the editor.
    const why = range.length
      ? `<div class="why"><b>৮ বিটের সীমা:</b> ${range.slice(0, 3).map((w) => esc(w.label ? `লাইন ${bn(w.line)}-এ লেবেল '${w.label}'-এর ঠিকানা ${bn(w.given)}, যা ৮ বিটে ধরে না, তাই লাফ ${bn(w.used)} ঠিকানায় যাবে।` : `লাইন ${bn(w.line)}-এ ${bn(w.given)} লেখা হয়েছে, কিন্তু একটি নির্দেশে ০ থেকে ২৫৫ পর্যন্ত সংখ্যাই ধরে, তাই ${bn(w.used)} ধরা হয়েছে।`)).join(' ')}${big ? ' বড় সংখ্যা বানাতে ছোট সংখ্যা দিয়ে গুণ ও যোগ করুন, যেমন <code>আদান সাময়িক-১ ২৫০</code> তারপর <code>গুনন সাময়িক-১ ৪</code> দিলে ১০০০ হয়।' : ''}</div>`
      : '';
    return `<div class="result ${cls}${big ? ' big' : ''}"><div class="rh"><b>ফলাফল</b><span>${state}</span></div>${none}${outs.length ? `<div class="outs">${more}${tiles}</div>${src}` : ''}${m.halted ? why : ''}</div>`;
  }

  /* ------------------------------------------------------------ app: cpu */
  defineApp('cpu', {
    title: 'প্রসেসর', icon: 'cpu', hint: 'নির্দেশিকা-১৬ ধাপে ধাপে চলুন',
    mount(root) {
      root.innerHTML = `<div class="cpu"><div data-body></div></div>`;
      const body = $('[data-body]', root);
      function frame() {
        if (!machine) {
          body.innerHTML = `<div class="empty"><b>কোনো প্রোগ্রাম চলছে না</b>সম্পাদকে একটি প্রোগ্রাম খুলে <b style="display:inline">চালান</b> চাপুন।</div>`;
          return;
        }
        body.innerHTML = `<div data-result></div>
          <div class="controls">
            <button class="btn primary" type="button" data-play>${svg('play')}চালান</button>
            <button class="btn" type="button" data-step>${svg('step')}এক ধাপ</button>
            <button class="btn" type="button" data-end>${svg('end')}শেষ পর্যন্ত</button>
            <button class="btn ghost" type="button" data-reset>${svg('reset')}শুরু থেকে</button>
            <label>গতি <input type="range" min="0" max="4" step="1" value="${speedIdx}" data-speed aria-label="গতি"></label>
          </div>
          <div class="now" data-now></div><div class="regs" data-regs></div>
          <div class="chips"><span class="chip" data-fz>শূন্য</span><span class="chip" data-fo>ওভারফ্লো</span><span class="chip verify" data-verify hidden></span></div>
          <p class="stat" data-stat></p>
`;
        $('[data-play]', body).addEventListener('click', () => (isPlaying() ? stop() : play()));
        $('[data-step]', body).addEventListener('click', () => { stop(); if (machine.halted) restart(); else stepOnce(); });
        $('[data-end]', body).addEventListener('click', toEnd);
        $('[data-reset]', body).addEventListener('click', restart);
        $('[data-speed]', body).addEventListener('input', (e) => { speedIdx = +e.target.value; store.set('speed', speedIdx); });
        draw();
      }
      function draw(s) {
        if (!machine || !$('[data-now]', body)) return;
        const m = machine;
        $('[data-result]', body).innerHTML = resultHtml(true);
        const last = s || null;
        const shownAt = m.halted && last ? last.at : m.pc;
        const w = m.read(shownAt); const op = (w >> 12) & 15; const r = (w >> 8) & 15; const v = w & 255;
        const now = $('[data-now]', body);
        now.className = 'now' + (m.halted ? (m.error ? ' fail' : ' stop') : '');
        const label = m.halted ? (m.error ? `থেমে গেছে: ${m.error}` : 'প্রোগ্রাম শেষ (থামো)') : (m.steps ? 'পরবর্তী নির্দেশ' : 'প্রথম নির্দেশ');
        const args = (op === 15 || op === 0) ? '' : (op === 12 || op === 13) ? `ঠিকানা ${bn(v)}` : (op === 14 || op === 11) ? `সাময়িক-${bn(r)}` : `সাময়িক-${bn(r)}, ${bn(v)}`;
        now.innerHTML = `<div class="k">${esc(label)}, ঠিকানা ${bn(shownAt)}</div>
          <div class="m">${esc(C.NAMES[op])}${args ? `<span>${esc(args)}</span>` : ''}</div>
          <div class="bits"><span class="o"><small>অপকোড</small>${bits(op, 4)}</span><span class="r"><small>সাময়িক</small>${bits(r, 4)}</span><span class="v"><small>মান</small>${bits(v, 8)}</span><span><small>অক্ষর-হেক্স</small>${nib(w, 4)}</span></div>`;
        const regs = $('[data-regs]', body);
        regs.innerHTML = Array.from(m.regs).map((val, i) => {
          const tag = i === C.REG_PC ? ' (ন-নি)' : i === C.REG_FLAGS ? ' (অ-সা)' : i === C.REG_SP ? ' (শ-নি)' : '';
          return `<div class="reg${val ? ' nz' : ''}${i === m.lastWrite ? ' hot' : ''}" title="দশমিক ${bn(val)}"><span class="n">সাময়িক-${bn(i)}${tag}</span><span class="h">${C.akkharHex(val)}</span>${val && i !== C.REG_PC && i !== C.REG_FLAGS ? `<span class="d">${bn(val)}</span>` : ''}</div>`;
        }).join('');
        $('[data-fz]', body).classList.toggle('on', !!(m.regs[C.REG_FLAGS] & 1));
        $('[data-fo]', body).classList.toggle('on', !!(m.regs[C.REG_FLAGS] & 2));
        $('[data-stat]', body).textContent = `${program ? program.name + ': ' : ''}${bn(m.steps)}টি নির্দেশ চালানো হয়েছে, ${bn(m.outputs.length)}টি মান দেখানো হয়েছে`;
        const pb = $('[data-play]', body);
        pb.innerHTML = isPlaying() ? `${svg('pause')}থামান` : m.halted ? `${svg('reset')}আবার চালান` : `${svg('play')}চালান`;
        const ver = $('[data-verify]', body);
        ver.hidden = true;
        if (m.halted && D.program && D.program.shimu && program && program.name === D.program.name && program.source === D.program.source) {
          const same = D.program.shimu.every((x, i) => x === C.akkharHex(m.regs[i]));
          ver.hidden = false; ver.className = 'chip verify ' + (same ? 'ok' : 'bad');
          ver.textContent = same ? 'শিমুর সাথে হুবহু মিলেছে' : 'শিমুর প্রতিবেদনের সাথে মেলেনি';
          ver.title = same ? 'চূড়ান্ত মান আসল শিমু সিমুলেটরের প্রতিবেদনের সাথে হুবহু মিলেছে' : 'শিমুর প্রতিবেদনই সঠিক: সিমুলেটর_ফলাফল.html দেখুন';
        }
      }
      listeners.add((ev) => {
        if (ev.type === 'load') frame();
        else if (ev.type === 'step' || ev.type === 'halt' || ev.type === 'state') draw(ev.s);
      });
      frame();
    },
  });

  /* when a program ends, the processor window with the result always comes to the front */
  listeners.add((ev) => {
    if (ev.type !== 'halt' || !machine) return;
    const w = open('cpu');
    const card = $('.result', w);
    if (card) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
  });

  /* the editor shows the answer right under the code */
  listeners.add((ev) => {
    const w = apps.editor.win; if (!w) return;
    const bar = $('[data-ebar]', w); if (!bar) return;
    if (!['load', 'step', 'halt', 'state', 'print', 'file'].includes(ev.type)) return;
    if (ev.type === 'halt' && machine) {
      const outs = machine.outputs;
      const range = program && program.asm ? program.asm.warnings.filter((w) => w.kind === 'range') : [];
      if (machine.error) toast(`প্রোগ্রাম থেমে গেছে: ${machine.error}`, 'err');
      else if (range.length) toast(`উত্তরটি সঠিক নয়: ${bn(range[0].given)} সংখ্যাটি ৮ বিটে ধরে না`, 'warn');
      else toast(outs.length ? `উত্তর: ${outs.slice(-6).map((o) => bn(o.value)).join(', ')}` : 'প্রোগ্রাম শেষ হয়েছে, কিছু দেখায়নি');
    }
    const mine = machine && program && program.name === current;
    if (!mine || (!machine.steps && !machine.halted)) { bar.hidden = true; bar.classList.remove('stale'); return; }
    bar.hidden = false;
    if (ev.type !== 'state' || !bar.innerHTML) { bar.innerHTML = resultHtml(false); bar.classList.remove('stale'); }
    else bar.innerHTML = resultHtml(false);
  });

  /* editor follows the running line */
  listeners.add((ev) => {
    if (!apps.editor.setExec) return;
    if (ev.type === 'load' || ev.type === 'file') { apps.editor.setExec(0); }
    if ((ev.type === 'step' || ev.type === 'load') && machine && program && program.name === current) {
      const idx = (machine.halted && ev.s ? ev.s.at : machine.pc) / 2;
      apps.editor.setExec(program.lineOf[idx] || 0);
    }
  });

  /* ------------------------------------------------------------ app: terminal */
  defineApp('term', {
    title: 'টার্মিনাল', icon: 'term', hint: 'কমান্ড দিয়ে প্রোগ্রাম চালান',
    mount(root) {
      root.innerHTML = `<div class="term"><div class="out" role="log" aria-live="polite"></div><label class="in"><span class="p">মাতৃকা:~$</span><input type="text" spellcheck="false" autocomplete="off" aria-label="কমান্ড"></label></div>`;
      const out = $('.out', root); const input = $('input', root);
      const print = (html) => { out.insertAdjacentHTML('beforeend', html + '\n'); out.scrollTop = 1e9; };
      apps.term.print = print;
      const history = store.get('history', []); let hi = history.length;
      const prompt = (cmd) => print(`<span class="p">মাতৃকা:~$</span> ${esc(cmd)}`);
      const fileArg = (arg) => {
        if (!arg) return current;
        const want = arg.normalize('NFC');
        for (const n of files.keys()) if (n === want || n === want + '.বয়ন' || n.replace(/\.বয়ন$/, '') === want) return n;
        return null;
      };
      const CMDS = {
        help: () => {
          print('<span class="v">মাতৃকা ওএস · কমান্ড</span>');
          [['চালাও [ফাইল]', 'run', 'প্রোগ্রাম চালান'], ['ধাপ [ফাইল]', 'step', 'প্রথম নির্দেশে থেমে শুরু'], ['তালিকা', 'ls', 'ফাইলের তালিকা'], ['খোলো ফাইল', 'open', 'সম্পাদকে খুলুন'],
            ['দেখাও ফাইল', 'cat', 'ফাইলের লেখা দেখান'], ['নির্দেশ', 'ops', '১৬টি নির্দেশের তালিকা'], ['মুছো', 'clear', 'পর্দা পরিষ্কার'], ['সময়', 'date', 'আজকের তারিখ ও সময়'], ['সম্পর্কে', 'about', 'মাতৃকা ওএস সম্পর্কে']]
            .forEach(([b, e, d]) => print(`  <span class="p">${esc(b.padEnd(14))}</span><span class="d">${esc(e.padEnd(7))}</span>${esc(d)}`));
        },
        run: (a) => { const n = fileArg(a); if (!n) return print(`<span class="e">ফাইল পাওয়া যায়নি: ${esc(a)}</span>`); runFile(n, 'play'); },
        step: (a) => { const n = fileArg(a); if (!n) return print(`<span class="e">ফাইল পাওয়া যায়নি: ${esc(a)}</span>`); runFile(n, 'step'); open('cpu'); },
        ls: () => { files.forEach((f) => print(`  ${f.name === current ? '<span class="p">●</span>' : ' '} ${esc(f.name)}  <span class="d">${f.example ? 'উদাহরণ · ' : ''}${bn(f.content.split('\n').length)} লাইন</span>`)); },
        open: (a) => { const n = fileArg(a); if (!n || !a) return print(`<span class="e">ফাইল পাওয়া যায়নি: ${esc(a || '')}</span>`); open('editor'); apps.editor.show(n); },
        cat: (a) => { const n = fileArg(a); if (!n) return print(`<span class="e">ফাইল পাওয়া যায়নি: ${esc(a)}</span>`); print(`<span class="d">${esc(files.get(n).content.replace(/\n+$/, ''))}</span>`); },
        ops: () => Object.keys(C.NAMES).forEach((k) => print(`  <span class="d">${nib(+k, 1)}</span>  ${esc(C.NAMES[k])}`)),
        clear: () => { out.innerHTML = ''; },
        date: () => print(clockText(true)),
        about: () => print('মাতৃকা ওএস পূর্বরূপ · নির্দেশিকা-১৬ · অক্ষর ল্যাবস\n<span class="d">এটি একটি পূর্বরূপ, আসল অপারেটিং সিস্টেম নয়।</span>'),
      };
      const ALIAS = { 'সাহায্য': 'help', 'চালাও': 'run', 'ধাপ': 'step', 'তালিকা': 'ls', 'খোলো': 'open', 'দেখাও': 'cat', 'নির্দেশ': 'ops', 'মুছো': 'clear', 'সময়': 'date', 'সম্পর্কে': 'about', 'dir': 'ls', 'cls': 'clear' };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { if (hi > 0) { hi--; input.value = history[hi]; } e.preventDefault(); }
        if (e.key === 'ArrowDown') { if (hi < history.length) { hi++; input.value = history[hi] || ''; } e.preventDefault(); }
        if (e.key !== 'Enter') return;
        const line = input.value.trim(); input.value = '';
        prompt(line);
        if (!line) return;
        history.push(line); if (history.length > 50) history.shift(); hi = history.length; store.set('history', history);
        const [word, ...rest] = line.split(/\s+/);
        const key = ALIAS[word.normalize('NFC')] || word.toLowerCase();
        const fn = CMDS[key];
        if (fn) fn(rest.join(' ')); else print(`<span class="e">অজানা কমান্ড: ${esc(word)}</span> <span class="d">· সাহায্য লিখুন</span>`);
      });
      root.addEventListener('click', (e) => { if (!window.getSelection().toString() && !e.target.closest('a,button')) input.focus(); });
      print('<span class="v">মাতৃকা ওএস পূর্বরূপ</span> <span class="d">· নির্দেশিকা-১৬ · কমান্ডের তালিকা দেখতে সাহায্য লিখুন</span>');
      listeners.add((ev) => {
        if (ev.type === 'assembled') {
          prompt(`চালাও ${ev.name}`);
          ev.asm.messages.forEach((m) => print(`<span class="e">বয়ন: ${esc(m)}</span>`));
          ev.asm.warnings.forEach((w) => print(`<span class="w">সতর্কতা: ${esc(w.text)}</span>`));
          if (ev.asm.words.length) print(`<span class="d">বয়ন: ${bn(ev.asm.words.length)}টি নির্দেশ, ${bn(ev.asm.bytes.length)} বাইট মেশিন কোড · শিমু: চালানো শুরু</span>`);
        }
        if ((ev.type === 'step' || ev.type === 'print') && ev.s && ev.s.printed) {
          print(`<span class="v">${bn(ev.s.printed.value)}</span>  <span class="d">সাময়িক-${bn(ev.s.printed.reg)} · ${C.akkharHex(ev.s.printed.value)}</span>`);
        }
        if (ev.type === 'halt' && machine) {
          if (machine.error) print(`<span class="e">ভুল: ${esc(machine.error)}</span>`);
          else print(`<span class="d">সিস্টেম: প্রসেসর থামানো হয়েছে (থামো) · ${bn(machine.steps)}টি নির্দেশ</span>`);
        }
      });
    },
    onOpen() { setTimeout(() => { const i = apps.term.win && $('input', apps.term.win); if (i && innerWidth > 760) i.focus(); }, 60); },
  });

  /* ------------------------------------------------------------ app: files */
  let syncFiles = () => {};
  defineApp('files', {
    title: 'ফাইল', icon: 'files', hint: 'আপনার প্রোগ্রাম ও উদাহরণ',
    mount(root) {
      root.innerHTML = `<div class="toolbar"><button class="btn" type="button" data-new>${svg('plus')}নতুন ফাইল</button><span class="grow"></span><span style="font-size:.74rem;color:var(--ink-2)">এই ব্রাউজারে সংরক্ষিত</span></div><div class="files" data-list></div>`;
      const list = $('[data-list]', root);
      $('[data-new]', root).addEventListener('click', newFile);
      syncFiles = () => {
        const all = Array.from(files.values());
        const row = (f) => `<div class="file${f.name === current ? ' cur' : ''}" role="button" tabindex="0" data-name="${esc(f.name)}"><span class="ic">.ব</span><span class="nm"><b>${esc(f.name)}</b><small>${bn(f.content.split('\n').length)} লাইন${f.example && f.content !== f.original ? ', পরিবর্তিত' : ''}</small></span>${f.example ? (f.content !== f.original ? `<button class="del" type="button" data-restore="${esc(f.name)}" title="আগের অবস্থায় ফেরান">↺</button>` : '') : `<button class="del" type="button" data-del="${esc(f.name)}" title="মুছে ফেলুন">×</button>`}</div>`;
        const mine = all.filter((f) => !f.example); const ex = all.filter((f) => f.example);
        list.innerHTML = (mine.length ? `<div class="group">আমার ফাইল</div>${mine.map(row).join('')}` : '') + `<div class="group">উদাহরণ</div>${ex.map(row).join('')}`;
      };
      list.addEventListener('click', (e) => {
        const del = e.target.closest('[data-del]'); const rs = e.target.closest('[data-restore]');
        if (del) { const n = del.dataset.del; if (confirm(`${n} মুছে ফেলবেন?`)) { files.delete(n); if (current === n) current = examples[0].name; persist(); syncFiles(); if (apps.editor.show) apps.editor.show(current); toast(`${n} মুছে ফেলা হয়েছে`); } return; }
        if (rs) { const f = files.get(rs.dataset.restore); f.content = f.original; persist(); syncFiles(); if (current === f.name && apps.editor.show) apps.editor.show(f.name); return; }
        const row = e.target.closest('[data-name]'); if (row) { open('editor'); apps.editor.show(row.dataset.name); }
      });
      list.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const row = e.target.closest('[data-name]'); if (row) { open('editor'); apps.editor.show(row.dataset.name); } } });
      listeners.add((ev) => { if (ev.type === 'file') syncFiles(); });
      syncFiles();
    },
    onOpen() { syncFiles(); },
  });

  /* ------------------------------------------------------------ app: memory */
  defineApp('mem', {
    title: 'স্মৃতি', icon: 'mem', hint: 'প্রোগ্রামের বাইট ও প্রোগ্রাম কাউন্টার',
    mount(root) {
      root.innerHTML = `<div class="mem"><div class="legend"><span><i style="background:var(--green)"></i>চলমান নির্দেশ</span><span><i style="background:rgba(183,121,31,.45)"></i>সর্বশেষ প্রদান</span></div><table data-t></table></div>`;
      const t = $('[data-t]', root);
      function draw() {
        if (!machine) { t.innerHTML = '<tr><td class="z">কোনো প্রোগ্রাম লোড হয়নি</td></tr>'; return; }
        const m = machine;
        const need = Math.max(m.length + 16, (m.lastStore >= 0 ? m.lastStore + 2 : 0));
        let maxStore = 0; for (let a = m.length; a < 256; a++) if (m.ram[a]) maxStore = a;
        const rows = Math.max(4, Math.ceil(Math.min(Math.max(need, maxStore + 1), 256) / 8));
        let html = '';
        for (let r = 0; r < rows; r++) {
          html += `<tr><td class="a">${nib(r * 8, 4)}</td>`;
          for (let c = 0; c < 8; c++) {
            const a = r * 8 + c; const v = m.ram[a];
            const cls = (!m.halted && (a === m.pc || a === m.pc + 1)) ? 'pc' : (m.lastStore >= 0 && (a === m.lastStore || a === m.lastStore + 1)) ? 'st' : (a < m.length || v) ? 'prog' : 'z';
            html += `<td class="${cls}">${nib(v, 2)}</td>`;
          }
          html += '</tr>';
        }
        t.innerHTML = html;
      }
      listeners.add((ev) => { if (apps.mem.win && !apps.mem.win.hidden && ['load', 'step', 'halt'].includes(ev.type)) draw(); });
      apps.mem.draw = draw; draw();
    },
    onOpen() { apps.mem.draw && apps.mem.draw(); },
  });

  /* ------------------------------------------------------------ app: reference */
  const REF = [
    ['থামো', 'থামো', 'প্রোগ্রাম শেষ করে। প্রতিটি প্রোগ্রাম এটি দিয়ে শেষ হতে হবে।'],
    ['আদান', 'আদান সাময়িক-১ ১৫', 'সাময়িকে একটি মান রাখে।'],
    ['স্থানান্তর', 'স্থানান্তর সাময়িক-১ ১০', 'সাময়িকে মান রাখে, শূন্য ফ্ল্যাগও হালনাগাদ করে।'],
    ['সংযোজন', 'সংযোজন সাময়িক-১ ২৫', 'সাময়িকের সাথে মান যোগ করে।'],
    ['বিয়োজন', 'বিয়োজন সাময়িক-১ ১', 'সাময়িক থেকে মান বিয়োগ করে।'],
    ['গুনন', 'গুনন সাময়িক-১ ৩', 'সাময়িককে মান দিয়ে গুণ করে। ১৬ বিট ছাড়ালে ওভারফ্লো।'],
    ['বিভাজন', 'বিভাজন সাময়িক-১ ২', 'সাময়িককে মান দিয়ে ভাগ করে (পূর্ণসংখ্যা)।'],
    ['উভয়', 'উভয় সাময়িক-১ ০ষ০ক', 'বিটওয়াইজ AND।'],
    ['অথবা', 'অথবা সাময়িক-১ ১', 'বিটওয়াইজ OR।'],
    ['বিচিত্র', 'বিচিত্র সাময়িক-১ ০ষক', 'বিটওয়াইজ XOR।'],
    ['বিপরীত', 'বিপরীত সাময়িক-১', 'সব বিট উল্টে দেয় (NOT)।'],
    ['প্রদান', 'প্রদান সাময়িক-১ ৬০', 'সাময়িকের মান স্মৃতির ঠিকানায় লেখে।'],
    ['প্রদর্শন', 'প্রদর্শন সাময়িক-১', 'সাময়িকের মান টার্মিনালে দেখায়।'],
    ['প্রস্থান', 'প্রস্থান শুরু', 'লেবেলে চলে যায়।'],
    ['সাম্য-প্রস্থান', 'সাম্য-প্রস্থান শেষ', 'শেষ ফলাফল শূন্য হলে লেবেলে যায়।'],
    ['শূণ্য', 'শূণ্য', 'কিছুই করে না।'],
  ];
  defineApp('ref', {
    title: 'নির্দেশিকা', icon: 'ref', hint: '১৬টি নির্দেশের দ্রুত সহায়িকা', dockSep: true,
    mount(root) {
      root.innerHTML = `<div class="doc"><h2>নির্দেশের দ্রুত সহায়িকা</h2>
        <p class="meta">এই তালিকা বয়ন ও শিমুর বর্তমান আচরণ অনুযায়ী। পূর্ণ স্পেসিফিকেশনের জন্য নির্দেশিকা-১৬ নথি দেখুন।</p>
        <h3>লেখার নিয়ম</h3>
        <p>প্রতি লাইনে একটি নির্দেশ: <code>নির্দেশ সাময়িক-১ মান</code>। মন্তব্য <code>--</code> দিয়ে শুরু, লেবেল <code>নাম:</code>। সংখ্যা বাংলায় (<code>১৫</code>), ষোড়শিকে (<code>০ষ১ক</code>) বা বাইনারিতে (<code>০ব১০১</code>)। সাময়িক-১ থেকে সাময়িক-১১ ব্যবহার করুন; সাময়িক-১২ প্রোগ্রাম কাউন্টার, সাময়িক-১৪ ফ্ল্যাগ।</p>
        <h3>নির্দেশ</h3>
        <table><thead><tr><th>নির্দেশ</th><th>উদাহরণ</th><th>কাজ</th><th></th></tr></thead><tbody>
        ${REF.map(([n, ex, d]) => `<tr><td><b>${esc(n)}</b></td><td class="mono">${esc(ex)}</td><td>${esc(d)}</td><td><button class="insert" type="button" data-ins="${esc(ex)}">বসান</button></td></tr>`).join('')}
        </tbody></table></div>`;
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ins]'); if (!b) return;
        open('editor'); apps.editor.insert(b.dataset.ins + '\n'); toast('সম্পাদকে বসানো হয়েছে');
      });
    },
  });

  /* ------------------------------------------------------------ app: about */
  defineApp('about', {
    title: 'মাতৃকা সম্পর্কে', short: 'সম্পর্কে', icon: 'about', hint: 'এই পূর্বরূপ সম্পর্কে',
    mount(root) {
      root.innerHTML = `<div class="doc"><div class="about-hero">${LOGO}<div><h2>মাতৃকা ওএস</h2><p class="meta" lang="en">MatrikaOS preview</p></div></div>
        <p>এটি মাতৃকা ওএসের একটি <b>পূর্বরূপ</b>, আসল অপারেটিং সিস্টেম নয়। এটি আপনার ব্রাউজারে চলে: বাংলা অ্যাসেম্বলি লিখুন, বয়ন দিয়ে অ্যাসেম্বল করুন, আর নির্দেশিকা-১৬ প্রসেসরে ধাপে ধাপে চালান।</p>
        <p>এখানকার বয়ন ও শিমু আসল টুলের জাভাস্ক্রিপ্ট সংস্করণ। নির্দেশিকা SDK-এর পরীক্ষাগুলো এগুলোকে আসল বয়ন ও শিমুর সাথে বাইট ধরে মিলিয়ে দেখে।</p>
        <p>আপনার ফাইল শুধু এই ব্রাউজারে সংরক্ষিত থাকে; কিছুই ইন্টারনেটে পাঠানো হয় না।</p>
        <h3>শর্টকাট</h3>
        <div class="keys-list"><code>Ctrl+Enter</code><span>প্রোগ্রাম চালান</span><code>Ctrl+S</code><span>ফাইল ডাউনলোড করুন</span><code>Space</code><span>প্রসেসরে চালান বা থামান</span><code>→</code><span>প্রসেসরে এক ধাপ এগোন</span></div>
        <p class="meta" style="margin-top:1.2rem">নির্দেশিকা SDK ${esc(bn(D.version || ''))}, তৈরি করেছে <a href="https://akkharlabs.com" target="_blank" rel="noopener">অক্ষর ল্যাবস</a>। সোর্স কোড <a href="https://github.com/akkhar-labs" target="_blank" rel="noopener">GitHub-এ</a>।</p></div>`;
    },
  });

  /* ------------------------------------------------------------ top bar */
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  function clockText(full) {
    const d = new Date(); const hh = d.getHours(); const mm = String(d.getMinutes()).padStart(2, '0');
    const time = `${bn(((hh + 11) % 12) + 1)}:${bn(mm)} ${hh < 12 ? 'পূর্বাহ্ণ' : 'অপরাহ্ণ'}`;
    const date = `${DAYS[d.getDay()]}, ${bn(d.getDate())} ${MONTHS[d.getMonth()]}${full ? ' ' + bn(d.getFullYear()) : ''}`;
    return `<span class="d">${date}</span>${time}`;
  }
  const tick = () => { $('#clock').innerHTML = clockText(false); };
  tick(); setInterval(tick, 10000);

  const themeBtn = $('#theme');
  function setTheme(t) {
    if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
    const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    themeBtn.innerHTML = svg(dark ? 'sun' : 'moon');
    themeBtn.title = dark ? 'আলো মোড' : 'অন্ধকার মোড';
  }
  setTheme(store.get('theme', null));
  themeBtn.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const t = dark ? 'light' : 'dark'; store.set('theme', t); setTheme(t);
  });

  const launcher = $('#launcher'); const menuBtn = $('#menu');
  function closeLauncher() { launcher.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', (e) => { e.stopPropagation(); launcher.hidden = !launcher.hidden; menuBtn.setAttribute('aria-expanded', String(!launcher.hidden)); });
  document.addEventListener('click', (e) => { if (!launcher.hidden && !e.target.closest('#launcher')) closeLauncher(); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLauncher();
    if (active === 'cpu' && machine && !e.target.closest('input,textarea,select')) {
      if (e.key === ' ') { e.preventDefault(); isPlaying() ? stop() : play(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stop(); if (!machine.halted) stepOnce(); }
    }
  });

  /* ------------------------------------------------------------ start */
  function start() {
    open('editor', { quiet: true });
    open('term', { quiet: true });
    open('cpu', { quiet: true });
    if (D.program && D.autorun) runFile(D.program.name, 'play'); else focus('editor');
  }
  const boot = $('#boot');
  const steps = ['নির্দেশিকা-১৬ প্রসেসর শনাক্ত হয়েছে', 'স্মৃতি: ৬৪ কিলোবাইট', 'বয়ন অ্যাসেম্বলার প্রস্তুত', 'শিমু সিমুলেটর চালু', 'ডেস্কটপ খোলা হচ্ছে'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let booted = false;
  function finishBoot() {
    if (booted) return; booted = true;
    boot.classList.add('gone'); setTimeout(() => boot.remove(), 650);
    start();
  }
  $('.skip', boot).addEventListener('click', finishBoot);
  if (reduce || store.get('fastboot', false)) finishBoot();
  else {
    steps.forEach((m, i) => setTimeout(() => { if (booted) return; $('.msg', boot).textContent = m; $('.fill', boot).style.width = ((i + 1) / steps.length * 100) + '%'; }, 200 + i * 260));
    setTimeout(finishBoot, 200 + steps.length * 260 + 250);
  }
  let relayout = 0;
  const onSize = () => {
    cancelAnimationFrame(relayout);
    relayout = requestAnimationFrame(() => {
      if (!sized()) return;
      Object.keys(apps).forEach((id) => {
        const w = apps[id].win; if (!w || w.hidden) return;
        if (w.dataset.placed === 'auto') place(id);
        else if (w.offsetLeft > innerWidth - 60) w.style.left = Math.max(8, innerWidth - w.offsetWidth - 8) + 'px';
      });
    });
  };
  addEventListener('resize', onSize);
  document.addEventListener('visibilitychange', onSize);
  window.__matrika = { runFile, files, apps, get machine() { return machine; } };
})();
