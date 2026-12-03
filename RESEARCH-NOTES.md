# Research notes — tiny-spreadsheet size push

Machine: node v22.23.4, 8 CPU. `makefun` CLI not present in this sandbox; `brotli` CLI present; python `brotli` module absent. Node zlib has brotli (1.1.0) AND zstd (1.5.7).

Baseline rebuilt from GOLF-GUIDE §B+G1..G8 = `probes/g8.ts`: **raw 1945, brotli 1077**, quick test 6000/6000 (A 0-299 + B 0-299), 0 invalid, 0 run-diff, 0 crash. (Guide reported 1929/1054; within brotli noise + my rebuild differs slightly.)

## STEP 1 — packer density (THE decisive experiment)

All four packings were built from g8.ts and **all pass 6000/6000 as .ts** (0 invalid/diff/crash):

| method | what | brotli | loader | file (packed) | size_bytes | density* |
|---|---|---|---|---|---|---|
| (c) raw bytes in trailing block comment + self-read loader | loader reads its own file, slices past itself, brotli-decompresses, direct-evals | 1077 | **99** | **1176** | **1183** | **1.000** |
| (a123) base123 big-int in template literal | text-safe ASCII 1..127 minus CR $ \\ ` | 1077 | ~78 | 1415 | 1422 | 1.153 |
| (a93) base93 big-int in '...' string | printable ASCII (our builder's style) | 1077 | ~79 | 1474 | 1481 | 1.224 |
| (b) binary string (Latin-1, one char/byte) | UTF-8 file → bytes ≥0x80 cost 2 | 1077 | ~68 | 1694 | 1701 | 1.507 |

*density = (file − loader)/brotli, i.e. encoding blow-up of the payload.

### Conclusion of step 1 (overturns the prior session's packing assumption)
- **Method (c) has density 1.000**: the payload is stored as raw brotli bytes, no text re-encoding. Packed ≈ brotli + ~99-byte loader. This is the theoretical optimum (you must store the brotli bytes somewhere; (c) adds only the loader).
- The prior guide assumed base64/base85 (1.25–1.33×) and concluded packed ≥ ~1320 and "no prize reachable on size". **That is wrong for method (c).** RULES requires UTF-8 only for values.txt, not main.ts; raw bytes in a block comment parse fine under Node 22 TS type-stripping (verified: 6000/6000).
- Base93 (our builder's current packer) is 1.224×, i.e. ~22% blow-up + loader. That matches the user's stated ~1.22×.

### brotli targets (method c, loader ~99)
- packed < 900  → brotli ≤ **~801**
- packed < 700  → brotli ≤ **~601**
- match rank-1 (size_bytes 892) → main.ts ≤ 885 → brotli ≤ **~786**
- beat rank-50 (size_bytes 1178) → main.ts ≤ 1171 → brotli ≤ **~1072**

### Immediate consequence
The person's existing correct entry (1054 brotli) packed with method (c) = **1153 file / 1160 size_bytes**, which is already **under rank-50 (1178)** → prize-worthy *today*. My rebuild (1077) = 1176/1183, right at the edge.
If base93 is kept (1.224×): 1054 → ~1289+79 ≈ 1368 packed, NOT prize-worthy. So the packer choice is worth ~200 bytes and is the biggest single lever.

## STEP 1b — brotli ablation of g8 (brotli delta if each line removed)
Biggest pieces: `function V` (translation chain+cell rule) 286; main loop 199; YEAR/MONTH/DAY line 59; X 40; r (reader) 40; D (dispatcher) 32; N 27; INDEX 25; VLOOKUP 22; MATCH 21. The regex translation chain inside V is the dominant cost → best target for either golf or a parser rewrite.

## STEP 2 — golf floor (eval architecture)
- Order search (reorder definition lines, main loop fixed last): g8 1077 → **1054** brotli (stable 1054–1060 across seeds). `g8-ord.ts`, 6000/6000.
- This reproduces the prior session's 1054 floor. The order search is pure line-permutation of top-level definitions (all plain assignments run before the main loop) → behaviourally identical, zero correctness risk.
- Compression backends on the raw source: brotli-11 **1054** < deflateRaw-9 1167 < zstd-22 1174 < gzip-9 1185. Brotli-11 is the payload floor.
- Mandatory tokens (17 fn names + 7 error codes + I/O + toPrecision/toLowerCase/findLastIndex) compress to ~177 brotli. Evaluator logic beyond that ≈ 1054 − 177 ≈ **877 brotli**.

## STEP 3 — non-eval (precedence-climbing) parser: ruled out by measurement
Isolated standalone brotli of the two competing "cores" (the only part that differs between architectures; functions/reader/cell-rule/IO are shared):
- eval core (regex translation chain + dispatcher): raw 434, **brotli 239**.
- precedence-climbing core (single-regex tokenizer + Pratt parse to AST + tree-walk evaluator + lazy IF): raw 1176, **brotli 605** — and it STILL needs separate bin()/toNum()/toBool() operator-coercion helpers that `eval` gets free from V8.
- The parser is **≥366 brotli larger** than the chain it replaces. It moves away from the target, so it was not built (per the task's rule: if step 1/2 rules it out, don't build, give the number).

## FINAL certification (the artifact that would ship)
`pk/g8-ord-c.ts` = method-(c) pack of `g8-ord.ts` (brotli 1054 + 99-byte self-read loader).
- **200,000 / 200,000** instances exact (A 0–9,999 + B 0–9,999, each run twice), **0 invalid, 0 run-diff, 0 crash**.
- Timing: one 10-instance set in **0.136 s** single-process (grader budget 60 s on a ≥2× slower CPU → ~400× margin). Determinism verified byte-identical at 200k scale.
- Size: raw-source brotli 1054 → **file 1153 bytes / size_bytes 1160**.

## VERDICT (numbers, not assumptions)
Packed size = brotli payload + loader. With method (c), density 1.000 and loader ~99, so **packed ≈ brotli + 99**.

| build (brotli) | method (c) size_bytes | base93 size_bytes | vs leaderboard |
|---|---|---|---|
| best correct, 1054 | **1160** | ~1376 | (c) beats rank-50 (1178); base93 does not |
| hypothetical 801 | 900 | — | would need −253 brotli (24%) below floor |
| hypothetical 601 | 700 | — | below mandatory-token+logic floor |

- **packed < 900**: needs brotli ≤ ~801. Eval floor is 1054; removing the entire thunk/dispatcher machinery saved only 26 brotli (prior measurement); the parser is +366 brotli. **Not reachable at full correctness.**
- **packed < 700**: needs brotli ≤ ~601, below mandatory tokens (~177) + any real logic. **Not reachable.**
- **Prize-worthiness IS reachable now** and the single biggest lever is the PACKER, not more golf: switching Base93 (1.22×) → method (c) (1.0×) takes the SAME 1054-brotli correct build from ~1376 size_bytes (no prize) to **1160** (under rank-50 1178). ~216 bytes, ≫ any golf pass.
- Caveat (honesty): method (c)'s main.ts is a brotli blob fronted by a self-read loader. Its benefit assumes the platform credits the hand-written source for the transcript gate (user states there is precedent for raw-bytes-in-comment here). If only makefun-compress / Base93-style packing is accepted, the floor is ~1370–1460 size_bytes (no prize on size) and first place must be won on SCORE — be the earliest fully-correct (1,000,000) entry, which outranks any smaller lower-scoring entry.
