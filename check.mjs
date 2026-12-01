// The tiny spreadsheet's checker. An answer is values.txt: one "<ref>\t<value>" line for every formula cell of the
// workbook, each once, in any order (SPEC.md, "Answers"): a number (JavaScript's decimal or exponent form), text as a
// JSON string, TRUE, FALSE or one of the error codes. Anything else (a line off that form, a cell named twice, a cell
// that is no formula cell, a formula cell left out) is an answer not in its stated format: invalid, 0 points.
//
// A valid answer earns 1,000 points when every formula cell's value is the key's (generator/subject/sheet.mjs, make.fun's
// evaluator): the same type, and for a number within 1e-9 of the key's magnitude (at least 1); 0 otherwise. The detail
// says how many cells were exact and names the first one that was not, never its value.

const ERRORS = new Set(['#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#N/A', '#NUM!', '#CIRC!']);
const NUMBER_RE = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const LINE_RE = /^([A-Z][1-9]\d{0,2})\t(.*)$/;

/** values.txt's text of one value, read: {t, v} (n number, s text, b boolean, e error), or null when it is none. */
function valueOf(text) {
  if (text.startsWith('"')) {
    try {
      const s = JSON.parse(text);
      return typeof s === 'string' ? { t: 's', v: s } : null;
    } catch {
      return null;
    }
  }
  if (text === 'TRUE' || text === 'FALSE') return { t: 'b', v: text === 'TRUE' };
  if (ERRORS.has(text)) return { t: 'e', v: text };
  if (NUMBER_RE.test(text)) {
    const n = Number(text);
    return Number.isFinite(n) ? { t: 'n', v: n } : null;
  }
  return null;
}

const same = (a, b) => a.t === b.t && (a.t === 'n' ? Math.abs(a.v - b.v) <= 1e-9 * Math.max(1, Math.abs(b.v)) : a.v === b.v);

/** The answer's points (scripts/releases/new-solver-home.ts's checker contract). */
export function points(files, key, outputs) {
  const want = new Map();
  for (const [ref, text] of key.cells) {
    const v = valueOf(text);
    if (v === null) throw new Error('the key holds a value that does not read: ' + ref + ' ' + text);
    want.set(ref, v);
  }
  const formulaCells = files['workbook.txt'].split('\n').filter((l) => /^[A-Z][1-9]\d{0,2}\t=/.test(l)).length;
  if (formulaCells !== want.size) throw new Error('the key names ' + want.size + ' formula cells and workbook.txt holds ' + formulaCells);

  const invalid = (detail) => ({ points: 0, valid: false, detail });
  const got = new Map();
  const lines = outputs['values.txt'].split('\n');
  if (lines.at(-1) === '') lines.pop();
  for (let i = 0; i < lines.length; i++) {
    const m = LINE_RE.exec(lines[i].endsWith('\r') ? lines[i].slice(0, -1) : lines[i]);
    if (m === null) return invalid('values.txt line ' + (i + 1) + ' is not <ref><tab><value>');
    const [, ref, text] = m;
    if (!want.has(ref)) return invalid('values.txt names ' + ref + ', which is no formula cell');
    if (got.has(ref)) return invalid('values.txt names ' + ref + ' twice');
    const v = valueOf(text);
    if (v === null) return invalid('values.txt line ' + (i + 1) + ' (' + ref + ') holds no number, JSON string, TRUE, FALSE or error code');
    got.set(ref, v);
  }
  if (got.size !== want.size) {
    const missing = [...want.keys()].find((r) => !got.has(r));
    return invalid('values.txt answers ' + got.size + ' of ' + want.size + ' formula cells (' + missing + ' is missing)');
  }
  let exact = 0;
  let first = null;
  for (const [ref, v] of want) {
    if (same(got.get(ref), v)) exact++;
    else if (first === null) first = ref;
  }
  if (exact === want.size) return { points: 1000, valid: true, detail: 'every one of ' + want.size + ' formula cells exact' };
  return { points: 0, valid: true, detail: exact + ' of ' + want.size + ' formula cells exact; the first one not is ' + first };
}
