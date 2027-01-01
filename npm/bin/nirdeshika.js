#!/usr/bin/env node
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { assemble, simulate, toText } = require('../lib/index.js');
const { renderHtml } = require('../lib/html-report.js');
const { renderOsHtml } = require('../lib/os-view.js');
const { version } = require('../package.json');

const REPORT_NAME = 'সিমুলেটর_ফলাফল.txt';
const HTML_NAME = 'সিমুলেটর_ফলাফল.html';
const OS_NAME = 'মাতৃকা_ওএস.html';
const USAGE = `Usage: nirdeshika --compute <file.বয়ন>

Assemble and simulate a Bengali-language assembly program.

Commands:
  --compute, -c    Run a program and save the report next to it
  --demo           Run a built-in program that adds 15 and 25
  --os             Open MatrikaOS, a desktop in your browser where you can write,
                   run and step through programs (with --demo or -c, it opens that program)
  --no-open        Do not open the report in the browser
  --help, -h       Show this help message
  --version, -v    Show version information`;

function fail(message) {
  console.error(`[ERROR] ${message}`);
  process.exitCode = 1;
}

async function run(source) {
  const assembled = await assemble(source);
  if (!assembled.ok) {
    fail(`Assembly failed.\n${assembled.log}`);
    return null;
  }
  const result = await simulate(assembled.binary);
  return { binary: assembled.binary, ...result };
}

// Windows terminals do not show Bengali reliably, so there the report is only
// shown in a text editor. When output is piped, it is always printed.
const interactive = Boolean(process.stdout.isTTY) && !process.env.CI;
const canPrintBengali = process.platform !== 'win32' || !interactive;

function openFile(file) {
  const { platform, env } = process;
  let command = 'xdg-open';
  if (platform === 'win32') command = 'explorer.exe';
  else if (platform === 'darwin') command = 'open';
  else if (!env.DISPLAY && !env.WAYLAND_DISPLAY) return;
  console.log('Opening the report in your browser...');
  const child = spawn(command, [file], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log('Could not open it automatically. Open the file yourself to see the result.'));
  child.unref();
}

// The text report is for scripts and terminals; the HTML page is for people.
function showReport(result, reportPath, open, { source, fileName, osView }) {
  fs.writeFileSync(reportPath, result.report);
  const htmlPath = path.join(path.dirname(reportPath), HTML_NAME);
  fs.writeFileSync(htmlPath, renderHtml({
    source: String(source), fileName, report: result.report, ok: result.ok, binary: result.binary, version,
  }));
  let page = htmlPath;
  if (osView) {
    page = path.join(path.dirname(reportPath), OS_NAME);
    fs.writeFileSync(page, renderOsHtml({
      source: String(source), fileName, report: result.report, ok: result.ok, binary: result.binary, version,
    }));
  }
  if (canPrintBengali) console.log(result.report);
  console.log(`Result saved in: ${reportPath}`);
  console.log(`Report page: ${htmlPath}`);
  if (osView) console.log(`MatrikaOS: ${page}`);
  if (open && interactive) openFile(page);
  if (!result.ok) fail('Simulation failed. See the report.');
}

async function main(args) {
  const open = !args.includes('--no-open');
  const osView = args.includes('--os');
  if (args.includes('--help') || args.includes('-h')) return console.log(USAGE);
  if (args.includes('--version') || args.includes('-v')) return console.log(`nirdeshika-sdk version ${version}`);

  const unknown = args.find((a) => a.startsWith('-') && !['--compute', '-c', '--demo', '--no-open', '--os'].includes(a));
  if (unknown) return fail(`Unknown option: ${unknown}\n\n${USAGE}`);

  // MatrikaOS on its own: no program to run first.
  if (osView && !args.includes('--demo') && !args.includes('--compute') && !args.includes('-c') && !args.some((a) => !a.startsWith('-'))) {
    const page = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'matrika-')), OS_NAME);
    fs.writeFileSync(page, renderOsHtml({ version }));
    console.log(`MatrikaOS: ${page}`);
    if (open && interactive) openFile(page);
    return;
  }

  if (args.includes('--demo')) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'examples', 'যোগ.বয়ন'), 'utf8');
    if (canPrintBengali) console.log(`Program:\n\n${source}\nReport:\n`);
    else console.log('Running a Bengali program that adds 15 and 25...');
    const result = await run(source);
    if (result) showReport(result, path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nirdeshika-')), REPORT_NAME), open, { source, fileName: 'যোগ.বয়ন', osView });
    return;
  }

  const files = args.filter((a) => !a.startsWith('-'));
  if (!args.includes('--compute') && !args.includes('-c')) {
    if (files.length) return fail(`The --compute (or -c) flag is required to run a program.\n\n${USAGE}`);
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }
  if (files.length !== 1) return fail(`Give one program file.\n\n${USAGE}`);

  const file = path.resolve(files[0]);
  // NFC makes both Unicode forms of য় equal.
  if (path.extname(file).normalize('NFC') !== '.বয়ন'.normalize('NFC')) {
    return fail(`The program file must end in .বয়ন: ${files[0]}`);
  }
  if (!fs.existsSync(file)) return fail(`Input file not found: ${files[0]}`);

  const bytes = fs.readFileSync(file);
  const result = await run(bytes);
  if (!result) return;

  const base = file.slice(0, -path.extname(file).length);
  fs.writeFileSync(`${base}.ব`, result.binary);
  showReport(result, path.join(path.dirname(file), REPORT_NAME), open, { source: toText(bytes), fileName: path.basename(file), osView });
}

main(process.argv.slice(2)).catch((error) => fail(error.message));
