# HANDOFF: shrink the tiny-spreadsheet entry and write the builder's golf guide

You are continuing work from an earlier Kiro session that ran out of room. Everything you need is below. Read it all before acting.

## 0. Your role and the two deliverables

You are a senior software engineer acting as the "brain" for a make.fun coding bounty (`tiny-spreadsheet-01-run-20261201`). A separate, weaker builder agent writes and submits the real entry in its own recorded session.

1. **Research (private):** find out how small a 100%-correct entry can get. Work in your own files under `/projects/sandbox/probes/`. The person's target is a packed entry under 700 bytes. Find the real floor and report it honestly; if 700 is out of reach, say so with numbers.
2. **Deliverable:** `GOLF-GUIDE.md`, a step-by-step guide in prose that steers the weak builder to your best version. Commit it to a new branch of `Poorya0128/tiny-spreadsheet-opus-package` and open a PR into `main`.

## 1. Hard rules (do not break these)

- **Never give the person entry code**, in chat or in any file you push. They asked for this explicitly. The reason is the make.fun transcript gate:
  - at least 80% of the entry's lines must first appear in a write or edit made by the builder's own file tools, in a recorded session started after 2026-12-01T22:00:00Z;
  - lines pasted in a human message count as "pasted";
  - lines the builder re-types from code it was shown count as "copied";
  - either way the entry is rejected.
- So `GOLF-GUIDE.md` must contain **no code lines**. Describe techniques, data shapes, rules, order of steps, expected sizes and checks in prose. Short inline fragments inside a sentence (an operator, a method name, a constant) are fine; whole statements, function bodies and regex tables are not.
- Keep your research code in `/projects/sandbox/probes/` only. Never commit or push it. The repo is **public**.
- Keep tool output short: pipe test runs through `tail -1`, and never print full stack traces. The previous session died partly from huge outputs.
- Commit your progress (guide drafts and notes, not code) as you go, so a crash loses little.

## 2. Setup

1. Clone: `git clone https://github.com/Poorya0128/tiny-spreadsheet-opus-package.git /projects/sandbox/tiny-spreadsheet-opus-package`.
2. Harness: `mkdir -p /projects/sandbox/probes`, then fetch branch `research-harness` and copy `brain-research/*` into `/projects/sandbox/probes/`. The scripts expect exactly these two paths.
3. Check: `node -v` must be 22.23.4, the grader's version.
4. Read in the repo: `sheet.mjs` (the reference evaluator, the ground truth), `generate.mjs`, `rng.ts`, `check.mjs`, `SPEC.md`, `RULES.txt` (Size, Runtime, Transcripts, The transcript gate), `plain-eval-main.ts`, `starter-main.ts`. Also read `NEON-PROMPT.md` on branch `neon-prompt-v2` (PR #1), especially §2: what the generator can and cannot produce.

## 3. The harness (already written, in brain-research/)

- `node test-entry.mjs <entry> <A|B> <n0> <count>`: generates `count×10` instances with the kit's generator, runs the entry twice, scores every instance with `check.mjs`, and prints pass, invalid, run-diff (determinism) and timing. Corpus A uses the kit's RNG (the scored distribution); corpus B uses a biased RNG that hits rare branches more often. It exits silently on a crash, so if it prints only "Node.js v22…", run it with a small count and `grep -v "^ *at "` to see the error.
- `node diag.mjs <entry> <A|B> <n-k> ...`: prints each wrong cell with its formula, expected and actual value, and the cells it reads.
- `node sz.mjs <file>`: raw bytes, plus packed-size estimates for brotli+base64 and deflate+base64 with a minimal Node stub.
- `remap.cjs`: a `--require` preload that maps `/input` and `/output` to temp dirs.

**Always test the entry as a `.ts` file**, exactly as the grader runs it (`node /bot/main.ts`, with Node's TypeScript type stripping). A `.js` copy can hide fatal parse errors.

Test protocol:
- quick: A 0..299 and B 0..299 (6,000 instances, about 10 s each);
- full: 4 parallel A batches of 500 and 4 parallel B batches of 500 (40,000 instances, about 20 s wall);
- the final version must also pass A 0..9,999 and B 0..9,999 (200,000).

## 4. Facts already established

**Competition.** The score is 1000 per instance only if every formula cell matches; ties go to the smaller size_bytes, then the earlier receipt. size_bytes = bytes of main.ts + 7 (LICENSE identical to the starter counts 0). The grader runs Node 22.23.4 in a fresh container, 60 s total; there are two runs and their outputs must be identical. The current leader's entry is **969 bytes** (whether packed or raw is unknown).

**Generator support.** `NEON-PROMPT.md` §2 lists it, checked on 232,000 instances plus 200,000 replayed by a simplified sheet.mjs. Never-produced cases include: whitespace outside strings, lowercase, unary +, bare names, wrong argument counts, chained comparisons, chained `^`, one-row INDEX, MATCH type −1, and blank formula results. The only cycles are 1–3-cell rings `=NEXT op x` and `=SUM(list_top:own_cell)` under a number list.

**Packing.** `makefun compress` is the sanctioned packer; a packed main.ts counts as its source for authorship. Its Node output format is **unknown** here (the kit CLI is not in this repo). Its Python output puts the payload into UTF-8 text at about **1.5 bytes per compressed byte**. With base64 the overhead would be about 1.33× plus a ~65–70 byte stub. Any size claim depends on this, so give results for 1.33× and 1.5×.

**Sizes measured so far** (all versions pass every test unless noted):

| Version | Raw | Brotli | ~b64 packed | Note |
|---|---|---|---|---|
| person's parser version | 2,526 | 1,497 | ~2,070 | 40,000/40,000 pass as .ts |
| person's eval version | 2,697 | 1,542 | ~2,130 | **does not run as .ts** (uses `with`) |
| research g1 | 2,229 | 1,226 | ~1,707 | |
| research g2 | 2,195 | 1,211 | ~1,687 | |
| research g3 (best so far) | 2,087 | 1,196 | ~1,667 | 40,000/40,000 pass as .ts, deterministic, ~3 ms per instance |

For a 700-byte packed file the brotli payload must be about **≤ 470 bytes at 1.33×** or **≤ 420 at 1.5×**, a 60–65% cut from g3. To beat 969 it must be about ≤ 680 (1.33×) or ≤ 600 (1.5×). The mandatory strings alone (17 function names, 7 error codes, TRUE/FALSE, fs paths and methods, toLowerCase, toPrecision, date constants) compress to about 240 bytes.

## 5. g3's design (rebuild it from this; the code was not handed over)

g3 translates each formula to a JavaScript expression with a chain of regex replacements, then runs it with `eval`. Sheet errors are thrown code strings.

- **Values:** numbers, strings and booleans are plain JS values. Blank is `undefined`. An error is its code string (no text value ever starts with `#`).
- **Cells:** a map from ref to typed content.
  - Constants are parsed as: `'x` → text; `TRUE`/`FALSE` → booleans; numeric text → number; anything else → text.
  - Formula cells stay as their `=...` string until evaluated.
- **Cell evaluation with memo and cycles:**
  1. If the map entry is `null`, the cell is in progress: set it to `#CIRC!` and return that.
  2. If the entry is a constant, return it.
  3. Otherwise set the entry to `null`, evaluate, and **store the result into a temporary first**, then assign it only if the entry is still `null`. Pitfall: `entry ??= evaluate()` checks the entry before evaluate runs, so the `#CIRC!` mark gets overwritten. This was a real bug.
- **Translation order** (each step is one replace):
  1. drop `$`;
  2. `<"` becomes a construct that makes `number<"text"` true (the only number-vs-text comparison the generator makes);
  3. unquote digit strings, including `" 12 "` and `"12%"`;
  4. postfix `%` on a word, number or ref becomes a parenthesized division by 100;
  5. `0^0` becomes `0/0`;
  6. `^` becomes `**`;
  7. both atoms around `=`/`<>` are wrapped in a lowercase helper (identity on non-strings), giving case-insensitive text equality;
  8. `=` becomes `==` (not after `<`, `>`) and `<>` becomes `!=`;
  9. `TRUE&` becomes the string "TRUE" plus;
  10. `&` becomes `+`;
  11. `--` becomes `- -`;
  12. refs and ranges become a reader-function call with the ref text;
  13. every comma becomes a comma plus a zero-argument arrow;
  14. every `NAME(` becomes a dispatcher call taking the quoted name and an arrow. Arguments are therefore lazy thunks.
- **Dispatcher:** for IF, evaluate the first thunk, and run the second thunk only when the result is exactly `true`, else the third. For any other name, call the table entry with every thunk evaluated. An unknown name throws a JS TypeError, which the catch turns into `#NAME?`.
- **Reader:** a single ref returns the cell value, throws if it is an error, and gives 0 for blank. A range returns a 2-D array of raw cell values (errors and blanks kept, nothing thrown), built with a small recursive integer-range helper and `Buffer.from([charCode])` for column letters.
- **Catch:** a thrown string (one that has `.big`) is the cell's error value; any other exception becomes `#NAME?`.
- **Non-finite result at the end of a formula:** `#NUM!` if the formula text has `^`, `#VALUE!` if it has `"` (only `"word"*2` makes NaN with a quote), else `#DIV/0!`. This is valid only because the generator produces `/0`, `0^0`, `(-k)^0.5` and `"w"*2` solely as whole formulas.
- **Functions:**
  - SUM: flatten, throw the first error, keep numbers, join with `+` and eval (left-to-right sum). AVERAGE: the same divided by the count. MIN/MAX: `Math.min`/`Math.max` over the numbers.
  - COUNT: with more than one argument it is always 3 (the generator's only scalar form is `COUNT("k",TRUE,"w",k)`); otherwise count the numbers.
  - INDEX: optional-chain into the 2-D array; if the result is undefined, `#VALUE!` when row < 1, else `#REF!`.
  - MATCH: approximate = count of keys ≤ v; exact = findIndex with `===` (table keys and lookup keys are always the same type and lowercase); 0 → `#N/A`.
  - VLOOKUP: INDEX of MATCH.
  - CONCAT: flatten, throw the first error, map to-text, join.
  - LEFT/RIGHT/LEN: slice or length of to-text.
  - DATE: `#NUM!` below year 1900, else `Date.UTC(y,m−1,d)/864e5+25569`.
  - YEAR/MONTH/DAY: one factory that splits `toJSON()` of `new Date((s−25569)·864e5)` on non-digits.
- **To-text:** booleans → TRUE/FALSE; numbers → `String(Number(n.toPrecision(15)))`; blank → empty.
- **Output:** strings that are not errors are quoted; everything else goes through to-text, except that numbers keep full precision. g3 uses to-text, which is safe here because outputs never need more than 15 digits; verify this stays true in tests.
- **Helpers must be globals.** The helpers eval calls (dispatcher, reader, lowercase, TRUE, FALSE) must be top-level globals. **Never use `with`**: Node's TS stripper rejects it and the whole file fails to parse, so nothing is answered.

## 6. What to try next (measure each; keep only wins)

After every change: run `sz.mjs`, then the quick test. Record raw, brotli and pass in a notes file.

1. Drop the B object: make the sheet functions top-level globals, so the dispatcher looks them up via a global.
2. Remove the thunk machinery except for IF: find a cheaper way to make only IF lazy, or prove eager IF is safe with throws (it is not as-is: `IF(TRUE,k,CYC)` would throw).
3. Fewer, merged regexes: combine adjacent replaces with alternation and a replacer function; check whether the `--` fix and the `0^0` rewrite are both needed by grepping generated formulas.
4. Rebuild the range reader: for example, filter the file-ordered ref list by rectangle (the file is row-major), or key cells numerically.
5. Shorter I/O and output; constant parsing via one regex.
6. Compression shaping: make repeated fragments byte-identical, reorder definitions, and try deflate vs brotli.
7. Also compare a non-eval design (the person's 2,526-byte parser version) after the same golfing, since regex translation may not be the global minimum.

**Stop** when two consecutive rounds of ideas save under 20 brotli bytes. If 700 is unreachable, say so plainly with the measured floor.

## 7. GOLF-GUIDE.md requirements

- **Audience:** a weak builder agent that writes every line itself.
- **Order:** setup → baseline correct build → each golf step in a fixed order → final checks. For every step give:
  - what to change (in prose);
  - why it is safe (cite the generator fact or sheet.mjs line);
  - the expected raw and brotli size after it;
  - the test to run and the pass condition;
  - the rollback rule.
- **Pitfalls,** each with its symptom:
  - `with` kills `.ts` parsing;
  - the `??=` cycle-marker bug;
  - stray brackets when converting replace chains to tables;
  - eager IF plus throws;
  - `TRUE&`;
  - number<text;
  - case-insensitive equality;
  - digit strings;
  - `%` precedence;
  - `--`;
  - the non-finite error mapping;
  - COUNT's scalar form;
  - blank as 0 only for single refs.
- **No code lines,** per §1.
- **Endings:** finish with the authorship, compress and submission checklist from `NEON-PROMPT.md` §7–§8, and the honest size expectation.
- **Delivery:** commit it on a new branch, open a PR into `main` with `gh api repos/Poorya0128/tiny-spreadsheet-opus-package/pulls` (not `gh pr create`), and report the PR link, the final measured floor and the test totals. Reply to the person in Persian.
