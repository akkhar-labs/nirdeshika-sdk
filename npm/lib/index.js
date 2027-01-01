'use strict';
// Runs the real Boyon assembler and Shimu simulator, compiled to WebAssembly.
// Programs live in an in-memory file system, so this works the same on every OS.
const boyon = require('./boyon.js');
const shimu = require('./shimu.js');

const SOURCE = '/program.বয়ন';
const BINARY = '/program.ব';
const REPORT = '/সিমুলেটর_ফলাফল.txt';

async function runTool(factory, input, data, output) {
  const log = [];
  const tool = await factory({ print: (line) => log.push(line), printErr: (line) => log.push(line) });
  tool.FS.writeFile(input, data);
  const code = tool.ccall('run_tool', 'number', ['string'], [input]);
  const exists = tool.FS.analyzePath(output).exists;
  return { code, log: log.join('\n'), output: exists ? Buffer.from(tool.FS.readFile(output)) : null };
}

/** Return source as UTF-8 text. Some Windows editors save UTF-16. */
function toText(source) {
  if (typeof source === 'string') return source;
  const bytes = Buffer.from(source);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return bytes.subarray(2).toString('utf16le');
  return bytes.toString('utf8');
}

/** Assemble Bengali source code. Resolves to { ok, binary, log }. */
async function assemble(source) {
  const result = await runTool(boyon, SOURCE, toText(source), BINARY);
  return { ok: result.code === 0 && result.output !== null, binary: result.output, log: result.log };
}

/** Run an assembled program. Resolves to { ok, report, log }. */
async function simulate(binary) {
  const result = await runTool(shimu, BINARY, binary, REPORT);
  return { ok: result.code === 0, report: result.output ? result.output.toString('utf8') : '', log: result.log };
}

module.exports = { assemble, simulate, toText };
