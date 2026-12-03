// Analysis only: run an entry on chosen generated instances and print each wrong cell.
// usage: node diag.mjs <entry> <A|B> <n-k> [<n-k> ...]
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { generate } from '../tiny-spreadsheet-opus-package/generate.mjs';
import { Rng, streamFor, RNG_DOMAIN } from '../tiny-spreadsheet-opus-package/rng.ts';
const [entry, corpus, ...ids] = process.argv.slice(2);
class Biased extends Rng {
  chance(p) { return this.float() < (this.float() < 0.5 ? 0.5 : p); }
  int(lo, hi) { const r = this.float(); if (hi > lo && r < 0.15) return lo; if (hi > lo && r < 0.3) return hi; return super.int(lo, hi); }
}
const dir = '/projects/sandbox/probes/diag-tmp/'; rmSync(dir, { recursive: true, force: true });
const gs = {};
for (const id of ids) {
  const [n, k] = id.split('-').map(Number);
  const seed = createHash('sha256').update(corpus + '-' + n).digest('hex');
  const rng = corpus === 'B' ? new Biased(createHash('sha256').update(RNG_DOMAIN + '\n' + seed + '\ninstance\n' + k).digest()) : streamFor(seed, 'instance', k);
  gs[id] = generate(rng, k);
  mkdirSync(dir + 'in/' + id, { recursive: true }); writeFileSync(dir + 'in/' + id + '/workbook.txt', gs[id].files['workbook.txt']);
}
mkdirSync(dir + 'out', { recursive: true });
try { execFileSync('node', ['--require', '/projects/sandbox/probes/remap.cjs', entry], { env: { ...process.env, REMAP_IN: dir + 'in', REMAP_OUT: dir + 'out' }, stdio: ['ignore', 'ignore', 'inherit'] }); } catch (e) { console.log('RUN FAILED'); }
for (const id of ids) {
  const wb = new Map(gs[id].files['workbook.txt'].split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('\t')), l.slice(l.indexOf('\t') + 1)]));
  const key = new Map(gs[id].key.cells);
  const f = dir + 'out/' + id + '/values.txt';
  const got = new Map(existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')) : []);
  for (const [ref, want] of key) {
    const g = got.get(ref);
    const ok = g === want || (Number.isFinite(+g) && Number.isFinite(+want) && g !== '' && Math.abs(+g - +want) <= 1e-9 * Math.max(1, Math.abs(+want)));
    if (!ok) {
      console.log(`${id} ${ref}  ${wb.get(ref)}  want ${want}  got ${g}`);
      for (const m of wb.get(ref).matchAll(/\$?([A-P])\$?(\d+)/g)) { const r = m[1] + m[2]; console.log(`     ${r} = ${JSON.stringify(wb.get(r) ?? null)} key ${key.get(r) ?? '-'}`); }
    }
  }
}
