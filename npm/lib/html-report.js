'use strict';
// Builds the HTML version of a simulation report, in the Akkhar Labs site theme.
// The page is one self-contained file: fonts and logo are embedded, nothing loads
// from the network, so it works offline and looks the same on every OS.
const fs = require('fs');
const path = require('path');

const ASSETS = path.join(__dirname, '..', 'assets');
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const AKKHAR_NIBBLES = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯', 'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ'];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
const fromBn = (s) => Number(String(s).replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d)));
const nibbles = (w) => [12, 8, 4, 0].map((s) => AKKHAR_NIBBLES[(w >> s) & 0xf]).join('');
const binary448 = (w) => {
  const b = w.toString(2).padStart(16, '0');
  return bn(`${b.slice(0, 4)} ${b.slice(4, 8)} ${b.slice(8)}`);
};

// Fonts are read once, on first use.
let fontCss = null;
function fonts() {
  if (fontCss !== null) return fontCss;
  const BENGALI = 'U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1';
  const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const faces = [
    ['Source Serif 4', 600, 'source-serif-4-latin-600-normal.woff2', LATIN],
    ['Noto Serif Bengali', 600, 'noto-serif-bengali-bengali-600-normal.woff2', BENGALI],
    ['IBM Plex Sans', 400, 'ibm-plex-sans-latin-400-normal.woff2', LATIN],
    ['IBM Plex Sans', 500, 'ibm-plex-sans-latin-500-normal.woff2', LATIN],
    ['Noto Sans Bengali', 400, 'noto-sans-bengali-bengali-400-normal.woff2', BENGALI],
    ['Noto Sans Bengali', 500, 'noto-sans-bengali-bengali-500-normal.woff2', BENGALI],
    ['IBM Plex Mono', 400, 'ibm-plex-mono-latin-400-normal.woff2', LATIN],
  ];
  fontCss = faces.map(([family, weight, file, range]) => {
    try {
      const data = fs.readFileSync(path.join(ASSETS, 'fonts', file)).toString('base64');
      return `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:${weight};` +
        `src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${range};}`;
    } catch {
      return ''; // Missing font: the system font stack takes over.
    }
  }).join('\n');
  return fontCss;
}

function logo() {
  try {
    return fs.readFileSync(path.join(ASSETS, 'logo.svg'), 'utf8')
      .replace('<svg ', '<svg class="logo" width="44" height="44" aria-hidden="true" ')
      .replace(/<title[^>]*>.*?<\/title>/s, '');
  } catch {
    return '';
  }
}

// Shimu writes য় and ড় in both Unicode forms, so match either.
const SAMOYIK = 'সাম(?:\u09DF|\u09AF\u09BC)িক';
const SHORASHIK = 'ষো(?:\u09DC|\u09A1\u09BC)শিক';

/** Pull the facts out of Shimu's text report. */
function parseReport(report) {
  const outputs = [];
  const registers = [];
  const errors = [];
  const system = [];
  for (const line of String(report).split(/\r?\n/)) {
    const out = line.match(new RegExp(`^\\[আউটপুট\\]\\s*${SAMOYIK}-([০-৯]+)\\s+এর বর্তমান মান:\\s*(\\S+)\\s*\\(${SHORASHIK}:\\s*([^)]+)\\)`, 'u'));
    if (out) { outputs.push({ reg: out[1], value: out[2], hex: out[3].trim() }); continue; }
    if (/^ভুল:/u.test(line)) { errors.push(line.replace(/^ভুল:\s*/u, '').trim()); continue; }
    if (/^সিস্টেম:/u.test(line)) { system.push(line.replace(/^সিস্টেম:\s*/u, '').trim()); continue; }
    for (const m of line.matchAll(new RegExp(`${SAMOYIK}-([০-৯]+):\\s*(০ষ[০-৯ক-চ]+)`, 'gu'))) {
      registers.push({ reg: m[1], hex: m[2] });
    }
  }
  return { outputs, registers, errors, system };
}

/** Source lines that became instructions: no blank lines, comments or labels. */
function instructionLines(source) {
  return String(source).split(/\r?\n/)
    .map((line) => line.replace(/(^|\s)--.*$/, '').trim())
    .filter((line) => line && !/^[^\s]+:$/.test(line));
}

function listing(source, binary) {
  if (!binary || !binary.length) return '';
  const bytes = Buffer.from(binary);
  const words = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) words.push(bytes[i] | (bytes[i + 1] << 8));
  const lines = instructionLines(source);
  const showSource = lines.length === words.length;
  const rows = words.map((w, i) => `<tr><td class="mono">${bn(i * 2)}</td>` +
    (showSource ? `<td>${esc(lines[i])}</td>` : '') +
    `<td class="mono">${nibbles(w)}</td><td class="mono">${binary448(w)}</td></tr>`).join('');
  return `<section class="block">
  <h2 class="label">মেশিন কোড <span lang="en">Machine code</span></h2>
  <div class="table-wrap" tabindex="0" role="region" aria-label="মেশিন কোড"><table>
    <thead><tr><th scope="col">ঠিকানা</th>${showSource ? '<th scope="col">নির্দেশ</th>' : ''}<th scope="col">অক্ষর-হেক্স</th><th scope="col">বাইনারি (৪-৪-৮)</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="meta">${bn(words.length)}টি নির্দেশ · ${bn(bytes.length)} বাইট</p>
</section>`;
}

const CSS = `
:root{--paper:#F7F5F0;--ink:#1A1A18;--ink-2:#55534E;--rule:#D9D5CC;--green:#006A45;--red:#E81B2C;
--font-serif:"Source Serif 4","Noto Serif Bengali",Georgia,serif;
--font-sans:"IBM Plex Sans","Noto Sans Bengali","Nirmala UI","Kohinoor Bangla",system-ui,sans-serif;
--font-mono:"IBM Plex Mono","Noto Sans Bengali","Nirmala UI",ui-monospace,monospace;
--s-1:.25rem;--s-2:.5rem;--s-3:.75rem;--s-4:1rem;--s-5:1.5rem;--s-6:2rem;--s-7:3rem;--hairline:1px solid var(--rule);--margin:1rem}
@media (min-width:640px){:root{--margin:1.5rem}}@media (min-width:960px){:root{--margin:2rem}}
@media (prefers-color-scheme:dark){:root{--paper:#141412;--ink:#ECEAE4;--ink-2:#A8A59D;--rule:#403D38;--green:#5FBF95;--red:#F06470}}
*,*::before,*::after{box-sizing:border-box}*{margin:0}
html{color-scheme:light dark}
body{background:var(--paper);color:var(--ink);font-family:var(--font-sans);font-size:1.0625rem;line-height:1.8;min-height:100vh;display:flex;flex-direction:column}
.container{width:min(calc(100% - 2*var(--margin)),60rem);margin-inline:auto}
header{border-top:4px solid var(--red);border-bottom:var(--hairline)}
.bar{display:flex;align-items:center;gap:var(--s-3);padding-block:var(--s-4);flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:var(--s-3);color:var(--ink);text-decoration:none;margin-right:auto}
.logo{width:44px;height:44px;flex:none}
.names{display:flex;flex-direction:column;line-height:1.2}
.primary{font-family:var(--font-serif);font-weight:600;font-size:1.406rem}
.secondary,.meta,.label span{font-size:.875rem;color:var(--ink-2)}
.tool{font-size:.875rem;color:var(--ink-2)}
main{flex:1;padding-block:var(--s-6) var(--s-7)}
h1{font-family:var(--font-serif);font-weight:600;font-size:clamp(1.75rem,5vw,2.5rem);line-height:1.35}
.file{font-family:var(--font-mono);font-size:1rem;color:var(--ink-2);margin-top:var(--s-1);word-break:break-all}
.status{margin-top:var(--s-5);padding:var(--s-3) var(--s-4);border:var(--hairline);border-left:4px solid var(--green)}
.status.fail{border-left-color:var(--red)}
.status strong{font-weight:500}
.status p+p{margin-top:var(--s-1)}
.block{margin-top:var(--s-6)}
.label{font-family:var(--font-sans);font-size:.875rem;font-weight:500;color:var(--ink-2);margin-bottom:var(--s-3);line-height:1.4}
.label span{font-weight:400;margin-left:var(--s-2)}
.outputs{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:var(--s-2)}
.outputs li{display:flex;flex-direction:column;min-width:6rem;padding:var(--s-2) var(--s-3);border:1px solid var(--rule);border-top:2px solid var(--green)}
.outputs .v{font-size:1.75rem;line-height:1.3;font-variant-numeric:tabular-nums}
.outputs .r{font-size:.8125rem;color:var(--ink-2)}
.outputs li.none{display:block;border-top-color:var(--rule);min-width:0}
pre{font-family:var(--font-mono);font-size:.9375rem;line-height:1.75;border:var(--hairline);padding:var(--s-4);overflow-x:auto;white-space:pre}
.code{counter-reset:ln}
.code .ln{display:block}.code .ln::before{counter-increment:ln;content:counter(ln);display:inline-block;width:2.5em;margin-right:var(--s-3);color:var(--ink-2);text-align:right;font-size:.8125rem}
.code .c{color:var(--ink-2)}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:.9375rem;font-variant-numeric:tabular-nums}
th,td{text-align:left;vertical-align:top;padding:var(--s-2) var(--s-4) var(--s-2) 0;border-bottom:var(--hairline)}
thead th{font-weight:500;font-size:.875rem;color:var(--ink-2);border-bottom-color:var(--ink-2)}
td.mono{font-family:var(--font-mono);white-space:nowrap}
.regs{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:var(--s-2)}
.reg{border:1px solid var(--rule);padding:var(--s-2) var(--s-3);line-height:1.4}
.reg .n{display:block;font-size:.8125rem;color:var(--ink-2)}
.reg .h{font-family:var(--font-mono);font-size:1.0625rem}
.reg.set{border-top:2px solid var(--green)}.reg.set .h{color:var(--green)}
.reg .d{font-size:.8125rem;color:var(--ink-2);margin-left:var(--s-1)}
details{margin-top:var(--s-6)}summary{cursor:pointer;font-size:.875rem;color:var(--ink-2)}
details pre{margin-top:var(--s-2);font-size:.8125rem;white-space:pre-wrap}
footer{border-top:var(--hairline);padding-block:var(--s-5);font-size:.875rem;color:var(--ink-2)}
footer p+p{margin-top:var(--s-1)}
a{color:var(--green);text-underline-offset:.18em}
::selection{background:var(--green);color:var(--paper)}
@media print{body{background:#fff;color:#000}}
`;

function codeBlock(source) {
  const lines = String(source).replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  return lines.map((line) => {
    const m = line.match(/^(.*?)((?:^|\s)--.*)$/);
    const body = m ? `${esc(m[1])}<span class="c">${esc(m[2])}</span>` : esc(line);
    return `<span class="ln">${body || ' '}</span>`;
  }).join('');
}

/**
 * Render the report page.
 * @param {object} o
 * @param {string} o.source    Program source text.
 * @param {string} o.fileName  Shown under the title.
 * @param {string} o.report    Shimu's text report.
 * @param {boolean} o.ok       Whether the run succeeded.
 * @param {Buffer} [o.binary]  Assembled machine code.
 * @param {string} [o.version] SDK version.
 */
function renderHtml({ source, fileName, report, ok, binary, version = '' }) {
  const { outputs, registers, errors } = parseReport(report);
  const when = new Date();
  const stamp = `${bn(when.getFullYear())}-${bn(String(when.getMonth() + 1).padStart(2, '0'))}-${bn(String(when.getDate()).padStart(2, '0'))} ` +
    `${bn(String(when.getHours()).padStart(2, '0'))}:${bn(String(when.getMinutes()).padStart(2, '0'))}`;

  const status = ok
    ? `<div class="status" role="status"><p><strong>সফল:</strong> প্রোগ্রামটি থামো পর্যন্ত চলেছে এবং সঠিকভাবে শেষ হয়েছে।</p><p class="meta" lang="en">The program ran to থামো and finished normally.</p></div>`
    : `<div class="status fail" role="alert"><p><strong>ভুল:</strong> ${esc(errors[0] || 'সিমুলেশন সম্পন্ন হয়নি।')}</p>${errors.slice(1).map((e) => `<p>${esc(e)}</p>`).join('')}<p class="meta" lang="en">The simulation did not finish. See the details below.</p></div>`;

  const MAX = 200;
  const outputItems = outputs.length
    ? outputs.slice(0, MAX).map((o) => `<li><span class="v">${esc(o.value)}</span><span class="r">সাময়িক-${esc(o.reg)} · ${esc(o.hex)}</span></li>`).join('') +
      (outputs.length > MAX ? `<li class="none">আরও ${bn(outputs.length - MAX)}টি মান (পূর্ণ প্রতিবেদন দেখুন)</li>` : '')
    : '<li class="none">প্রোগ্রামটি কিছু দেখায়নি। কোনো সাময়িকের মান দেখাতে <code>প্রদর্শন সাময়িক-১</code> যোগ করুন।</li>';

  const regItems = registers.map((r) => {
    const value = parseInt(r.hex.replace(/^০ষ/, '').replace(/[০-৯ক-চ]/g, (d) => AKKHAR_NIBBLES.indexOf(d).toString(16)), 16);
    const set = value !== 0;
    return `<div class="reg${set ? ' set' : ''}"><span class="n">সাময়িক-${esc(r.reg)}</span><span class="h">${esc(r.hex)}</span>${set ? `<span class="d">= ${bn(value)}</span>` : ''}</div>`;
  }).join('');

  return `<!doctype html>
<html lang="bn" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="generator" content="nirdeshika-sdk ${esc(version)}">
<title>সিমুলেশন ফলাফল · ${esc(fileName)} · নির্দেশিকা-১৬</title>
<style>${fonts()}${CSS}</style>
</head>
<body>
<header><div class="container bar">
  <a class="brand" href="https://akkharlabs.com" target="_blank" rel="noopener">${logo()}<span class="names"><span class="primary">অক্ষর ল্যাবস</span><span class="secondary" lang="en">Akkhar Labs</span></span></a>
  <span class="tool">নির্দেশিকা-১৬ SDK${version ? ` ${esc(bn(version))}` : ''}</span>
</div></header>
<main class="container">
  <h1>সিমুলেশন ফলাফল</h1>
  <p class="file">${esc(fileName)} · <span class="meta">${stamp}</span></p>
  ${status}
  <section class="block">
    <h2 class="label">আউটপুট <span lang="en">Output</span></h2>
    <ol class="outputs">${outputItems}</ol>
  </section>
  <section class="block">
    <h2 class="label">প্রোগ্রাম <span lang="en">Program</span></h2>
    <pre class="code">${codeBlock(source)}</pre>
  </section>
  ${listing(source, binary)}
  ${regItems ? `<section class="block">
    <h2 class="label">সাময়িকের চূড়ান্ত অবস্থা <span lang="en">Final registers</span></h2>
    <div class="regs">${regItems}</div>
  </section>` : ''}
  <details>
    <summary>শিমুর পূর্ণ প্রতিবেদন (সিমুলেটর_ফলাফল.txt)</summary>
    <pre>${esc(report)}</pre>
  </details>
</main>
<footer><div class="container">
  <p>বয়ন অ্যাসেম্বলার ও শিমু সিমুলেটর দিয়ে চালানো হয়েছে · <a href="https://akkharlabs.com/projects/nirdeshika-16/" target="_blank" rel="noopener">নির্দেশিকা-১৬</a></p>
  <p lang="en">Made by Akkhar Labs · <a href="https://github.com/akkhar-labs" target="_blank" rel="noopener">github.com/akkhar-labs</a></p>
</div></footer>
</body>
</html>
`;
}

module.exports = { renderHtml, parseReport, fonts, logo, esc, bn, instructionLines };
