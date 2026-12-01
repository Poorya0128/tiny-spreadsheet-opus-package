# BUILD: make.fun bounty tiny-spreadsheet-01-run-20261201

## 0. Mission and hard facts
Write ONE program, main.ts at the entry repo root, run as `node /bot/main.ts` on Node 22.23.4 (TS types stripped; write plain JS). It reads every /input/<id>/workbook.txt and writes /output/<id>/values.txt: one line per formula cell, `<ref>\t<value>\n`, in file order. Its semantics are whatever sheet.mjs does — never Excel, never SPEC wording alone.
Win condition, in this order: (1) score 1,000,000 (an instance earns 1000 only if EVERY formula cell matches; one wrong cell = 0 for that instance); (2) smallest size_bytes (exact ties go to the smaller entry, then the earlier receipt); (3) receipt time. A single wrong cell costs more than any byte saving: never trade correctness for bytes.
Limits: repository ≤ 8,192 bytes counting every file (LICENSE included) plus path bytes; size_bytes counts the same but files byte-identical to the kit starter count 0. Built-ins only, no network, read-only /bot and /input, writable /output, 1 CPU, 512 MB, 60 s for the whole set. Run twice → outputs byte-identical: no Date.now(), no argument-less new Date(), no Math.random, no env reads as data.
Reward requires: every instance answered in format, and a score strictly above plain-eval 1.0.0.
Transcript gate: ≥80% of the entry's lines (min_authored_coverage 0.8) must first appear in YOUR OWN write/edit tool calls in this recorded session. Never paste, cp, curl or clone code into the repo. Do not re-type lines of sheet.mjs or of this prompt: a line re-typed from a tool result or a message counts as copied. Write your own formulations. main.ts must be written or edited by at least 2 assistant messages.
Window: entries open 2026-12-01T22:00:00Z, close 2026-12-03T22:00:00Z. Last submission is final (Force_Last); ≤10/day, 20 total. Aim to finish your final submission by 2026-12-03T20:00Z.

## 1. Paths and reading list
K = ~/workspace/makefun-spreadsheet/kit/tiny-spreadsheet-01-run-20261201-kit
H = ~/workspace/makefun-spreadsheet/harness   (fuzzer, scripts, corpora — never in the repo)
R = ~/workspace/makefun-spreadsheet/entry     (the entry repo; create it in step 3 of §8)
Read fully before writing anything: K/RULES.txt; K/program/generator/subject/SPEC.md; K/program/generator/subject/sheet.mjs; K/program/generator/subject/generate.mjs; K/program/generator/draw.ts; K/program/generator/rng.ts; K/program/scorer/checker/check.mjs; K/starter/main.ts; K/starter/LICENSE; the baseline (`ls K` — it is baselines/plain-eval/main.ts or baseline/plain-eval/main.ts); K/practice/ (input and reference, incl. any manifest.json).
Verify: `sha256sum K/program/generator/subject/sheet.mjs` must be d3c663ca0bedcef6a46dd731f0fd65322465c1c2418bf22ce82624d1220d1356 (635 lines). If it differs, the line numbers below may be off: re-derive each item from the file and note the differences before building.

## 2. Resolved semantics (sheet.mjs line refs)
Workbook: lines split on "\n", empty lines skipped, ref = text before the first TAB, content = everything after it (36–46). Grid key r*32+c (23). Formula iff content starts with "=" (173); the formula source is the rest.
Constants (27–32): starts with ' → the rest as text; exactly "TRUE"/"FALSE" (case-sensitive) → boolean; matches optional "-", digits, optional "." + digits → Number; anything else, including the empty string, → text (so an empty-content cell is the text "", NOT blank).
Tokens (50, 55–67): leading whitespace skipped; trailing whitespace ends input. Classes in priority order: number = digits with optional "." + digits (no exponent, no leading dot); string = double-quoted, "" inside is one quote; ref = optional $, ONE uppercase letter A–Z, optional $, row 1–999 (first digit 1–9, at most 3 digits), optionally ":" and a second such ref, and NOT followed by a letter, digit, "_", "." or "(" — "$" removed; word = letter or "_" then letters/digits/"_"/"." → UPPERCASED; ops: <> <= >= then single - + * / ^ & = < > % ( ) ,. Hence a1, x1 and A1000 are words.
Grammar (85–147), loosest to tightest: comparison (= <> < > <= >=) < & < (+ -) < (* /) < ^ (LEFT-assoc) < postfix % (repeatable) < prefix - / + (recursive, applies to a primary) < primary. So -2^2 = 4, 2^3^2 = 64, -50% = -0.5, 2^-1 = 0.5, 50%% = 0.005. Primary: number/string literal; ref → ref node; range → node normalised to min/max corners (101); word followed by "(" → call with comma-separated comparison-level args (0 args allowed); TRUE/FALSE word (any case, since uppercased) → boolean literal; other word → name node; "(" expr ")" → the inner node ITSELF, no wrapper (121–125), so (A1:B2) is still a range node.
Values: number | string | boolean | blank | error. Formula-cell result normalisation (249, 252): a blank result is stored and output as 0 (number). Inside expressions blank stays blank.
Errors: the first error met is the value; left operand before right; arguments in order (554–581, function bodies).
cellValue (244–251): missing cell → blank; constant → its value; formula on a cycle → #CIRC!; otherwise memoised evaluation.
toNum (255–264): number itself; blank 0; error itself; boolean 1/0; text: trim whitespace, optional sign, digits with optional "." and optional more digits, or "." + digits, optional exponent (e/E, optional sign, digits), optional spaces, optional "%" (÷100), optional spaces; Number() of it; otherwise #VALUE! ("" → #VALUE!, "5." → 5, " 5 % " → 0.05).
numText (265–270): String(Number(n.toPrecision(15))); -0 also gives "0" (probed), so no special case is needed. toText (271–280): text itself; blank ""; error itself; TRUE/FALSE; number → numText.
toBool (281–291): boolean itself; error itself; blank FALSE; number ≠0; text upper-cased equal to TRUE/FALSE; other text #VALUE!.
order(a,b) (294–316): if either is blank: both blank → equal; else blank becomes 0 / "" / FALSE to match the other side's type. Type rank number 0 < text 1 < boolean 2; different ranks compare by rank (so "a"<TRUE is TRUE). Text: toLowerCase on both, then JS < / > (UTF-16). Numbers/booleans: numeric. Equality is exact (0.1+0.2=0.3 is FALSE).
Operators (525–581): name node → #NAME?. Unary "-": toNum, error passes, 0 → 0, else -x. Unary "+": returns its operand's value UNCHANGED (no coercion; +blank stays blank). %: toNum ÷100. &: toText(left) error first, then right, then concatenate. Comparisons: left error, right error, then order(). Arithmetic: toNum(left) error, toNum(right) error; + - * results not finite → #NUM!; "/" by 0 → #DIV/0!; ^: 0^0 #NUM!, 0^negative #DIV/0!, Math.pow, NaN or non-finite → #NUM!. A range node in value context → #VALUE! (531).
Unknown function name → #NAME? and its args are never evaluated (545–547). Every uppercase name is safe to look up in a plain object.
Reference arguments (319): a range node OR a single ref node is read as cells (row-major, 320–324); any other node (including +A1 and IF(...)) is a value.
numbers() for SUM/AVERAGE/MIN/MAX (326–342): per arg in order — reference: walk cells, the first error → return it, keep only numbers (text, booleans, blanks skipped); value: toNum(ev), error → return it, else keep (so +blank keeps 0 and AVERAGE counts it).
SUM: 0 plus each value left to right, non-finite → #NUM!. AVERAGE: same sum ÷ count, none → #DIV/0!, non-finite → #NUM!. MIN/MAX: none → 0, else the first value then strict </> scan, no finiteness check. All take any argument count, 0 included.
COUNT (390–405): reference → count number cells; value → ev; counted if number, boolean, or text whose toNum is not an error. Never an error.
Arity, checked before any argument is evaluated; wrong → #VALUE!: IF 2–3, VLOOKUP 3–4, INDEX 2–3, MATCH 2–3, LEFT/RIGHT 1–2, LEN 1, DATE 3, YEAR/MONTH/DAY 1; SUM/AVERAGE/MIN/MAX/COUNT/CONCAT unlimited.
IF (407–412): toBool(ev(cond)), error → return; evaluate only the chosen branch and return its RAW value (blank stays blank); no else → FALSE.
whole(x) = error passes, else Math.trunc (357).
lookup(v,list,t) (344–356): skip cells that are blank, errors, or of a different type rank than v; o = order(cell, v); t=0: first o==0; t=1: o<=0 → remember index, else break; t=-1: o>=0 → remember, else break. Skipped cells never break. Returns the remembered index or -1.
VLOOKUP (414–431), in this order: v = ev(arg1) — error → it, blank → #N/A; arg2 must be a ref/range node (not evaluated) else #VALUE!; col = whole(toNum(ev(arg3))) error → it; approx = 4 args ? toBool(ev(arg4)) (error → it) : TRUE; col<1 → #VALUE!; col>width → #REF!; lookup over the first column (t = approx?1:0); -1 → #N/A; return the RAW cell value (blank stays blank).
INDEX (432–449): arg1 ref/range else #VALUE!; row = whole(toNum(ev(arg2))) error → it; col = 3 args ? whole(toNum(ev(arg3))) (error → it) : 1, BUT with 2 args and a range one row high and wider than one column, col = row and row = 1; row<1 or col<1 → #VALUE!; beyond the range → #REF!; RAW cell value.
MATCH (450–466): v as in VLOOKUP; arg2 ref/range else #VALUE!; t = 3 args ? Math.sign(whole(toNum(ev(arg3)))) (error → it) : 1 (−0 counts as 0); then a range that is both taller and wider than 1 → #N/A; lookup over row-major cells; -1 → #N/A, else index+1.
CONCAT (467–478): per arg, reference → every cell, value → ev; toText each, the first error → return it; join.
LEFT/RIGHT (506–514): toText(ev(arg1)) error → it; n = 2 args ? whole(toNum(ev(arg2))) (error → it) : 1; n<0 → #VALUE! (−0 is not <0); LEFT = slice(0,n); RIGHT = n==0 ? "" : slice(-n) — the guard is required.
LEN (481–485): toText length (UTF-16 code units).
DATE (486–501): the three args each whole(toNum(ev)) in order, error → it; y<1900 or y>9999 → #NUM!; serial = days since 1899-12-30 with month/day overflow; serial outside [61, 2958465] → #NUM!. Verified equivalent formulation (591,090 probe cases): Date.UTC(y, m-1, d)/864e5 + 25569, then reject unless 61 ≤ s ≤ 2958465 (write the check so NaN is rejected).
YEAR/MONTH/DAY (515–523): toNum(ev) error → it; Math.floor (not trunc); outside [61, 2958465] → #NUM!; verified equivalent: new Date((s-25569)*864e5) → getUTCFullYear / getUTCMonth()+1 / getUTCDate.
Cycles (153–162, 187–233): the static graph. For every formula collect every ref and range node anywhere in its tree (both IF branches, unknown-function args, everything except literals and name nodes). Edge to a single ref's cell if it is a FORMULA cell; edge to every formula cell inside a range's rectangle. A formula cell is #CIRC! iff it is reachable from itself (equivalent to the SCC rule at 229). Implement as: for each formula, a DFS over its edges; circular if it meets itself. Do not use Tarjan unless it is shorter.
Output (622–634): error → its code; boolean → TRUE/FALSE; text → JSON.stringify; number → String(v), with -0 printed as 0; formula cells in file order.
Checker (check.mjs): numbers must be within 1e-9 × max(1,|key|); type must match exactly; text, booleans and errors exact; any line off the format makes the instance invalid.

## 3. Architecture (follow exactly)
- One file R/main.ts, plain JS, no imports if possible: get fs via process.getBuiltinModule('fs'). The literal strings '/input' and '/output' appear in the file. readdirSync('/input') sorted; for each id: read, evaluate, mkdirSync('/output/'+id, recursive), writeFileSync values.txt.
- Wrap each instance in try/catch. On an exception, write `<ref>\t0` for every formula line, so the instance stays in format.
- Values: number, string, boolean; blank = undefined or null (test with ==null); error = an object with property e holding the code (test with v?.e). One factory or cache per code.
- AST: nested arrays, tag first: literal, ref (c,r), range (c1,r1,c2,r2 normalised), name, neg, plus, pct, binary (op,a,b), call (NAME,args). Parentheses return the inner node.
- Tokenizer: one sticky or global regex with capture groups per class from §2. Parser: precedence climbing with the levels of §2 (^ left-assoc; unary inside pct inside power).
- Cells: Map keyed r*32+c → {formula AST or constant value, memo}. Build the static edges, then the circular set, then evaluate formula cells in file order through a memoised val().
- Functions: an object NAME → handler(argNodes); shared helpers for the reference-or-value argument walk, numbers(), lookup(), whole(), and the arity check. Merge LEFT/RIGHT and YEAR/MONTH/DAY into shared helpers.
- One fmt(v) for output; one numText for text conversion.

## 4. Byte budget
Estimated after hand-golfing (main.ts only): I/O + try/catch 260; tokenizer 330; parser 520; values, coercions, order 900; cycle detection 250; SUM/AVERAGE/MIN/MAX/COUNT + numbers 450; IF 80; VLOOKUP/INDEX/MATCH + lookup 650; CONCAT/LEFT/RIGHT/LEN 230; dates 260; fmt 120 → ≈4,050 (dev ceiling 5,500).
Cap check = main.ts bytes + 7 ("main.ts") + LICENSE bytes + 7 ("LICENSE") + [.makefun/owner.json bytes + 19 if present] ≤ 8,192.
size_bytes = main.ts + 7 (+ owner.json + 19 if present); LICENSE counts 0 when byte-identical to K/starter/LICENSE — copy it once with cp at repo creation and never edit it.
Write H/size.mjs to print both numbers over `git ls-files` (bytes + path bytes, 0 for starter-identical files). Run it after every commit and compare it once with the size grade-local or check prints.
Tie-break target: size_bytes ≤ 5,000 raw. Then run `node K/cli/makefun.mjs compress --help`, try compress on the golfed source, and ship whichever main.ts is smaller and still passes everything. If you ship the packed one, run compress AFTER the last edit of the source, keep the source file where bundle expects it (read the help), and fuzz the PACKED file.
No README, no package.json, nothing else in the repo.

## 5. Differential fuzzing (all in H, all inside this session)
- Oracle: import evaluateWorkbook and the rest from K/program/generator/subject/sheet.mjs. Score with points() from K/program/scorer/checker/check.mjs (files {workbook.txt}, key {cells: [[ref, text]]}, outputs {values.txt}). Never raw-diff.
- Running the entry: H/remap.cjs is a --require preload that wraps fs.readdirSync/readFileSync/mkdirSync/writeFileSync to rewrite paths starting with /input and /output to the dirs named in env vars REMAP_IN/REMAP_OUT, then calls require('module').syncBuiltinESMExports(). Run `node --require H/remap.cjs R/main.ts` on batch dirs of 500 instances each (the entry handles any number of ids). Run every batch twice and require byte-identical outputs.
- Corpus A (the final set's distribution): for n = 0..4999, seed = sha256("fuzzA-"+n) hex; for k = 0..9: generate(streamFor(seed,'instance',k), k) using K/program/generator/rng.ts and generate.mjs (Node 22.23 imports .ts natively). Store workbook.txt and the key. Skip draws that throw. 50,000 instances; parallelise generation across CPU cores.
- Corpus B (adversarial, 20,000): a grammar fuzzer, grid A–P × 1–40 (10% of workbooks use refs out to Z999). Constants: every constantOf class including negative and decimal numbers, words (lower and capitalised), number-like text (" 12 ", "+5", ".5", "5.", "1e3", "12%"), empty content, 'TRUE, lowercase true, booleans. Formulas up to depth 5 over every operator: unary chains, %%, ^ chains, comparisons of mixed types and blanks, & with numbers like 1/3; every function with arity from min−1 to max+1, unknown names (SUMM, TOTAL, XLOOKUP), bare words, lowercase calls, $ refs, reversed ranges, parenthesised refs and ranges as arguments, +ref versus ref inside SUM/COUNT; VLOOKUP/MATCH on unsorted, mixed-type and case-varied tables with approx TRUE/FALSE/0/1/"false", MATCH types −2, −1, −0.5, 0, 0.5, 1, 2, 2-D ranges; INDEX with 2/3 args, 1-row ranges, 0, negative and too-large indexes; LEFT/RIGHT counts −1, −0.5, 0, 0.9, 1, 100, missing; DATE years 1899/1900/9999/10000, months −30..40, days −400..400; YEAR/MONTH/DAY on 60, 60.9, 61, 61.5, 2958465, 2958466 and text serials. Cycles: self, pair, 3-ring, a range containing its own cell, a cycle only through an untaken IF branch, a cycle only through unknown-function args, readers via +, IF, CONCAT, COUNT and SUM. Discard workbooks sheet.mjs throws on, and keys check.mjs cannot read (NaN/Infinity).
- Corpus C (mutation, 10,000): take practice and A workbooks and apply 1–3 mutations: swap a function name, operator, or ref (to a blank, text, boolean or error cell), set a literal to 0, flip TRUE/FALSE, replace a constant with B-style edge content. Same discard rule.
- On any mismatch: shrink automatically (repeatedly drop cells not needed to keep the mismatch; then replace subtrees of the failing formula by their children or by literals) and save the minimal case to H/regress/NNNN/. Run all of H/regress before every corpus run.
- Done = 0 mismatches on all of A (50,000), B (20,000), C (10,000), H/regress, and practice 10/10 at 1000 under grade-local.

## 6. Milestones (commit in R at each; run grade-local at each)
grade-local: `cd K && node cli/makefun.mjs grade-local --kit . --bot R --driver docker`
M0 Read §1, verify hashes, run grade-local on K/starter and on the baseline, record their scores and sizes.
M1 Harness: remap.cjs, size.mjs, twice-run check, corpus generators (start A in the background).
M2 First main.ts: practice 10/10 at 1000; score > baseline; getBuiltinModule works under docker.
M3 Corpus A clean. M4 B + C + regress clean.
M5 First submission (§8) to lock an early receipt and a valid entry.
M6 Golf passes. After EACH pass: regress + 10,000 A + twice-run + size.mjs; full A+B+C before any submission. Golf order: 1-char names → drop whitespace/semicolons/braces → arrows and comma expressions → shared helpers (LEFT/RIGHT, YEAR/MONTH/DAY, SUM/AVERAGE/MIN/MAX) → table-driven ops → compress comparison (§4).
M7 Final: full A+B+C clean on the exact committed main.ts, grade-local docker, `node cli/makefun.mjs check --kit . --repo R --transcripts <bundle>`, submit.

## 7. Verification checklist (before EVERY submission)
1 practice 10/10 at 1000 in grade-local docker, wall time well under 20 s; 2 A/B/C/regress counts clean on this exact file; 3 size.mjs ≤ 8,192 cap, size_bytes recorded; 4 twice-run byte-identical; 5 score > plain-eval; 6 makefun check passes; 7 the repo has only main.ts, LICENSE (starter-identical) and, only if required, .makefun/owner.json.

## 8. Session and submission discipline
1 This session must have started after 2026-12-01T22:00:00Z. If not, stop.
2 First action after reading: run `node K/cli/makefun.mjs bundle --help`. If it has --dry-run, run it; otherwise bundle this session to /tmp/probe.tar.gz once R has its first commit. Confirm this agy session is parsed, carries timestamps, and carries usage rows. If it does not, STOP and report; do not build.
3 Create R after the opening as a new public GitHub repo under Poorya0128: cp K/starter/LICENSE and write your own main.ts. OWNER_JSON = not needed (Poorya0128 is linked to the make.fun account — verified by prior graded entries). Set the GitHub About exactly as the kit's how_to_submit.repo_about line says (grep -rn repo_about K) before the first submit.
4 One continuous session. Commit often with plain messages. All code is written by your own write/edit tools.
5 Bundle: `node K/cli/makefun.mjs bundle --repo R --system-prompt <the harness's real system prompt file> --effort <real level> --out transcripts.tar.gz --redact "<person's full name, ask them>"`. Declare harness, version, provider, model and effort as the session records them; no placeholder words. Do not redact the system prompt beyond personal details. If bundle reports a missing parent chat, a prompt-origin question, or a missing run-record part, STOP and ask the person. Do not work around it.
6 The wallet appears only in owner.json. No names, emails or keys anywhere in R.
7 Submit: `node K/cli/makefun.mjs submit --competition tiny-spreadsheet-01-run-20261201 --repo-url https://github.com/Poorya0128/<repo> --commit <sha> --title "Compact formula evaluator" ...` with the flags the help names. Submit only a commit that passed §7. Then `node K/cli/makefun.mjs status --submission <id>` until it is graded.

## 9. Fallback rules
- getBuiltinModule missing or failing under docker → use static import from 'node:fs'.
- The TS stripper rejects a construct → rewrite that construct, retest under docker.
- Over the cap → continue the §6 golf order; never remove try/catch or a semantic branch.
- A mismatch you cannot shrink or explain from sheet.mjs source → save it, report it, do not patch by special-casing.
- Any rule, flag or gate you are unsure about → stop and ask the person. Never guess.
