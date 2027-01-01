/*
 * Nirdeshika-16 toolchain for the MatrikaOS browser desktop.
 *
 * A JavaScript port of the Boyon assembler and the Shimu simulator, following the
 * browser port on akkharlabs.com (src/lib/nirdeshika.ts), which is itself checked
 * byte for byte against the C tools. This SDK's tests compare it with the real
 * Boyon and Shimu (compiled to WebAssembly) on every instruction.
 *
 * One deliberate difference from the C simulator: a program must reach থামো.
 * Running off the end of the program stops with an error, as the SDK's Shimu does.
 *
 * This file runs in Node (require) and is also inlined, unchanged, into the page.
 */
(function (exportTo) {
  'use strict';

  const OPCODE_TABLE = {
    'শূণ্য': 0x0, 'স্থানান্তর': 0x1, 'আদান': 0x2, 'প্রদান': 0x3,
    'সংযোজন': 0x4, 'বিয়োজন': 0x5, 'গুনন': 0x6, 'বিভাজন': 0x7,
    'উভয়': 0x8, 'অথবা': 0x9, 'বিচিত্র': 0xa, 'বিপরীত': 0xb,
    'প্রস্থান': 0xc, 'সাম্য-প্রস্থান': 0xd, 'প্রদর্শন': 0xe, 'থামো': 0xf,
  };
  /** Boyon compares mnemonics with the precomposed য় (U+09DF). */
  const normalizeYa = (s) => s.replace(/\u09AF\u09BC/g, '\u09DF');
  const OPCODES = {};
  Object.keys(OPCODE_TABLE).forEach((k) => { OPCODES[normalizeYa(k)] = OPCODE_TABLE[k]; });
  const NAMES = {};
  Object.keys(OPCODE_TABLE).forEach((k) => { NAMES[OPCODE_TABLE[k]] = k; });

  const REGISTER_WORD = normalizeYa('সাময়িক-');
  const REG_PC = 12;
  const REG_SP = 13;
  const REG_FLAGS = 14;
  const DIGITS = '০১২৩৪৫৬৭৮৯';
  const NIBBLES = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯', 'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ'];

  /** bengali_str_to_int(): Bengali and ASCII digits, 'এ' = 14, 'ক' = 10; anything else is skipped. */
  function bengaliStrToInt(str, base) {
    let result = 0;
    for (const ch of str) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x09e6 && cp <= 0x09ef) result = result * base + (cp - 0x09e6);
      else if (ch === 'এ') result = result * base + 14;
      else if (ch === 'ক') result = result * base + 10;
      else if (ch >= '0' && ch <= '9') result = result * base + (cp - 48);
      result |= 0;
    }
    return result;
  }

  function lexer(source) {
    let cursor = 0;
    let line = 1;
    const at = (i) => source[i];
    function readWord() {
      let out = '';
      while (cursor < source.length) {
        const c = at(cursor);
        if (c === ' ' || c === '\t' || c === '\r' || c === '\n' || c === ',') break;
        out += c;
        cursor++;
      }
      return out;
    }
    return function next() {
      for (;;) {
        while (cursor < source.length && ' \t\r'.includes(at(cursor))) cursor++;
        if (at(cursor) === '-' && at(cursor + 1) === '-') {
          while (cursor < source.length && at(cursor) !== '\n') cursor++;
          continue;
        }
        break;
      }
      const tok = { type: 'ERROR', value: 0, text: '', line };
      if (cursor >= source.length) return Object.assign(tok, { type: 'EOF' });
      const c = at(cursor);
      if (c === '\n') { cursor++; line++; return Object.assign(tok, { type: 'NEWLINE' }); }
      if (c === ',') { cursor++; return Object.assign(tok, { type: 'COMMA', text: ',' }); }
      const word = normalizeYa(readWord());
      tok.text = word;
      if (word.length && word.endsWith(':')) {
        const name = word.slice(0, -1);
        if (name === '') return Object.assign(tok, { type: 'ERROR', text: ':' });
        return Object.assign(tok, { type: 'LABEL', text: name });
      }
      if (Object.prototype.hasOwnProperty.call(OPCODES, word)) return Object.assign(tok, { type: 'INSTRUCTION', value: OPCODES[word] });
      if (word.includes(REGISTER_WORD)) {
        return Object.assign(tok, { type: 'REGISTER', value: bengaliStrToInt(word.slice(word.indexOf('-') + 1), 10) });
      }
      if (word === 'ন-নি') return Object.assign(tok, { type: 'REGISTER', value: REG_PC });
      if (word === 'শ-নি') return Object.assign(tok, { type: 'REGISTER', value: REG_SP });
      if (word === 'অ-সা') return Object.assign(tok, { type: 'REGISTER', value: REG_FLAGS });
      const hex = word.indexOf('০ষ');
      if (hex >= 0) return Object.assign(tok, { type: 'NUMBER', value: bengaliStrToInt(word.slice(hex + 2), 16) });
      const bin = word.indexOf('০ব');
      if (bin >= 0) return Object.assign(tok, { type: 'NUMBER', value: bengaliStrToInt(word.slice(bin + 2), 2) });
      const first = word.codePointAt(0) || 0;
      if (first >= 0x09c0 && first <= 0x09ff) return Object.assign(tok, { type: 'NUMBER', value: bengaliStrToInt(word, 10) });
      if (word[0] >= '0' && word[0] <= '9') return Object.assign(tok, { type: 'NUMBER', value: bengaliStrToInt(word, 10) });
      if (word !== '') return Object.assign(tok, { type: 'IDENTIFIER' });
      return tok;
    };
  }

  /**
   * Assemble Bengali source, as Boyon does.
   * Returns { bytes, words, listing: [{line, word}], labels, messages, warnings }.
   * `messages` are Boyon's own; `warnings` are extra editor hints Boyon does not give.
   */
  function assemble(source) {
    source = String(source).replace(/^\uFEFF/, '');
    const messages = [];
    const labels = [];
    const find = (name) => { const l = labels.find((x) => x.name === name); return l ? l.address : -1; };

    let next = lexer(source);
    let tok = next();
    let address = 0;
    while (tok.type !== 'EOF') {
      if (tok.type === 'LABEL') {
        if (find(tok.text) >= 0 || labels.length >= 256) messages.push(`সতর্কতা: ডুপ্লিকেট লেবেল '${tok.text}' (লাইন ${toBn(tok.line)})`);
        else labels.push({ name: tok.text, address: address & 0xffff });
      } else if (tok.type === 'INSTRUCTION') {
        address += 2;
      }
      tok = next();
    }

    next = lexer(source);
    tok = next();
    const words = [];
    const listing = [];
    const warnings = [];
    let lineStart = true;
    while (tok.type !== 'EOF') {
      if (tok.type === 'INSTRUCTION') {
        const opcode = tok.value;
        const line = tok.line;
        let reg = 0;
        let val = 0;
        tok = next();
        if (tok.type === 'REGISTER') { reg = tok.value; tok = next(); }
        if (tok.type === 'COMMA') tok = next();
        if (tok.type === 'NUMBER' || tok.type === 'REGISTER') {
          val = tok.value;
          // Editor hint: the number slot is 8 bits (০ থেকে ২৫৫). Boyon keeps only the low 8 bits, silently.
          if (tok.type === 'NUMBER' && val > 0xff) {
            warnings.push({ line: tok.line, kind: 'range', given: val, used: val & 0xff,
              text: `লাইন ${toBn(tok.line)}: ${toBn(val)} সংখ্যাটি ৮ বিটে ধরে না (সর্বোচ্চ ২৫৫), তাই বয়ন এটিকে ${toBn(val & 0xff)} বানাবে এবং উত্তর ভুল হবে` });
          }
          tok = next();
        } else if (tok.type === 'IDENTIFIER') {
          const addr = find(tok.text);
          if (addr < 0) messages.push(`ত্রুটি: অজ্ঞাত লেবেল '${tok.text}' (লাইন ${toBn(tok.line)})`);
          else val = addr;
          if (addr > 0xff) warnings.push({ line: tok.line, kind: 'range', label: tok.text, given: addr, used: addr & 0xff,
            text: `লাইন ${toBn(tok.line)}: লেবেল '${tok.text}'-এর ঠিকানা ${toBn(addr)}, যা ৮ বিটে ধরে না (সর্বোচ্চ ২৫৫), তাই লাফ ভুল জায়গায় যাবে` });
          tok = next();
        }
        const word = (((opcode & 0xf) << 12) | ((reg & 0xf) << 8) | (val & 0xff)) & 0xffff;
        words.push(word);
        listing.push({ line, word });
        lineStart = false;
      } else {
        // Editor hint: Boyon silently skips a word it does not know at the start of a line.
        if (lineStart && tok.type === 'IDENTIFIER') warnings.push({ line: tok.line, text: `অজানা নির্দেশ '${tok.text}' (লাইন ${toBn(tok.line)}): বয়ন এটি বাদ দেবে` });
        lineStart = tok.type === 'NEWLINE' || tok.type === 'LABEL';
        tok = next();
      }
    }
    const bytes = new Uint8Array(words.length * 2);
    words.forEach((w, i) => { bytes[i * 2] = w & 0xff; bytes[i * 2 + 1] = (w >> 8) & 0xff; });
    return { bytes, words, listing, labels, messages, warnings };
  }

  const toBn = (n) => String(n).replace(/\d/g, (d) => DIGITS[+d]);

  /** fprint_bengali_hex(): '০ষ' + Akkhar-Hex digits without leading zeros. */
  function akkharHex(value) {
    let out = '০ষ';
    let started = false;
    [12, 8, 4, 0].forEach((s, i) => {
      const n = (value >> s) & 0xf;
      if (!started && n === 0 && i < 3) return;
      started = true;
      out += NIBBLES[n];
    });
    return out;
  }

  /** A Shimu CPU you can step. */
  function createMachine(program, limit = 100000) {
    const prog = Uint8Array.from(program);
    const m = {};
    m.reset = function reset() {
      m.ram = new Uint8Array(65536);
      m.ram.set(prog.subarray(0, 65536));
      m.regs = new Uint16Array(16);
      m.pc = 0;
      m.halted = false;
      m.steps = 0;
      m.outputs = [];
      m.error = '';
      m.lastWrite = -1;
      m.lastStore = -1;
      return m;
    };
    const rd = (a) => m.ram[a & 0xffff] | ((a & 0xffff) === 0xffff ? 0 : m.ram[(a + 1) & 0xffff] << 8);
    const setF = (bit, on) => { if (on) m.regs[REG_FLAGS] |= 1 << bit; else m.regs[REG_FLAGS] &= ~(1 << bit); };
    m.read = rd;
    m.length = prog.length;
    /** Run one instruction. Returns what happened, or null once halted. */
    m.step = function step() {
      if (m.halted) return null;
      if (m.pc >= prog.length) { m.halted = true; m.error = "'থামো' নির্দেশ পাওয়ার আগেই প্রোগ্রাম শেষ হয়ে গেছে!"; return null; }
      if (m.steps >= limit) { m.halted = true; m.error = `${toBn(limit)}টি নির্দেশের পর থামানো হয়েছে: প্রোগ্রামটি থামো পর্যন্ত পৌঁছায়নি।`; return null; }
      m.steps++;
      const at = m.pc;
      const w = rd(m.pc);
      const op = (w >> 12) & 0xf;
      const r = (w >> 8) & 0xf;
      const v = w & 0xff;
      const regs = m.regs;
      let jumped = false;
      let printed = null;
      m.lastWrite = -1;
      m.lastStore = -1;
      switch (op) {
        case 0x0: break;
        case 0x1: if (r) regs[r] = v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0x2: if (r) regs[r] = v; m.lastWrite = r; break;
        case 0x3: m.ram[v & 0xffff] = regs[r] & 0xff; m.ram[(v + 1) & 0xffff] = regs[r] >> 8; m.lastStore = v; break;
        case 0x4: if (r) regs[r] = regs[r] + v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0x5: if (r) regs[r] = regs[r] - v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0x6: { const x = regs[r] * v; if (r) regs[r] = x & 0xffff; setF(0, regs[r] === 0); setF(1, x > 0xffff); m.lastWrite = r; break; }
        case 0x7:
          if (v === 0) { m.halted = true; m.error = 'শূন্য দিয়ে ভাগ করার চেষ্টা (Division by Zero)!'; }
          else { if (r) regs[r] = Math.floor(regs[r] / v); setF(0, regs[r] === 0); m.lastWrite = r; }
          break;
        case 0x8: if (r) regs[r] &= v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0x9: if (r) regs[r] |= v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0xa: if (r) regs[r] ^= v; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0xb: if (r) regs[r] = ~regs[r]; setF(0, regs[r] === 0); m.lastWrite = r; break;
        case 0xc: m.pc = v; regs[REG_PC] = m.pc; jumped = true; break;
        case 0xd: if (regs[REG_FLAGS] & 1) { m.pc = v; regs[REG_PC] = m.pc; jumped = true; } break;
        case 0xe: printed = { reg: r, value: regs[r] }; m.outputs.push(printed); break;
        case 0xf: m.halted = true; break;
        default: break;
      }
      if (!m.halted && !jumped) { m.pc = (m.pc + 2) & 0xffff; regs[REG_PC] = m.pc; }
      return { at, w, op, r, v, printed };
    };
    m.runToEnd = function runToEnd(onStep) {
      while (!m.halted) { const s = m.step(); if (onStep && s) onStep(s); }
      return m;
    };
    return m.reset();
  }

  const api = { assemble, createMachine, akkharHex, toBn, NAMES, OPCODES, NIBBLES, REG_PC, REG_SP, REG_FLAGS };
  Object.keys(api).forEach((k) => { exportTo[k] = api[k]; });
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.MatrikaCore = {}));
