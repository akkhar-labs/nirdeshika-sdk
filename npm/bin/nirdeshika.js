#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble, simulate } = require('../lib/index.js');
const { version } = require('../package.json');

const REPORT_NAME = 'সিমুলেটর_ফলাফল.txt';
const USAGE = `Usage: nirdeshika --compute <file.বয়ন>

Assemble and simulate a Bengali-language assembly program.

Commands:
  --compute, -c    Run a program and save the report next to it
  --demo           Run a built-in program that adds 15 and 25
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

async function main(args) {
  if (args.includes('--help') || args.includes('-h')) return console.log(USAGE);
  if (args.includes('--version') || args.includes('-v')) return console.log(`nirdeshika-sdk version ${version}`);

  const unknown = args.find((a) => a.startsWith('-') && !['--compute', '-c', '--demo'].includes(a));
  if (unknown) return fail(`Unknown option: ${unknown}\n\n${USAGE}`);

  if (args.includes('--demo')) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'examples', 'যোগ.বয়ন'), 'utf8');
    console.log(`Program:\n\n${source}\nReport:\n`);
    const result = await run(source);
    if (result) console.log(result.report);
    if (result && !result.ok) fail('Simulation failed.');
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

  const result = await run(fs.readFileSync(file));
  if (!result) return;

  const base = file.slice(0, -path.extname(file).length);
  const reportPath = path.join(path.dirname(file), REPORT_NAME);
  fs.writeFileSync(`${base}.ব`, result.binary);
  fs.writeFileSync(reportPath, result.report);
  console.log(result.report);
  console.log(`Result saved in: ${reportPath}`);
  if (!result.ok) fail('Simulation failed. See the report above.');
}

main(process.argv.slice(2)).catch((error) => fail(error.message));
