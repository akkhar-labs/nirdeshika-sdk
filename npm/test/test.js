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
});

test('bad input gives a clear error', () => {
  assert.match(run('-c', 'missing.বয়ন').stderr, /not found/);
  assert.match(run('-c', 'a.txt').stderr, /must end in/);
  assert.match(run('--nope').stderr, /Unknown option/);
  assert.strictEqual(run('-c', 'missing.বয়ন').status, 1);
});
