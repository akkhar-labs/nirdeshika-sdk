'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const cli = path.join(__dirname, '..', 'bin', 'nirdeshika.js');
const sum = fs.readFileSync(path.join(__dirname, '..', 'examples', 'যোগ.বয়ন'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nirdeshika test '));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: dir, timeout: 20000 });

test('demo prints 40', () => {
  const r = run('--demo');
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /৪০/);
  const report = r.stdout.match(/Result saved in: (.*)/)[1].trim();
  assert.match(fs.readFileSync(report, 'utf8'), /৪০/);
  const page = r.stdout.match(/Report page: (.*)/)[1].trim();
  const html = fs.readFileSync(page, 'utf8');
  assert.match(html, /<li><span class="v">৪০<\/span>/, 'output tile shows 40');
  assert.match(html, /সফল:/);
  assert.doesNotMatch(html, /<(link|script)\b|src="http/, 'page loads nothing from the network');
});

test('report page parses both Unicode forms of য় and ড়', () => {
  const { parseReport } = require('../lib/html-report.js');
  const one = '[আউটপুট] সা\u09ae\u09dfিক-১ এর বর্তমান মান: ৪০ (ষো\u09dcশিক: ০ষ২৮)\nসা\u09ae\u09af\u09bcিক-১: ০ষ২৮';
  const two = one.replace(/\u09df/g, '\u09af\u09bc').replace(/\u09dc/g, '\u09a1\u09bc');
  for (const text of [one, two]) {
    const r = parseReport(text);
    assert.strictEqual(r.outputs.length, 1);
    assert.strictEqual(r.outputs[0].value, '৪০');
    assert.strictEqual(r.registers.length, 1);
  }
});

for (const [name, ext] of [['single-code', '.ব\u09dfন'], ['two-code', '.ব\u09af\u09bcন']]) {
  test(`runs a file with the ${name} form of য়`, () => {
    const file = path.join(dir, `যোগ ${name}${ext}`);
    fs.writeFileSync(file, sum);
    const r = run('-c', path.basename(file));
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(fs.readFileSync(path.join(dir, 'সিমুলেটর_ফলাফল.txt'), 'utf8'), /৪০/);
    assert.ok(fs.existsSync(path.join(dir, `যোগ ${name}.ব`)));
  });
}

test('accepts files saved by Windows editors', () => {
  const windows = sum.replace(/^--.*\r?\n/, '').replace(/\r?\n/g, '\r\n');
  const files = { crlf: windows, bom: `\ufeff${windows}`, utf16: Buffer.from(`\ufeff${windows}`, 'utf16le') };
  for (const [name, data] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, `${name}.বয়ন`), data);
    const r = run('-c', `${name}.বয়ন`);
    assert.strictEqual(r.status, 0, name);
    assert.match(r.stdout, /৪০/, name);
  }
});

test('program without থামো fails instead of running forever', () => {
  fs.writeFileSync(path.join(dir, 'a.বয়ন'), 'আদান সাময়িক-১ ১৫\n');
  const r = run('-c', 'a.বয়ন');
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /থামো/);
  assert.match(fs.readFileSync(path.join(dir, 'সিমুলেটর_ফলাফল.html'), 'utf8'), /class="status fail"/);
});

test('bad input gives a clear error', () => {
  assert.match(run('-c', 'missing.বয়ন').stderr, /not found/);
  assert.match(run('-c', 'a.txt').stderr, /must end in/);
  assert.match(run('--nope').stderr, /Unknown option/);
  assert.strictEqual(run('-c', 'missing.বয়ন').status, 1);
});

test('--os writes MatrikaOS, with or without a program, loading nothing from the network', () => {
  for (const args of [['--demo', '--os', '--no-open'], ['--os', '--no-open']]) {
    const r = run(...args);
    assert.strictEqual(r.status, 0, r.stderr);
    const html = fs.readFileSync(r.stdout.match(/MatrikaOS: (.*)/)[1].trim(), 'utf8');
    assert.match(html, /মাতৃকা/);
    assert.match(html, /id="data"/);
    assert.doesNotMatch(html, /<link\b|src="http|<script src=|@import|url\(http/, 'nothing loads from the network');
  }
});

test('the MatrikaOS assembler and CPU match Boyon and Shimu', async () => {
  const { assemble, simulate } = require('../lib/index.js');
  const { parseReport } = require('../lib/html-report.js');
  const core = require('../lib/matrika-core.js');
  const programs = [
    sum,
    fs.readFileSync(path.join(__dirname, '..', 'examples', 'লুপ.বয়ন'), 'utf8'),
    'স্থানান্তর সাময়িক-২ ৭\nগুনন সাময়িক-২ ৬\nবিভাজন সাময়িক-২ ৪\nপ্রদর্শন সাময়িক-২\nথামো\n',
    'আদান সাময়িক-৩ ০ষকখ\nউভয় সাময়িক-৩ ০ষ০চ\nঅথবা সাময়িক-৩ ০ষ৩০\nবিচিত্র সাময়িক-৩ ০ষচচ\nপ্রদর্শন সাময়িক-৩\nথামো\n',
    'আদান সাময়িক-৪ ১\nবিপরীত সাময়িক-৪\nপ্রদান সাময়িক-৪ ৬০\nআদান সাময়িক-৫ ০ব১০১\nপ্রদর্শন সাময়িক-৪\nথামো\n',
    'আদান সাময়িক-১ ৫\nবিভাজন সাময়িক-১ ০\nথামো\n',
    'আদান সাময়িক-১ ২০০\nগুনন সাময়িক-১ ২০০\nগুনন সাময়িক-১ ২০০\nপ্রদর্শন সাময়িক-১\nথামো\n',
    '-- মন্তব্য\nশুরু:\nআদান সাময়িক-১ ২০ -- x\nলুপ:\nবিয়োজন সাময়িক-১ ৫\nপ্রদর্শন সাময়িক-১\nসাম্য-প্রস্থান শেষ\nপ্রস্থান লুপ\nশেষ:\nথামো',
    'আদান সাময়িক-১, ১৫\nসংযোজন সাময়িক-১, ২৫\nপ্রদর্শন সাময়িক-১\nভুলনির্দেশ সাময়িক-১ ৫\nথামো\n',
    'আদান ন-নি ৪\nআদান অ-সা ১\nআদান শ-নি ৯\nপ্রদর্শন শ-নি\nথামো',
    'আদান সাময়িক-১ 12\r\nসংযোজন সাময়িক-১ ০ষ1এ\r\nপ্রদর্শন সাময়িক-১\r\nথামো\r\n',
    'আদান সাময়িক-১ ০ষকখ\nআদান সাময়িক-২ ০ষচচ\nআদান সাময়িক-৩ ০ষগঘ\nআদান সাময়িক-৪ ০ষ১ঙ\nপ্রদর্শন সাময়িক-২\nথামো\n',
    'আদান সাময়িক-১ ১৫\n',
  ];
  for (const source of programs) {
    const boyon = await assemble(source);
    const mine = core.assemble(source);
    assert.ok(boyon.ok, source);
    assert.deepStrictEqual(Buffer.from(mine.bytes), boyon.binary, `assembler differs: ${source}`);
    const shimu = parseReport((await simulate(boyon.binary)).report);
    const m = core.createMachine(mine.bytes).runToEnd();
    assert.deepStrictEqual(Array.from(m.regs).map(core.akkharHex), shimu.registers.map((x) => x.hex), `registers differ: ${source}`);
    assert.deepStrictEqual(m.outputs.map((o) => core.toBn(o.value)), shimu.outputs.map((o) => o.value), `outputs differ: ${source}`);
    assert.strictEqual(Boolean(m.error), shimu.errors.length > 0, `error state differs: ${source}`);
  }
});

test('the editor warns about an unknown instruction that Boyon skips', () => {
  const core = require('../lib/matrika-core.js');
  const a = core.assemble('আদান সাময়িক-১ ৫\nভুলনির্দেশ সাময়িক-১ ৫\nথামো\n');
  assert.strictEqual(a.words.length, 2);
  assert.strictEqual(a.warnings.length, 1);
  assert.strictEqual(a.warnings[0].line, 2);
});

test('Boyon and MatrikaOS reject the same bad numbers, with the same messages', async () => {
  const { assemble } = require('../lib/index.js');
  const core = require('../lib/matrika-core.js');
  const bad = [
    'আদান সাময়িক-১ ১০০০\nথামো\n',
    'আদান সাময়িক-১ ০ষকছ\nথামো\n',
    'আদান সাময়িক-১ ০ব১২\nথামো\n',
    'আদান সাময়িক-১ ০ষ\nথামো\n',
    'আদান সাময়িক-১ ১ক\nথামো\n',
    'আদান সাময়িক-২০ ৫\nথামো\n',
    'প্রস্থান নাই\nথামো\n',
  ];
  for (const source of bad) {
    const boyon = await assemble(source);
    const mine = core.assemble(source);
    assert.strictEqual(boyon.ok, false, `Boyon should refuse: ${source}`);
    assert.strictEqual(mine.bytes.length, 0, `MatrikaOS should refuse: ${source}`);
    const boyonErrors = boyon.log.split('\n').filter((l) => l.startsWith('ত্রুটি:'));
    const myErrors = mine.messages.filter((l) => l.startsWith('ত্রুটি:'));
    assert.deepStrictEqual(myErrors, boyonErrors, `same messages: ${source}`);
  }
});

test('every Akkhar-Hex digit is read, none is skipped', async () => {
  const { assemble } = require('../lib/index.js');
  const digits = '০১২৩৪৫৬৭৮৯কখগঘঙচ';
  for (let i = 0; i < 16; i++) {
    const r = await assemble(`আদান সাময়িক-১ ০ষ${digits[i]}${digits[i]}\nথামো\n`);
    assert.ok(r.ok);
    assert.strictEqual(r.binary[0], i * 17, `০ষ${digits[i]}${digits[i]}`);
  }
});
