#!/usr/bin/env node
'use strict';
// Builds the hosted MatrikaOS page for matrikaos.akkharlabs.com.
// It is the same page `nirdeshika --os` opens, plus a description, a favicon and
// share tags. Output: web-dist/index.html (git-ignored). Deploy steps: deploy/README.md
const fs = require('fs');
const path = require('path');
const { renderOsHtml } = require('../lib/os-view.js');
const { logo } = require('../lib/html-report.js');
const { version } = require('../package.json');

const URL = 'https://matrikaos.akkharlabs.com/';
const description = 'মাতৃকা ওএস: ব্রাউজারে বাংলা অ্যাসেম্বলি লিখুন ও নির্দেশিকা-১৬ প্রসেসরে চালান। MatrikaOS preview by Akkhar Labs: write and run Bengali assembly for the Nirdeshika-16 CPU in your browser.';
const icon = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logo().replace(/ class="logo" width="44" height="44"/, ''));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const head = `<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${URL}">
<link rel="icon" href="${esc(icon)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${URL}">
<meta property="og:title" content="মাতৃকা ওএস · MatrikaOS">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="https://akkharlabs.com/og/en/projects/nirdeshika-sdk.png">
<meta name="twitter:card" content="summary_large_image">
`;

let html = renderOsHtml({ version });
html = html.replace('<title>', head + '<title>');
const out = path.join(__dirname, '..', 'web-dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
console.log(`web-dist/index.html (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
