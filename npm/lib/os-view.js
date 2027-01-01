'use strict';
// MatrikaOS preview: a desktop in the browser where people write Bengali assembly
// and run it on Nirdeshika-16. One self-contained HTML file: fonts, logo, the
// JavaScript assembler and simulator (matrika-core.js) and the desktop
// (matrika-ui.js, matrika.css) are all embedded. Nothing loads from the network.
const fs = require('fs');
const path = require('path');
const { parseReport, fonts, logo, esc } = require('./html-report.js');

const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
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

// A faint pattern of Bengali letters for the wallpaper.
function pattern() {
  const letters = ['অ', 'ক', 'খ', '১৬', 'ষ', 'ম'];
  const spots = [[20, 40], [130, 30], [70, 110], [180, 120], [30, 190], [140, 200]];
  const text = spots.map(([x, y], i) => `<text x="${x}" y="${y}" font-size="22" font-family="serif" fill="currentColor" opacity=".9">${letters[i]}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" style="color:#5a7a68;opacity:.09">${text}</svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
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
:root{--pattern:${pattern()}}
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
  <span class="pill hide-s">নির্দেশিকা-১৬</span>
  <button id="theme" class="icon-btn" type="button" aria-label="থিম বদলান"></button>
  <span id="clock"></span>
</header>

<div id="launcher" hidden role="menu">
  <div class="h"><b>মাতৃকা ওএস</b><span>নিজের বর্ণমালায়, যন্ত্রের যুক্তি</span></div>
  <div id="launcher-apps"></div>
</div>

<main id="desktop" aria-label="ডেস্কটপ">
  <div class="brandmark" aria-hidden="true"><b>মাতৃকা</b><span>নিজের বর্ণমালায়, যন্ত্রের যুক্তি</span></div>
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
