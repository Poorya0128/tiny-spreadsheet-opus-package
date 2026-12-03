// Analysis only: runs an entry on generated instances (kit RNG "A" or biased "B") and scores with check.mjs.
// usage: node test-entry.mjs <entry> <A|B> <n0> <count>
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { generate } from '../tiny-spreadsheet-opus-package/generate.mjs';
import { Rng, streamFor, RNG_DOMAIN } from '../tiny-spreadsheet-opus-package/rng.ts';
import { points } from '../tiny-spreadsheet-opus-package/check.mjs';
const [entry, corpus, n0, cnt] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5]];
class Biased extends Rng {
  chance(p) { return this.float() < (this.float() < 0.5 ? 0.5 : p); }
  int(lo, hi) { const r = this.float(); if (hi > lo && r < 0.15) return lo; if (hi > lo && r < 0.3) return hi; return super.int(lo, hi); }
}
const dir = `/projects/sandbox/probes/t-${corpus}-${n0}/`;
rmSync(dir, { recursive: true, force: true });
const inst = [];
for (let n = n0; n < n0 + cnt; n++) {
  const seed = createHash('sha256').update(corpus + '-' + n).digest('hex');
  for (let k = 0; k < 10; k++) {
    const rng = corpus === 'B' ? new Biased(createHash('sha256').update(RNG_DOMAIN + '\n' + seed + '\ninstance\n' + k).digest()) : streamFor(seed, 'instance', k);
    const g = generate(rng, k); const id = n + '-' + k;
    mkdirSync(dir + 'in/' + id, { recursive: true }); writeFileSync(dir + 'in/' + id + '/workbook.txt', g.files['workbook.txt']); inst.push([id, g]);
  }
}
const run = (o) => { mkdirSync(o, { recursive: true }); const t = Date.now(); execFileSync('node', ['--require', '/projects/sandbox/probes/remap.cjs', entry], { env: { ...process.env, REMAP_IN: dir + 'in', REMAP_OUT: o }, stdio: ['ignore', 'ignore', 'pipe'] }); return Date.now() - t; };
const ms1 = run(dir + 'o1'), ms2 = run(dir + 'o2');
let pass = 0, invalid = 0, diff = 0; const fails = [];
for (const [id, g] of inst) {
  const f = dir + 'o1/' + id + '/values.txt';
  const out = existsSync(f) ? readFileSync(f, 'utf8') : '';
  if (out !== (existsSync(dir + 'o2/' + id + '/values.txt') ? readFileSync(dir + 'o2/' + id + '/values.txt', 'utf8') : '')) diff++;
  const r = points(g.files, g.key, { 'values.txt': out });
  if (!r.valid) invalid++; if (r.points === 1000) pass++; else if (fails.length < 5) fails.push(id + ': ' + r.detail);
}
console.log(corpus, n0, 'instances', inst.length, 'pass', pass, 'invalid', invalid, 'run-diff', diff, 'ms', ms1, ms2, fails.join(' | '));
rmSync(dir, { recursive: true, force: true });
