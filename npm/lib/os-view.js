'use strict';
// MatrikaOS preview: a desktop in the browser where people write Bengali assembly
// and run it on Nirdeshika-16. One self-contained HTML file: fonts, logo, the
// JavaScript assembler and simulator (matrika-core.js) and the desktop
// (matrika-ui.js, matrika.css) are all embedded. Nothing loads from the network.
const fs = require('fs');
const path = require('path');
const { parseReport, fonts, logo, esc } = require('./html-report.js');

const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');

// Two faces only MatrikaOS uses: a heavier weight for window titles, and Tiro Bangla's
// printed-book digits for the answer (subset to ০-৯, about 4 KB).
function osFonts() {
  const face = (family, weight, file, range) => {
    try {
      const data = fs.readFileSync(path.join(__dirname, '..', 'assets', 'fonts', file)).toString('base64');
      return `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2");${range ? `unicode-range:${range};` : ''}}`;
    } catch { return ''; }
  };
  return face('Noto Sans Bengali', 600, 'noto-sans-bengali-bengali-600-normal.woff2', 'U+0951-0952,U+0964-0965,U+0980-09FE,U+200C-200D,U+25CC') +
    face('Tiro Bangla Digits', 400, 'tiro-bangla-digits-400.woff2', 'U+09E6-09EF,U+0020,U+002B,U+002D,U+2212');
}
const EXAMPLES_DIR = path.join(__dirname, '..', 'examples');

// Extra examples, from the programs shipped with Boyon (as on akkharlabs.com).
const EXTRA_EXAMPLES = [
  { name: 'গণনা.বয়ন', content: '-- ২০ থেকে পাঁচ করে বিয়োগ\nআদান সাময়িক-১ ২০\n\nশুরু:\nবিয়োজন সাময়িক-১ ৫\nপ্রদর্শন সাময়িক-১\nসাম্য-প্রস্থান শেষ\nপ্রস্থান শুরু\n\nশেষ:\nথামো\n' },
  { name: 'গণিত.বয়ন', content: '-- যোগ ও গুণ\nআদান সাময়িক-১ ১৫\nসংযোজন সাময়িক-১ ২৫  -- ১৫ + ২৫ = ৪০\nপ্রদর্শন সাময়িক-১\n\nআদান সাময়িক-১ ৪\nগুনন সাময়িক-১ ৩     -- ৪ × ৩ = ১২\nপ্রদর্শন সাময়িক-১\nথামো\n' },
];

function examples() {
  const out = [];
  try {
    for (const file of fs.readdirSync(EXAMPLES_DIR).sort()) {
      if (file.normalize('NFC').endsWith('.বয়ন'.normalize('NFC'))) {
        out.push({ name: file.normalize('NFC'), content: fs.readFileSync(path.join(EXAMPLES_DIR, file), 'utf8'), example: true });
      }
    }
  } catch { /* no examples folder */ }
  for (const e of EXTRA_EXAMPLES) if (!out.some((x) => x.name === e.name)) out.push({ ...e, example: true });
  return out;
}

/**
 * Render MatrikaOS.
 * With a program (source + report + binary), it opens that program and runs it.
 * Without one, it opens the desktop with the examples.
 */
function renderOsHtml({ source = null, fileName = null, report = '', ok = true, version = '' } = {}) {
  const files = examples();
  let program = null;
  if (source !== null && fileName) {
    const name = String(fileName).normalize('NFC');
    const shimu = report ? parseReport(report).registers.map((r) => r.hex) : [];
    program = { name, source: String(source).replace(/^\uFEFF/, ''), shimu: shimu.length === 16 ? shimu : null, ok };
    const existing = files.find((f) => f.name === name);
    if (existing && existing.content === program.source) existing.example = true;
    else if (existing) { existing.name = `${name} (উদাহরণ)`; files.unshift({ name, content: program.source, example: false }); }
    else files.unshift({ name, content: program.source, example: false });
  }
  const data = { files, program, autorun: Boolean(program), version };
  const mark = logo().replace('class="logo" width="44" height="44"', 'width="76" height="76"');

  return `<!doctype html>
<html lang="bn" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="generator" content="nirdeshika-sdk ${esc(version)}">
<title>মাতৃকা ওএস${program ? ` · ${esc(program.name)}` : ''}</title>
<style>${fonts()}
${osFonts()}
${read('matrika.css')}</style>
</head>
<body>
<template id="logo-src">${logo().replace('class="logo" width="44" height="44"', 'width="56" height="56"')}</template>

<div id="boot" role="status" aria-live="polite"><div class="in">
  ${mark}
  <h1>মাতৃকা <span>ওএস</span></h1>
  <p lang="en">MatrikaOS · preview</p>
  <div class="track"><div class="fill"></div></div>
  <div class="msg"></div>
</div><button class="skip" type="button">এড়িয়ে যান</button></div>

<header id="topbar">
  <button id="menu" class="menu" type="button" aria-haspopup="true" aria-expanded="false">${logo().replace('class="logo" width="44" height="44"', 'width="18" height="18"')}মাতৃকা</button>
  <span id="appname" class="app">ডেস্কটপ</span>
  <span class="sp"></span>
  <span class="pill" title="এটি একটি পূর্বরূপ, আসল অপারেটিং সিস্টেম নয়">পূর্বরূপ</span>
  <button id="theme" class="icon-btn" type="button" aria-label="থিম বদলান"></button>
  <span id="clock"></span>
</header>

<div id="launcher" hidden role="menu">
  <div class="h"><b>মাতৃকা ওএস</b><span>নিজের বর্ণমালায়, যন্ত্রের যুক্তি</span></div>
  <div id="launcher-apps"></div>
</div>

<main id="desktop" aria-label="ডেস্কটপ">
</main>

<nav id="dock" aria-label="অ্যাপ"></nav>
<div id="toasts" aria-live="polite"></div>

<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>${read('matrika-core.js')}</script>
<script>${read('matrika-ui.js')}</script>
</body>
</html>
`;
}

module.exports = { renderOsHtml, examples };
