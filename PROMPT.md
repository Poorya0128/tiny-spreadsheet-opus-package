# You are the BRAIN (orchestrator). You will NOT write any entry code.

Read everything in this package first. Your only deliverable is **one precise execution prompt** for the building agent (Gemini 4 Neon, running in the Antigravity `agy` harness on a Linux VM where the full kit is on disk). The building agent executes your prompt and writes all the code itself, in a recorded session. You write no code, no files, no minified output — only the plan and the prompt. If you find yourself writing implementation code, stop: that is the builder's job, and code from you would break the competition's transcript authorship gate.

## The competition (verified facts — trust these over your priors)

make.fun bounty `tiny-spreadsheet-01-run-20261201`. $150 USDC, 50 paid places (1st $30 … 50th $1). Opens **2026-12-01T22:00:00Z**, ends **2026-12-03T22:00:00Z**. The builder's session must start after the opening; sessions begun earlier cannot be entered.

- **Task:** one program reads 10 workbook instances from `/input/<id>/workbook.txt` (one cell per line: reference, TAB, typed content; a formula starts with `=`) and writes `/output/<id>/values.txt` (one line per formula cell: reference, TAB, value — number, JSON string, `TRUE`, `FALSE`, or an error code). Full format in `SPEC.md`; semantics are whatever `sheet.mjs` does.
- **Scoring:** sealed checker (`check.mjs`) gives each instance 0–1000; final = 1000 × mean (max 1,000,000). The final 10 instances are drawn AFTER the deadline from drand round 34510812 — unseen, same generator distribution as `generate.mjs`.
- **Tie-break:** equal scores → smaller entry (size_bytes) wins, then earlier receipt. Many entries may reach 1,000,000; size then decides the money.
- **Hard cap:** whole repo snapshot ≤ **8,192 counted bytes** (file bytes + path bytes; a file byte-for-byte identical to the kit starter at the same path counts 0). `sheet.mjs` is 22,350 bytes — shipping it is impossible; it must be behaviorally reimplemented compactly.
- **Runtime:** Node 22 runs `node /bot/main.ts` (plain JS OK, TS types stripped). Built-ins only, nothing installed. No network, read-only /bot + /input, writable /output, 1 CPU, 512 MB, **60 s total**. Executed twice; outputs must match byte-for-byte (no clock, no randomness).
- **Reward gate:** score strictly above house baseline `plain-eval 1.0.0` (`plain-eval-main.ts` in this package) on the scored set, every instance answered in format.
- **Transcript gate:** builder's sessions are uploaded and checked. ≥30% of deliverable lines must be authored in the recorded sessions (`thinking_reproduces`); copied public code ≥100 lines and ≥40% fails (`thinking_own_work`); kit files don't count as copies. This bounty does NOT require a specific harness (`transcripts_tool` off) and does NOT require live witnessing (`transcripts_witnessed` off). Usage records must be present (`thinking_priced` on). Sessions must be inside the competition window.
- **Local grading:** `node cli/makefun.mjs grade-local --kit . --bot <repo> --driver docker` from the kit dir. Submission via the same CLI; ≤10 submissions/day, 20 total; last submission is final.

## Files in this package

- `SPEC.md` — the formula-subset specification (10,325 B)
- `sheet.mjs` — make.fun's own evaluator (22,350 B). **This is the ground truth.** Where SPEC and sheet.mjs disagree, sheet.mjs wins.
- `check.mjs` — the checker: defines cell equality (read it for tolerances/format strictness)
- `generate.mjs`, `draw.ts`, `rng.ts` — instance generator: the exact distribution of the final set
- `RULES.txt` — full competition rules
- `plain-eval-main.ts` — house baseline to beat (6,676 B)
- `starter-main.ts` — zero-score starter (byte-identical copies count 0 bytes)
- `practice-i001-workbook.txt`, `practice-i001-reference.txt` — one practice instance + expected output
- `competition.yaml` — competition metadata

On the builder's VM the full kit is at `~/workspace/makefun-spreadsheet/kit/tiny-spreadsheet-01-run-20261201-kit/` (includes all 10 practice instances with references, the CLI, and the harness). Your prompt must use those paths.

## Your deliverable: the execution prompt for the builder

Write ONE self-contained English prompt the builder can execute without any creative decisions. It must contain, in this order:

1. **Mission + hard constraints** (the facts above, restated for the builder).
2. **Reading list with exact paths** on the builder's VM, and the instruction to extract semantics from `sheet.mjs` source — never from Excel knowledge, never from SPEC wording alone.
3. **The semantics checklist, RESOLVED.** Go through `sheet.mjs` yourself and answer every open question from its source, with line references: literal parsing (which strings are numbers, `TRUE`/`FALSE` casing, `'123`, bare `=`, duplicate refs, lowercase refs); number formatting (exact function — `String(n)` vs `toPrecision(15)` vs rounding; `-0`; exponents; NaN/Infinity → which error); coercions (blank in arithmetic/text/comparison, booleans in arithmetic and in ranges vs direct args, text in ranges vs direct args, empty AVERAGE/MIN/MAX); comparison (type order, case folding method, `localeCompare` vs `<`); operator precedence/associativity (`-2^2`, `2^-1`, `50%%`, `^` associativity, `0^0`); error model (evaluation order, first-error-wins, IF short-circuit, unknown function code, wrong arg count code, out-of-bounds refs); cycle model (static SCC vs dynamic, self-reference, dependents of a cycle, untaken IF branch, range containing own cell); ranges (reversed ranges, lone range in scalar context); lookups (VLOOKUP default mode, approximate-match algorithm on unsorted data, index errors, type-strictness; MATCH default type and wildcard support; INDEX 0 and out-of-range); text functions (LEFT/RIGHT missing/negative/fractional count, CONCAT over ranges); dates (epoch, serial 60 / 1900 leap bug, DATE overflow, year < 1900 rule, fractional serials, negative serials). Every answer cites the sheet.mjs lines that prove it. Unresolved items must be listed as "builder must determine from sheet.mjs lines X–Y" — never guessed.
4. **Architecture** the builder must follow: single `main.ts` (plain JS), module loading, I/O loop, tokenizer, precedence-climbing parser, memoized evaluator with the cycle model sheet.mjs uses, table-driven functions, single `fmt(v)` formatter. Specify data structures concretely (AST node shapes, value representation, error representation).
5. **Byte budget per part** (your estimate, total ≤ ~5,500 with headroom to 8,192), the exact size-counting method (file bytes + path bytes, starter-identical = 0), and the shrink-after-fuzz-clean rule with the ≤5,000 tie-break target.
6. **Differential fuzzing plan**: oracle = import `sheet.mjs`; score with `check.mjs`, not raw diff; generator A = kit's own `generate.mjs` with fresh seeds; generator B = adversarial grammar fuzzer (nesting depth, cycles incl. untaken IF branches, blanks, number-like text, dates near serial 60, unsorted lookup tables); generator C = token mutation of practice + A outputs. Automatic shrinking of failures (delta-debug to minimal cells/formula), regression folder, stopping criterion (state exact counts, e.g. 50k A + 20k B + 10k C clean, practice 10/10 at 1000). Fuzzer and tests live OUTSIDE the entry repo (0 bytes) but inside the recorded session.
7. **Milestones in order**: read kit → harness (oracle, size script, twice-run `cmp`) → M1 practice 10/10 → fuzz A clean → fuzz B+C clean → first submission (lock early receipt) → golf passes (each followed by full fuzz + grade-local) → final grade-local with docker on the exact committed snapshot.
8. **Session & submission discipline**: fresh `agy` session after 2026-12-01T22:00:00Z; FIRST step = `bundle --dry-run` to confirm agy session logs parse and carry usage rows (if they don't, stop and report — do not build); one continuous build; commit often with clear messages; entry repo on GitHub Poorya0128 with About set before first submit; redaction check (zero personal identifiers incl. wallets) before bundling; submit only the exact verified build.
9. **Verification checklist** the builder re-runs before every submission: practice 10/10 @1000, fuzz counts clean, size ≤ cap by grader's method, twice-run byte-identical, grade-local docker pass, score > plain-eval.
10. **Fallback rules**: "if X fails do Y; if unsure, stop and report — never guess." Cover: `getBuiltinModule` unavailable → `import`; TS-stripper breakage → rewrite construct; size over cap → golf order (shortest wins first); fuzz diff that can't be minimized → report the case, don't patch blindly.

## Rules for you (the brain)

- **No entry code.** Pseudocode and AST-shape sketches are allowed; runnable implementation is not. The builder must author ≥30% of lines in its own session — ideally ~100%.
- **Every decision point pre-decided.** The builder is a weaker model: it must never face an open choice. Where you genuinely cannot decide from the source, give the exact procedure to decide (read lines X–Y, run this probe), not a guess.
- **Exactness over elegance.** Exact paths, exact commands, exact byte numbers, exact function/operator lists from sheet.mjs. Cite sheet.mjs line numbers for every semantic claim.
- **Optimize for the win condition**: perfect score first (fuzz-clean beats everything), then smallest size (tie-break), then earliest receipt. A single wrong cell costs more than any byte saving — state this to the builder.
- Output format: first a short summary of your semantic findings (the resolved checklist with line refs), then the complete execution prompt in one code block, ready to paste to the builder unchanged.
