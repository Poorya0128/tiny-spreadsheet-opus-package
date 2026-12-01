// The tiny spreadsheet's instance generator: one workbook an instance, 50 to 200 cells on a grid of columns A to P and
// rows 1 to 40, written as workbook.txt (SPEC.md: one "<ref>\t<content>" line a cell, by row then column). The key is
// every formula cell's value as sheet.mjs (make.fun's evaluator, SPEC.md's semantics) computes it, in file order.
//
// Each workbook holds a lookup table at A1 (numeric keys ascending, or words), a few lists of constants, loose
// constants and formula cells over them: references and ranges (relative and absolute), arithmetic, comparison, IF,
// SUM/AVERAGE/MIN/MAX/COUNT, VLOOKUP/INDEX/MATCH, CONCAT/LEFT/RIGHT/LEN and date serials, nested up to three deep, each
// formula naming only cells made before it but placed anywhere, so file order is no evaluation order. Formula cells
// never land where a formula already looks, so no workbook changes under a formula once it is written.
//
// Instances i001 to i003 (index 0 to 2) are plain: every formula is kept only when its evaluation makes no edge event
// (sheet.mjs edges: no coercion off the plain path, no cross-type or case-folded comparison, no error), so a plain
// evaluator gets them right. Every other instance carries the edge cases a plain evaluator misses, at least one family
// of three and usually two: coercion (text to number, booleans in arithmetic, case-folded and cross-type comparison,
// numbers as 15-digit text), errors (#DIV/0!, #N/A, #REF!, #NAME?, #NUM!, and their propagation) and circular
// references (a pair, a self-reference, a cycle of three or a range that holds its own cell, plus cells reading one).

import { makeSheet, isError, refName } from './sheet.mjs';

const WIDTH = 16;
const HEIGHT = 40;
const WORDS = ['apple', 'pear', 'plum', 'fig', 'kiwi', 'lime', 'mango', 'peach', 'grape', 'melon', 'cherry', 'lemon', 'olive', 'berry', 'guava', 'papaya', 'quince', 'apricot', 'banana', 'cocoa', 'walnut', 'almond', 'hazel', 'maple'];
const ODD_NAMES = ['SUMM', 'TOTAL', 'AVG', 'LENGTH', 'CONCATENATE', 'ROUNDUP', 'XLOOKUP', 'TEXTJOIN'];
const PLAIN_INSTANCES = 3;

const keyOf = (c, r) => r * 32 + c;
const cap = (w) => w[0].toUpperCase() + w.slice(1);

/** Instance `index` of a set, drawn from its own stream. */
export function generate(rng, index) {
  const plain = index < PLAIN_INSTANCES;
  const target = rng.int(50, 200);
  const cells = new Map();
  const reserved = new Set();
  const asts = new Map();
  const pool = { num: [], text: [], bool: [], date: [], err: [], numtext: [], blank: [], cyc: [] };
  const lists = [];

  const put = (c, r, content) => {
    cells.set(keyOf(c, r), { ref: refName(c, r), c, r, content });
  };
  const taken = (c, r) => cells.has(keyOf(c, r)) || reserved.has(keyOf(c, r));
  const reserveRect = (c1, r1, c2, r2) => {
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) reserved.add(keyOf(c, r));
  };
  const freeSlot = () => {
    for (let tries = 0; tries < 4000; tries++) {
      const c = rng.int(1, WIDTH);
      const r = rng.int(1, HEIGHT);
      if (!taken(c, r)) return { c, r };
    }
    throw new Error('no free slot');
  };
  const refText = (ref) => {
    if (!rng.chance(0.15)) return ref;
    const col = ref[0];
    const row = ref.slice(1);
    return rng.pick([`$${col}$${row}`, `$${col}${row}`, `${col}$${row}`]);
  };
  const quote = (s) => '"' + s.replaceAll('"', '""') + '"';
  const word = () => {
    const w = rng.pick(WORDS);
    return plain || !rng.chance(0.25) ? w : cap(w);
  };
  const numLit = () => (rng.chance(0.6) ? String(rng.int(1, 60)) : String(rng.int(1, 999) / 10));

  // ------------------------------------------------------------ the table at A1
  const tw = rng.int(3, 4);
  const th = rng.int(6, 12);
  const numericKeys = rng.chance(0.55);
  const keys = [];
  if (numericKeys) {
    let k = rng.int(1, 30);
    for (let i = 0; i < th; i++) {
      keys.push(k);
      k += rng.int(3, 20);
    }
  } else {
    const ws = rng.shuffle([...WORDS]);
    for (let i = 0; i < th; i++) keys.push(ws[i]);
  }
  const colKinds = [];
  for (let j = 1; j < tw; j++) colKinds.push(j === 1 ? 'num' : rng.chance(0.5) ? 'num' : 'text');
  for (let i = 0; i < th; i++) {
    put(1, 1 + i, String(keys[i]));
    for (let j = 1; j < tw; j++) put(1 + j, 1 + i, colKinds[j - 1] === 'num' ? numLit() : rng.pick(WORDS));
  }
  reserveRect(1, 1, tw, th);
  const table = { c1: 1, r1: 1, c2: tw, r2: th };
  const tableText = () => (rng.chance(0.5) ? `$A$1:$${refName(tw, th).replace(/(\d+)$/, '$$$1')}` : `A1:${refName(tw, th)}`);
  const keyColText = () => `A1:A${th}`;
  const keyLit = (k) => (typeof k === 'number' ? String(k) : quote(k));

  // ------------------------------------------------------------ lists of constants (columns of 4 to 8)
  const listCount = rng.int(2, 4);
  for (let l = 0; l < listCount; l++) {
    const len = rng.int(4, 8);
    const kind = rng.chance(0.7) ? 'num' : 'text';
    let placed = null;
    for (let tries = 0; tries < 200 && placed === null; tries++) {
      const c = rng.int(tw + 2, WIDTH);
      const r = rng.int(1, HEIGHT - len);
      let ok = true;
      for (let i = -1; i <= len && ok; i++) if (r + i >= 1 && r + i <= HEIGHT && taken(c, r + i)) ok = false;
      if (ok) placed = { c, r };
    }
    if (placed === null) continue;
    const { c, r } = placed;
    const odd = !plain && rng.chance(0.5) ? rng.int(0, len - 1) : -1;
    for (let i = 0; i < len; i++) {
      if (i === odd) {
        const which = rng.int(0, 3);
        if (which === 0) put(c, r + i, kind === 'num' ? `'${rng.int(1, 40)}` : String(rng.int(1, 40)));
        else if (which === 1) put(c, r + i, rng.pick(['TRUE', 'FALSE']));
        else if (which === 2) put(c, r + i, `=${rng.int(1, 9)}/0`);
        // which 3: the slot stays blank
      } else put(c, r + i, kind === 'num' ? numLit() : rng.pick(WORDS));
    }
    reserveRect(c, r, c, r + len - 1);
    lists.push({ c, r1: r, r2: r + len - 1, kind });
  }
  const listOf = (kind) => {
    const ls = lists.filter((l) => l.kind === kind);
    return ls.length === 0 ? null : rng.pick(ls);
  };
  const listText = (l) => `${refName(l.c, l.r1)}:${refName(l.c, l.r2)}`;

  // ------------------------------------------------------------ loose constants
  const loose = rng.int(4, 12);
  for (let i = 0; i < loose; i++) {
    const { c, r } = freeSlot();
    const roll = rng.int(0, 9);
    if (roll < 5) put(c, r, numLit());
    else if (roll < 8) put(c, r, word());
    else if (roll < 9 || plain) put(c, r, rng.pick(['TRUE', 'FALSE']));
    else put(c, r, `'${rng.int(1, 99)}`);
  }
  if (!plain) {
    for (let i = rng.int(1, 2); i > 0; i--) {
      const { c, r } = freeSlot();
      put(c, r, `'${rng.int(1, 99)}`);
    }
    const b = freeSlot();
    reserved.add(keyOf(b.c, b.r));
    pool.blank.push(refName(b.c, b.r));
  }

  // ------------------------------------------------------------ evaluation and the pools
  const sheetNow = () => makeSheet([...cells.values()], asts);
  const classify = (ref, v) => {
    if (isError(v)) pool.err.push(ref);
    else if (typeof v === 'number') pool.num.push(ref);
    else if (typeof v === 'boolean') pool.bool.push(ref);
    else if (typeof v === 'string') (/^\s*-?\d+(\.\d+)?\s*$/.test(v) ? pool.numtext : pool.text).push(ref);
  };
  {
    const s = sheetNow();
    for (const x of cells.values()) {
      if (x.c <= tw && x.r <= th) continue;
      if (lists.some((l) => l.c === x.c && x.r >= l.r1 && x.r <= l.r2)) continue;
      classify(x.ref, s.valueOf(x.ref));
    }
  }
  const pick = (kind) => (pool[kind].length === 0 ? null : rng.pick(pool[kind]));

  // ------------------------------------------------------------ expressions
  const numAtom = () => {
    const ref = rng.chance(0.75) ? pick('num') : null;
    return ref === null ? numLit() : refText(ref);
  };
  const textAtom = () => {
    const ref = rng.chance(0.7) ? pick('text') : null;
    return ref === null ? quote(word()) : refText(ref);
  };
  const dateAtom = () => {
    const ref = rng.chance(0.6) ? pick('date') : null;
    return ref === null ? `DATE(${rng.int(1990, 2030)},${rng.int(1, 14)},${rng.int(1, 31)})` : refText(ref);
  };
  const tableCol = (kind) => {
    const js = colKinds.map((k, j) => [k, j + 2]).filter(([k]) => k === kind).map(([, j]) => j);
    return js.length === 0 ? null : rng.pick(js);
  };
  const lookupOf = (kind) => {
    const col = tableCol(kind);
    if (col === null) return null;
    const roll = rng.int(0, 3);
    const k = rng.pick(keys);
    if (roll === 0 || !numericKeys) {
      if (roll === 3) return `INDEX(${refName(col, 1)}:${refName(col, th)},MATCH(${keyLit(k)},${keyColText()},0))`;
      if (roll === 2) return `INDEX(${tableText()},${rng.int(1, th)},${col})`;
      return `VLOOKUP(${keyLit(k)},${tableText()},${col},FALSE)`;
    }
    const v = rng.int(keys[0], keys[th - 1] + 10);
    if (roll === 1) return `VLOOKUP(${v},${tableText()},${col}${rng.chance(0.5) ? ',TRUE' : ''})`;
    if (roll === 2) return `INDEX(${tableText()},MATCH(${v},${keyColText()}),${col})`;
    return `INDEX(${tableText()},${rng.int(1, th)},${col})`;
  };
  const numExpr = (d) => {
    if (d <= 0) return numAtom();
    switch (rng.int(0, 13)) {
      case 0:
      case 1:
        return `${numExpr(d - 1)}${rng.pick(['+', '-', '*'])}${numExpr(d - 1)}`;
      case 2:
        return `(${numExpr(d - 1)}${rng.pick(['+', '-'])}${numExpr(d - 1)})*${numAtom()}`;
      case 3:
        return `${numExpr(d - 1)}/${rng.int(2, 9)}`;
      case 4: {
        const l = listOf('num');
        return l === null ? numAtom() : `${rng.pick(['SUM', 'AVERAGE', 'MIN', 'MAX'])}(${listText(l)})`;
      }
      case 5: {
        const l = rng.chance(0.5) ? listOf('num') : null;
        return l === null ? `COUNT(${tableText()})` : `COUNT(${listText(l)})`;
      }
      case 6:
        return `IF(${boolExpr(d - 1)},${numExpr(d - 1)},${numExpr(d - 1)})`;
      case 7:
        return lookupOf('num') ?? numAtom();
      case 8:
        return `LEN(${textExpr(d - 1)})`;
      case 9:
        return `${rng.pick(['YEAR', 'MONTH', 'DAY'])}(${dateAtom()})`;
      case 10:
        return rng.chance(0.5) ? `${numAtom()}^${rng.int(2, 3)}` : `${numAtom()}%`;
      case 11: {
        const l = listOf('num');
        return l === null ? `SUM(${numAtom()},${numAtom()})` : `SUM(${listText(l)},${numAtom()})`;
      }
      case 12:
        return `-${numAtom()}`;
      default:
        return matchExpr();
    }
  };
  const matchExpr = () => (numericKeys ? `MATCH(${rng.int(keys[0], keys[th - 1] + 5)},${keyColText()})` : `MATCH(${keyLit(rng.pick(keys))},${keyColText()},0)`);
  const textExpr = (d) => {
    if (d <= 0) return textAtom();
    switch (rng.int(0, 7)) {
      case 0:
        return `CONCAT(${textExpr(d - 1)},"-",${textExpr(d - 1)})`;
      case 1:
        return `${textExpr(d - 1)}&${textAtom()}`;
      case 2:
        return `LEFT(${textExpr(d - 1)},${rng.int(1, 4)})`;
      case 3:
        return `RIGHT(${textExpr(d - 1)}${rng.chance(0.3) ? '' : ',' + rng.int(1, 4)})`;
      case 4: {
        const l = listOf('text');
        return l === null ? textAtom() : `CONCAT(${listText(l)})`;
      }
      case 5:
        return `IF(${boolExpr(d - 1)},${textExpr(d - 1)},${textAtom()})`;
      case 6:
        return lookupOf('text') ?? textAtom();
      default:
        return `${textAtom()}&${rng.int(1, 99)}`;
    }
  };
  const boolExpr = (d) => {
    const roll = rng.int(0, 4);
    if (roll === 0 && pool.bool.length > 0) return refText(pick('bool'));
    if (roll === 1) return `${textAtom()}${rng.pick(['=', '<>'])}${textAtom()}`;
    return `${numExpr(Math.max(0, d - 1))}${rng.pick(['=', '<>', '<', '>', '<=', '>='])}${numExpr(Math.max(0, d - 1))}`;
  };
  /** One formula of the drawn mix and whether its value is a date serial. */
  const anyFormula = () => {
    const roll = rng.int(0, 9);
    const d = rng.int(1, 3);
    if (roll < 5) return [numExpr(d), null];
    if (roll < 7) return [textExpr(d), null];
    if (roll < 8) return [boolExpr(d), null];
    return [rng.chance(0.5) ? `DATE(${rng.int(1990, 2030)},${rng.int(1, 14)},${rng.int(1, 31)})` : `${dateAtom()}+${rng.int(1, 400)}`, 'date'];
  };

  /** A formula cell `content` at a free slot when its value keeps the workbook's mode; the slots it names reserved. */
  const add = (content, kind = null, at = null) => {
    const { c, r } = at ?? freeSlot();
    put(c, r, '=' + content);
    const s = sheetNow();
    const ref = refName(c, r);
    const v = s.valueOf(ref);
    if (plain && (s.edges > 0 || isError(v))) {
      cells.delete(keyOf(c, r));
      return null;
    }
    reserveNames(content);
    reserved.add(keyOf(c, r));
    if (kind === 'date' && typeof v === 'number') pool.date.push(ref);
    else classify(ref, v);
    return ref;
  };
  const reserveNames = (content) => {
    for (const m of content.matchAll(/\$?([A-Z])\$?(\d+)(?::\$?([A-Z])\$?(\d+))?/g)) {
      const a = { c: m[1].charCodeAt(0) - 64, r: Number(m[2]) };
      const b = m[3] === undefined ? a : { c: m[3].charCodeAt(0) - 64, r: Number(m[4]) };
      reserveRect(Math.min(a.c, b.c), Math.min(a.r, b.r), Math.max(a.c, b.c), Math.max(a.r, b.r));
    }
  };

  // ------------------------------------------------------------ the edge families (instances past the plain ones)
  const families = [];
  if (!plain) {
    for (const f of rng.shuffle(['coercion', 'errors', 'circular'])) if (families.length === 0 || rng.chance(0.55)) families.push(f);
  }
  const edgeFormulas = [];
  if (families.includes('coercion')) {
    const forms = [
      () => `"${rng.int(1, 90)}"+${numAtom()}`,
      () => `" ${rng.int(1, 90)} "*${rng.int(2, 5)}`,
      () => `"${rng.int(1, 99)}%"*${rng.int(1, 9)}`,
      () => `TRUE+${numAtom()}`,
      () => `-"${rng.int(1, 50)}"`,
      () => `SUM("${rng.int(1, 40)}",${numAtom()})`,
      () => `COUNT("${rng.int(1, 40)}",TRUE,"${rng.pick(WORDS)}",${rng.int(1, 9)})`,
      () => {
        const w = rng.pick(WORDS);
        return `"${cap(w)}"="${w}"`;
      },
      () => `${rng.int(1, 999)}<"${rng.pick(WORDS)}"`,
      () => `CONCAT("v",${rng.int(1, 20) * 3 + 1}/${rng.pick([3, 7, 9, 11])})`,
      () => `LEN(${rng.int(1, 20) * 7 + 1}/7)`,
      () => `IF("FALSE",${rng.int(1, 9)},${rng.int(10, 19)})`,
      () => `TRUE&"${rng.pick(WORDS)}"`,
      () => `"${rng.pick(WORDS)}"*2`,
      () => (pool.numtext.length > 0 ? `${refText(pick('numtext'))}*${rng.int(2, 9)}` : `"${rng.int(1, 9)}"*3`),
      () => (pool.bool.length > 0 ? `${refText(pick('bool'))}+${rng.int(1, 9)}` : `FALSE+1`),
      () => (pool.blank.length > 0 ? `${pick('blank')}=0` : `""=0`),
      () => (pool.blank.length > 0 ? `IF(${pick('blank')},1,2)` : `IF(0,1,2)`),
    ];
    for (let i = rng.int(2, 4); i > 0; i--) edgeFormulas.push(rng.pick(forms));
  }
  if (families.includes('errors')) {
    const missing = numericKeys ? String(keys[th - 1] + rng.int(1, 9)) : quote(WORDS.find((w) => !keys.includes(w)) ?? 'zebra');
    const forms = [
      () => `${numAtom()}/0`,
      () => `${numAtom()}/(${rng.int(2, 9)}-${rng.int(2, 9)}*1+0*${rng.int(1, 9)})`,
      () => `VLOOKUP(${missing},${tableText()},2,FALSE)`,
      () => `INDEX(${tableText()},${th + rng.int(1, 3)},1)`,
      () => `VLOOKUP(${keyLit(rng.pick(keys))},${tableText()},${tw + rng.int(1, 2)},FALSE)`,
      () => `MATCH(${missing},${keyColText()},0)`,
      () => `${rng.pick(ODD_NAMES)}(${numAtom()})`,
      () => `DATE(${rng.int(1800, 1899)},${rng.int(1, 12)},${rng.int(1, 28)})`,
      () => `0^0`,
      () => `(-${rng.int(2, 9)})^0.5`,
      () => (numericKeys ? `VLOOKUP(${keys[0] - 1},${tableText()},2)` : `INDEX(${tableText()},0,1)`),
    ];
    for (let i = rng.int(2, 4); i > 0; i--) edgeFormulas.push(rng.pick(forms));
    edgeFormulas.push(() => (pool.err.length > 0 ? `${refText(pick('err'))}+1` : `1/0`));
    edgeFormulas.push(() => {
      const withError = lists.find((l) => l.kind === 'num');
      return pool.err.length > 0 ? `CONCAT(${pick('err')},"x")` : withError ? `SUM(${listText(withError)})/0` : '1/0';
    });
  }

  // ------------------------------------------------------------ the formulas
  // The circular cells come last and are counted first, so the workbook ends at its drawn size: each cycle's cells
  // (a pair 2, a self-reference 1, a cycle of three 3, a range holding its own cell 1, or 2 when no list has room
  // under it: a reader more then) and the cells that read one.
  const cycles = families.includes('circular') ? rng.shuffle(['pair', 'self', 'three', 'range']).slice(0, rng.int(1, 2)) : [];
  const readers = cycles.length > 0 ? rng.int(1, 3) : 0;
  const lastCells = cycles.reduce((n, k) => n + (k === 'pair' || k === 'range' ? 2 : k === 'self' ? 1 : 3), readers);
  const goal = Math.max(target - lastCells, cells.size + 15);
  const edgeFrom = cells.size + Math.floor((goal - cells.size) / 4);
  const edgeAt = edgeFormulas.map(() => rng.int(edgeFrom, Math.max(edgeFrom, goal - edgeFormulas.length))).sort((x, y) => x - y);
  let edgeNext = 0;
  for (let attempts = 0; cells.size < goal && attempts < 40 * goal; attempts++) {
    if (edgeNext < edgeFormulas.length && cells.size >= edgeAt[edgeNext]) {
      add(edgeFormulas[edgeNext++]());
      continue;
    }
    const [f, kind] = anyFormula();
    add(f, kind);
  }
  while (edgeNext < edgeFormulas.length) add(edgeFormulas[edgeNext++]());

  // ------------------------------------------------------------ circular references, last, so nothing else reads them
  let extraReaders = 0;
  for (const kind of cycles) {
    if (kind === 'range') {
      const l = lists.find((x) => x.kind === 'num' && x.r2 < HEIGHT && !taken(x.c, x.r2 + 1));
      if (l !== undefined) {
        const ref = refName(l.c, l.r2 + 1);
        put(l.c, l.r2 + 1, `=SUM(${refName(l.c, l.r1)}:${ref})`);
        reserved.add(keyOf(l.c, l.r2 + 1));
        pool.cyc.push(ref);
        extraReaders++;
        continue;
      }
    }
    const n = kind === 'pair' || kind === 'range' ? 2 : kind === 'self' ? 1 : 3;
    const slots = [];
    for (let i = 0; i < n; i++) {
      const sl = freeSlot();
      reserved.add(keyOf(sl.c, sl.r));
      slots.push(sl);
    }
    const refs = slots.map((sl) => refName(sl.c, sl.r));
    slots.forEach((sl, i) => {
      const op = rng.pick(['+', '*', '-']);
      put(sl.c, sl.r, `=${refs[(i + 1) % n]}${op}${rng.chance(0.5) ? numAtom() : rng.int(1, 9)}`);
    });
    pool.cyc.push(...refs);
  }
  for (let i = 0; i < readers + extraReaders; i++) {
    const cyc = rng.pick(pool.cyc);
    const { c, r } = freeSlot();
    const roll = rng.int(0, 2);
    put(c, r, roll === 0 ? `=${cyc}+${rng.int(1, 9)}` : roll === 1 ? `=IF(TRUE,${rng.int(1, 9)},${cyc})` : `=CONCAT("c",${cyc})`);
    reserved.add(keyOf(c, r));
  }

  // ------------------------------------------------------------ the instance and its key
  const all = [...cells.values()].sort((a, b) => a.r - b.r || a.c - b.c);
  const text = all.map((x) => `${x.ref}\t${x.content}`).join('\n') + '\n';
  const final = makeSheet(all, asts);
  const values = all.filter((x) => x.content.startsWith('=')).map((x) => [x.ref, final.valueOf(x.ref)]);
  if (plain && final.edges > 0) throw new Error('a plain workbook made an edge event');
  return { files: { 'workbook.txt': text }, key: { plain, families, cells: values.map(([ref, v]) => [ref, keyValue(v)]) } };
}

/** A value as the key holds it: values.txt's text (sheet.mjs formatValue's rules). */
function keyValue(v) {
  if (isError(v)) return v.e;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === null) return '0';
  return String(v === 0 ? 0 : v);
}
