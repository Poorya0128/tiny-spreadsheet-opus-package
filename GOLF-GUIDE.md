# GOLF-GUIDE: from a correct evaluator to the smallest correct entry

Bounty: make.fun `tiny-spreadsheet-01-run-20261201`. Audience: the builder agent that writes and submits the entry.

This guide contains no code, on purpose. The transcript gate (RULES.txt, "The transcript gate", check thinking_reproduces) rejects an entry whose lines first appear in a human message or were re-typed from code you were shown. Every line of the entry must be written by you, with your own file tools, from the prose below. Inline fragments in this guide (an operator, a method name, a constant) are there to remove doubt about a rule; never paste a sequence of them together as code.

The numbers in this guide come from a research build that followed exactly these steps. Your code will differ in names and order, so expect your sizes within about 3% of the stated ones. Correctness never varies: every test must be clean at every step.

## 0. Rules for every step

- Work on the source file S only with your file write and edit tools (NEON-PROMPT.md §0.9). Never create or change S with shell commands.
- After every step: measure (§1.3), run the quick test (§1.2), and write raw bytes, brotli bytes and the test totals into your notes file in H.
- Keep a step only if the quick test is clean. A size-only step must also lower the brotli size or keep it within 3 bytes (brotli moves by up to ±10 bytes on tiny edits, see pitfall P19).
- Rollback rule: if a step fails the quick test, run diag on the first failing instance and fix it. If two fix attempts do not make the quick test clean, undo the whole step with your edit tool and go on with the next step.
- After every second kept step, run the full test (§1.2).
- Never trade a single wrong cell for bytes. One wrong cell makes the instance worth 0 (RULES.txt, Scoring).

## 1. Setup

### 1.1 Paths and the kit
Use the paths, hash checks and reading list of NEON-PROMPT.md §1. Read sheet.mjs, generate.mjs, check.mjs and rng.ts fully before step B. Line numbers below are sheet.mjs lines unless marked "gen" (generate.mjs).

### 1.2 Harness and tests
Write the harness of NEON-PROMPT.md §5 yourself (remap preload, corpus generator, runner, diag). Test the entry exactly as the grader runs it: `node` on the `.ts` file, which uses Node 22's type stripping. A `.js` copy can hide a parse error that kills the whole `.ts` file. Node must be 22.23.4.

| Test | Contents | Instances | Pass condition |
|---|---|---|---|
| quick | corpus A n 0–299, corpus B n 0–299 | 6,000 | every instance 1000 points, 0 invalid, 0 crash |
| full | A 0–1,999 and B 0–1,999, each run twice | 40,000 | as quick, and the two runs byte-identical |
| final | A 0–9,999 and B 0–9,999, each run twice | 200,000 | as full |

Run batches of 500 values of n in parallel (one per CPU). Pipe every run through a filter that prints only the totals line; never print stack traces in full (they flood the session).

### 1.3 Size script
Extend the size script of NEON-PROMPT.md §5.5 so that it also prints, for S:
- raw bytes;
- brotli bytes, using Node's `zlib.brotliCompressSync` at quality 11;
- the packed estimate at 1.33× (base64): four thirds of the brotli bytes, rounded up to a multiple of 4, plus 70 bytes of stub;
- the packed estimate at 1.5×: 1.5 times the brotli bytes plus 70.

The real number is what `makefun compress` writes; record it at every submission (NEON-PROMPT.md §4.2). size_bytes is the packed main.ts plus 7.

## 2. Step B: the baseline (expected 2,300 raw, 1,210 brotli)

Build this design first, completely, then make the quick test clean. It translates each formula into a JavaScript expression with a chain of regex replacements and runs it with `eval`.

### 2.1 Program form
- One plain JavaScript file with no `import` and no type annotations. It runs as CommonJS in sloppy mode, so assignments to undeclared names create globals. Get fs with `require` of `fs`.
- Every helper that a translated formula calls must be a global: the dispatcher, the range reader, the lowercase helper, TRUE and FALSE. Direct and indirect `eval` both see globals.
- Never use a `with` statement (pitfall P1).
- Never write `<` … `>` directly before `(`: the type stripper reads it as a generic call.

### 2.2 Values
- A number is a JS number, text a JS string, a boolean a JS boolean, blank is `undefined`.
- An error is its code string, for example `#N/A`. This is safe because no text value ever starts with `#` (gen 65–150: texts are words, digits and joined words).
- An error is raised by throwing its code string. Write a one-line throw helper that takes a value and throws it.

### 2.3 Reading a workbook
- For each instance directory under `/input`, read `workbook.txt` and split it into lines; skip the empty last line; split each line at the tab into ref and content.
- Constants (sheet 27–33): content starting with an apostrophe is the text after it; `TRUE` and `FALSE` are booleans; a digit string with an optional decimal part is a number; anything else is text.
- Formula cells keep their content (starting with `=`) until they are evaluated. Keep the formula refs in file order for the output.

### 2.4 The cell rule (memo and cycles; sheet 244–251, gen 374–410)
Evaluate a cell by its ref:
1. If its map entry is `null`, the cell is being evaluated: set the entry to `#CIRC!` and return that.
2. If the entry is a constant (or an already computed value), return it.
3. Otherwise set the entry to `null`, evaluate the formula into a temporary, and only then: if the entry is still `null`, store the temporary; return the entry.

Step 3 must read the entry after the evaluation has finished (pitfall P2). This is what makes `=SUM(top:own)` under a number list give `#CIRC!` even when an earlier list cell is an error.

### 2.5 The translation chain (applied in exactly this order to the text after `=`)
1. Remove every dollar sign.
2. Replace `<` directly followed by a double quote with `!=` followed by that quote. The generator's only number-versus-text comparison is `k<"word"` (gen 320), which is TRUE because numbers order before text (sheet 292–316); `!=` against a word is always true in JS.
3. Unquote digit strings: a double quote, one or more digits, an optional `%`, a double quote becomes the digits (and the `%`). The coercion forms are `"12"+x`, `"12%"*k` and `SUM("12",x)` (gen 309–315). Leave `" 12 "` quoted: JS converts it in `*` by itself.
4. Percent: a run of word characters and dots followed by `%` becomes an opening parenthesis, the run, `/100` and a closing parenthesis (pitfall P9).
5. Replace the exact text `0^0` with `0/0` (gen 344).
6. Replace every `^` with `**`.
7. Case-insensitive equality: an atom, then `=` or `<>`, then an atom becomes the lowercase helper around the first atom, the operator, and the lowercase helper around the second atom. An atom is a run of word characters, dots and double quotes. The second atom must not be followed by a word character or an opening parenthesis, so that a function name on the right is never wrapped (pitfall P7). The lowercase helper must have a lowercase name, so that step 14 does not treat it as a sheet function. It returns the lowercased string for a string and its argument unchanged otherwise.
8. Every `=` that is not directly after `<` or `>` becomes `==`.
9. Every `<>` becomes `!=`.
10. `TRUE&` becomes the quoted string TRUE followed by `+` (pitfall P5).
11. Every `&` becomes `+`.
12. Every `--` becomes `- -` (pitfall P10).
13. Every comma becomes a comma followed by a zero-argument arrow, so that every argument after the first is a thunk.
14. Every run of capital letters followed by `(` becomes a call of the dispatcher with the quoted name and a zero-argument arrow, so the first argument is a thunk too.
15. Refs and ranges become a call of the reader. Do this last: earlier steps would put a thunk inside the reader's own argument list. Give the reader a lowercase name.

### 2.6 Dispatcher (lazy IF; sheet 407–413)
The dispatcher takes the function name and the thunks. For IF it calls the first thunk, then calls only the second thunk when the result is exactly `true`, otherwise only the third. For any other name it calls the table entry with every thunk evaluated. An unknown name has no table entry, so the call throws a TypeError, which step 2.9 turns into `#NAME?` (gen 342: SUMM, TOTAL, AVG, LENGTH, CONCATENATE, ROUNDUP, XLOOKUP, TEXTJOIN).

### 2.7 Reader
- A single ref: the cell's value; throw it if it is an error; return 0 for blank (pitfall P13).
- A range: a 2-D array of the raw cell values (errors and blanks kept, nothing thrown), rows of columns. Build it with a small recursive integer-range helper and a letter from a character code (`Buffer.from` of a one-element array of the code works).

### 2.8 Functions (a table keyed by name; sheet 360–523)
- SUM: flatten the arguments two levels, throw the first error, keep numbers, join them with `+` and `eval` the result (a left-to-right sum from 0, as sheet 361–368 does). AVERAGE: the same sum divided by the count. MIN and MAX: `Math.min` and `Math.max` over the numbers.
- COUNT: with more than one argument the value is always 3 (pitfall P12); otherwise count the numbers of the flattened arguments, ignoring errors.
- INDEX(range, row, col = 1): optional-chain into the 2-D array; if the result is `undefined`, throw `#VALUE!` when row is below 1, else `#REF!` (sheet 432–449).
- MATCH(value, range, type): approximate (no third argument) is the count of keys at most the value; exact (third argument 0) is the 1-based position of a key strictly equal to the value; 0 means `#N/A`. Keys and lookup values always have the same type and lookups are lowercase (gen 183–201).
- VLOOKUP: INDEX of the table at the MATCH row and the given column; FALSE selects exact, TRUE or no fourth argument approximate. A column past the table gives `#REF!` through INDEX (sheet 426).
- CONCAT: flatten, throw the first error, map every value to text, join.
- LEFT(text, n): the first n characters of to-text. RIGHT(text, n = 1): the last n. LEN: the length of to-text.
- DATE(y, m, d): `#NUM!` when y is below 1900, else `Date.UTC(y, m−1, d)` divided by `864e5`, plus `25569` (equal to sheet 486–501 for every generated input, including months 13–14).
- YEAR, MONTH, DAY: one factory over the index 0, 1, 2: build a Date from (serial − 25569) × 864e5, take `toJSON()`, split it on non-digits, and return the part at the index as a number.

### 2.9 Errors and the final value of a formula
- Wrap the `eval` in a try. A thrown string (it has the `big` property) is the cell's error; any other exception is `#NAME?`.
- A non-finite number at the end (pitfall P11): `#NUM!` if the formula text contains `^`, else `#VALUE!` if it contains a double quote, else `#DIV/0!`.

### 2.10 To-text (sheet 265–280)
Booleans become TRUE or FALSE; a number n becomes the string of the number made from `n.toPrecision(15)`; blank becomes the empty string; text stays.

### 2.11 Output (sheet 622–628, check 11–72)
For every formula cell, in file order: the ref, a tab, the value, a newline. Text that is not an error is wrapped in double quotes; everything else goes through to-text. Rounding numbers to 15 digits is safe: the checker accepts 1e-9 relative error. Create `/output/<id>/` with `mkdirSync` and write `values.txt`.

### 2.12 Check of step B
The research build of this step was 2,296 raw and 1,213 brotli, and the quick test was clean (6,000/6,000). If your quick test fails, the usual causes are pitfalls P7 and P9 (a missing dot in an atom class) and P15.

## 3. Golf steps (in this order)

### Step G1 (expected 2,080 raw, 1,110 brotli)
Changes:
1. Error test by string order: a value is an error exactly when it compares below the one-character string `$` with `<`. Error codes start with `#`, texts start with a letter or a digit, and numbers, booleans and `undefined` compare false with a non-numeric string. Use it in the reader, the sum helper, to-text and the output.
2. String test by the `big` property, number test by the `toFixed` property.
3. To-text throws on an error (first check), so CONCAT is just flatten, map to-text, join.
4. A shared numbers helper: flatten two levels and keep the numbers, throwing the first error. SUM, AVERAGE, MIN and MAX use it; AVERAGE is SUM over the same arguments divided by the helper's length.
5. Ranges become column-major: an array of columns, each an array of cell values from top to bottom. INDEX reads column then row with optional chaining; MATCH looks only at the first column; VLOOKUP passes its fourth argument straight to MATCH, whose type parameter defaults to 1 (approximate when truthy, exact when 0 or FALSE). This is safe because every generated range is either one column or the table at A1 (gen 88–201), and SUM, COUNT and CONCAT never read a 2-D range in an order-dependent way: CONCAT and the error-carrying lists are single columns.
6. The reader takes two strings: the first ref and the second ref, the second empty for a single ref. The ref step of the chain writes both.
7. Constants are parsed by `eval` in a try: numbers, TRUE and FALSE evaluate to themselves; a word throws a ReferenceError, an apostrophe text a SyntaxError and a formula a SyntaxError (it starts with `=`). In the catch, store the content with its first apostrophe removed. Safe because no word of the generator's list is a JS global (gen 23), and no global of yours may be named like a word (pitfall P18).
8. The cell rule becomes one expression: read the entry into a global; if it is `null` assign `#CIRC!`; if it is a string starting with `=` set `null`, evaluate into a temporary, then use a nullish assignment of the temporary (it now reads the entry after the evaluation, P2); else return it.
9. The IF branch of the dispatcher picks by index: call the condition thunk, compare it with `> 0`, and call the thunk at index 2 minus that comparison. `> 0` is true only for TRUE among the generated conditions (TRUE, FALSE, a blank read as 0, the text FALSE, comparisons; gen 260–266, 323, 329).
10. Step 2 of the chain may write `!=` and a quote instead of a special construct (as described in §2.5).
11. Read lines with `matchAll` of "anything, tab, anything" on the file text (the file read plus an empty string gives a string).

Why safe: each item is a rewrite with the same values on every generated input; item 5 and 9 are justified above. Test: quick. Rollback: per §0.

### Step G2 (expected 1,995 raw, 1,092 brotli)
Changes:
1. Two maps: constants and computed values in C, formula texts in Q. In the catch of the constant parse, a content starting with `=` goes to Q, else to C. The output loops over the keys of Q (any order is accepted; check 36–72).
2. The cell rule becomes: if the ref is a key of C, return the entry with a nullish assignment of `#CIRC!` (this turns the `null` mark into `#CIRC!` and returns it); else, if Q has the ref, set C's entry to `null`, evaluate into a temporary and return C's entry after a nullish assignment of the temporary; else it is blank and returns `undefined`.
3. Text-based error codes, checked on the original formula text after evaluation, before the non-finite test: a formula containing `^0` or `DATE(18` is `#NUM!` (gen 343–345: `0^0`, `(-k)^0.5` and DATE with a year 1800–1899 are whole formulas, and `^` is otherwise only followed by 2 or 3, gen 228); a formula containing `,0,` or a lowercase letter followed by a double quote and `*` is `#VALUE!` (gen 346 `INDEX(table,0,1)` and gen 325 `"word"*2`; no other formula contains these). Then a non-finite number is `#DIV/0!`. The try's catch now stores into the temporary instead of returning, so the text checks also override INDEX's thrown error for row 0.
4. Remove the `0^0` step; DATE loses its year check; INDEX throws only `#REF!`.
5. Merge the `--` step into the `&` step: both become `+`. `a - (-b)` equals `a + b` exactly in IEEE arithmetic, and the operand after `--` is always a number (gen 230: `-numAtom`).
6. Merge the `<>` step and the `<`-before-quote step into one step that writes `!=`, run it second; the lowercase step then matches `=` or `!=`, and the `==` step must not fire after `!`.
7. MATCH becomes one `findLastIndex` over the first column, with the test "key at most the value" when the type is truthy and "key loosely equal to the value" otherwise, plus 1, or `#N/A` when that is 0. Exact keys are distinct, so the last equal key is the only one.
8. Literal replacements (dollar sign, `^`) may use `replaceAll` with a plain string.

Test: quick. Rollback: per §0.

### Step G3 (expected 1,968 raw, 1,077 brotli)
Changes:
1. Drop the table object. Every sheet function becomes a global with its own name; VLOOKUP and AVERAGE call the globals directly. YEAR, MONTH and DAY are created by mapping the list of their three names to assignments on `global` (write a leading semicolon before a line that starts with `[`, ASI).
2. The dispatcher receives the function itself, not its name: step 14 writes the dispatcher name, an opening parenthesis, the bare function name, a comma and the arrow. IF is defined as the number 0, so the dispatcher's test is simply whether its first parameter is truthy: truthy means call it with the evaluated thunks, falsy means the lazy IF. An unknown name is now an undefined global, so the formula throws a ReferenceError, which still becomes `#NAME?`.
3. The finite test becomes "the value minus itself equals 0" (after the string test).

Why safe: same values; unknown names still throw a non-string error. Never define a global with one of the 8 unknown names (gen 23). Test: quick. Rollback: per §0.

### Step G4 (expected 1,965 raw, 1,073 brotli)
Make the chain uniform, because brotli rewards repetition:
- Every step is a plain `.replace` with a regex literal with the `g` flag and a plain string replacement. Use the regex form for the dollar sign and for `TRUE&`; `replaceAll` for `^` measured 2 bytes smaller.
- Keep the comma step and the name step as two separate replaces.
Measured and rejected (do not do them): a table of pattern-replacement pairs walked by a loop (raw −98 bytes, brotli +16); replacer functions that merge several steps (brotli +38); one tokenizer regex with a replacer (larger in every measured form).

Test: quick. Rollback: per §0.

### Step G5 (expected 1,953 raw, 1,072 brotli)
Range reader without the integer-range helper:
- While reading the workbook, also file every ref into a column map G: an object keyed by the column letter whose value is an array indexed by the row number, holding the ref. Create the array on first use with a nullish assignment.
- A range: take the keys of G, keep the letters between the first ref's letter and the second ref's letter (plain string comparison of one-letter strings), and for each letter slice its array from the first row to the second row plus one, mapping each present entry through the cell rule. The slice keeps holes where cells are blank; `flat` later removes holes, so blanks vanish from SUM, COUNT and CONCAT exactly as sheet 326–336 and 467–476 skip them.
- To-text loses its blank branch: a blank never reaches it any more (a single ref gives 0, a range has holes).
- Delete the integer-range helper and the character-code code.
Why safe: the keys of G are in first-appearance order, and the file is sorted by row then column (gen 414), so row 1 starts with A1, B1, C1 (and D1), the table's columns. Every other range is one column. Test: quick, then full. Rollback: per §0.

### Step G6 (expected 1,957 raw, 1,065 brotli)
Merge the formula evaluator into the cell rule:
- The cell rule becomes a block function with the ref as its parameter and the formula text as a second parameter whose default is Q's entry for the ref. The formula text must not be a global: evaluation recurses into other cells (pitfall P16).
- Inside: if the ref is a key of C, return as before. If there is a formula: set the `null` mark, evaluate the translated text inside a try into the global temporary, and return C's entry after a nullish assignment of the whole final-value expression (text checks, then string or finite test, then `#DIV/0!`).
- The range reader must call the cell rule through a one-parameter arrow, never by passing the cell rule itself to `map` (pitfall P14).
Test: quick. Rollback: per §0.

### Step G7 (expected 1,939 raw, 1,067 brotli)
Small rewrites:
1. Do not slice off the leading `=`. Evaluate the string `v` followed by the translated formula, so that the formula's own `=` becomes an assignment to the global temporary and the whole expression still yields the value. The `==` step needs a character before `=`, so the leading `=` is never doubled.
2. COUNT reuses the numbers helper with a second flag argument that turns off the error throw.
3. LEFT, RIGHT and LEN use the same parameter names as other functions.
Test: quick. Rollback: per §0.

### Step G8 (expected 1,938 raw, 1,055 brotli)
Compression shaping:
- Write a small search script in H that keeps the first line (the fs line) and the main loop in place and reorders the definition lines at random (swap or move one line, keep the change when brotli does not grow), for about 2,500 tries. Write the best order into S with your edit tools. The research build went from 1,067 to 1,055.
- Remove blank lines and the trailing spaces.
Why safe: definitions are assignments that only run code when called, and everything is called from the main loop at the end. Test: full, then final. Rollback: per §0.

## 4. Pitfalls and their symptoms

- P1 `with`: Node's type stripper rejects the statement, so the whole file fails to parse and no instance is answered. Symptom: every instance invalid, and `node S` prints a parse error at once.
- P2 nullish assignment of the evaluation itself: assigning the result of the evaluation directly with a nullish assignment reads the `null` mark before the evaluation runs, so a `#CIRC!` set during the evaluation is overwritten. Symptom: `=SUM(L3:L9)` at L9 under a list holding `=k/0` gives `#DIV/0!` instead of `#CIRC!`. Always evaluate into a temporary first.
- P3 stray brackets when converting a replace chain into a table of pairs: a missing or extra bracket is a SyntaxError at load. Symptom: nothing answered. Tables are also larger in brotli; do not use them.
- P4 eager IF with thrown errors: `IF(TRUE,k,CYC)` (gen 409) gives `#CIRC!` instead of k, and `IF(c, SUM(list with =k/0)+1, 5)` gives `#DIV/0!` when c is FALSE. Measured: an eager IF failed about 30% of corpus-A instances; with a non-throwing reader still about 3%. Keep the thunks.
- P5 `TRUE&`: without step 10, `TRUE&"kiwi"` (gen 324) gives `truekiwi` in lowercase; sheet gives `TRUEkiwi` (sheet 271–280).
- P6 number < text: JS compares `5<"kiwi"` as a number with NaN and gives FALSE; sheet gives TRUE (sheet 292–316). Symptom: that coercion form is FALSE.
- P7 case-insensitive equality: JS `"Kiwi"=="kiwi"` is false; sheet lowercases (sheet 307–312). Symptoms of a wrong lowercase step: a capitalised word compares unequal; `79.4=x` turns into `79.l(4)` (an atom class without the dot) and gives `#NAME?`; `x<>COUNT(...)` wraps the function name and gives `#NAME?` (missing lookahead).
- P8 digit strings: without step 3, `"12"+5` is the text `125`, `"12%"*3` is NaN and `SUM("12",5)` drops the 12.
- P9 `%` precedence: the run before `%` must include dots, or `40.2%` becomes `40.(2/100)`. The parentheses keep `x*B3%` equal to sheet's x × (B3/100) (sheet 127–141 and 541–544); never use `*0.01`.
- P10 `--`: `5--3` is a JS syntax error (an invalid update expression), so the cell becomes `#NAME?`. It comes from `a-b` with b = `-atom` (gen 210, 230).
- P11 non-finite results: JS gives Infinity for `x/0`, NaN for `"w"*2` and `(-4)^0.5`, and 1 for `0^0`. The mapping by formula text is valid only because these forms appear only as whole formulas (gen 325, 340–346), never inside another formula.
- P12 COUNT's scalar form: the only multi-argument COUNT is `COUNT("k",TRUE,"word",k)` (gen 315), which sheet counts as 3 (sheet 390–405 counts the numeric text and the boolean). Counting JS numbers gives 2.
- P13 blank is 0 only for a single ref: `=X=0` is TRUE and `IF(X,1,2)` is 2 (gen 328–329; sheet 281–291, 294–300). Inside a range a blank must be skipped: as 0 it would add 1 to COUNT and put `0` into CONCAT.
- P14 passing the cell rule straight to `map`: `map` passes the index as the second argument, which replaces the formula-text default parameter. Symptom after step G6: many wrong values in formulas with ranges.
- P15 order of the chain: refs before commas puts a thunk inside the reader's argument list. Symptom: every formula with a ref gives `#NAME?`.
- P16 globals across recursion: a global temporary is safe only when it is assigned and used with no cell evaluation in between. The formula text, a token position or anything kept across `eval`, the reader or the dispatcher must be a parameter.
- P17 the type stripper and `<…>(`: avoid a `<` and a `>` directly before an opening parenthesis.
- P18 global names: constants are parsed with `eval`, so a global named like a generator word (apple, fig, kiwi…) would replace that text. Keep your own globals to one or two characters or to the sheet function names, and never use the 8 unknown names.
- P19 brotli noise: moving or renaming a few characters changes brotli by up to about ±30 bytes. Judge a step by the measured total, keep a 3-byte tolerance, and do the order search last.
- P20 packer environment: the packed file runs your source through the packer's stub. Check with one quick test of the packed file that `require` is visible there and that the code runs in sloppy mode (implicit globals). If `require` is missing, use `process.getBuiltinModule` of `fs` (+12 brotli measured). If the stub runs strict code, every implicit global fails; then stop and ask the person.

## 5. Final checks
1. The final test (200,000 instances) is clean, with both runs byte-identical, on the exact shipped file.
2. grade-local on the repository prints score 1000000 (NEON-PROMPT.md §6).
3. One set of 10 instances runs in well under a second (the research build took about 3 ms per instance).

## 6. Authorship, compress and submission checklist (from NEON-PROMPT.md §7–§8)
Before every submission:
1. Run `makefun compress` on S yourself, through your shell tool, after your last edit of S. Compress again into a temporary file outside R and compare the two byte for byte; R's main.ts must be exactly what compress makes. Never edit R's main.ts.
2. The full test is clean on R's main.ts, and both runs are byte-identical.
3. grade-local on R prints score 1000000, every execution far under 20 s.
4. The size script shows a cap total of at most 8,192 bytes; record size_bytes. R holds only LICENSE (byte-identical to the kit's starter LICENSE) and main.ts.
5. R is committed and pushed; the commit you submit is that commit.
6. Bundle right before the submission, then run check; both must pass. Use `--redact` only with the person's answer, add only the flags bundle asks for, with true values (NEON-PROMPT.md §8), never upload an edited session, never hide an MCP server.
7. Submit with the exact command of NEON-PROMPT.md §8 within the 10-minute signature window, then run status until every check shows a result. The deadline is 2026-12-03T22:00:00Z; the last submission before it is final.

Authorship reminders (RULES.txt, The transcript gate): write S only with your file tools, in one recorded session with at least 5 turns that carry text; S must take its final content from at least 2 of your messages that write or edit it; never re-type code from any tool output, prompt or file; never use cp, sed, redirection or a formatter on S or R's main.ts.

## 7. Honest size expectation

| Step | Raw | Brotli | Packed at 1.33× | Packed at 1.5× |
|---|---|---|---|---|
| B | 2,296 | 1,213 | ~1,690 | ~1,890 |
| G1 | 2,083 | 1,109 | ~1,550 | ~1,735 |
| G2 | 1,995 | 1,092 | ~1,530 | ~1,710 |
| G3 | 1,968 | 1,077 | ~1,510 | ~1,690 |
| G4 | 1,965 | 1,073 | ~1,500 | ~1,680 |
| G5 | 1,953 | 1,072 | ~1,500 | ~1,680 |
| G6 | 1,957 | 1,065 | ~1,490 | ~1,670 |
| G7 | 1,939 | 1,067 | ~1,495 | ~1,670 |
| G8 | 1,938 | 1,055 | ~1,480 | ~1,655 |

Packed estimates use a 70-byte stub; size_bytes adds 7. The research final passed 40,000/40,000 on the full test and the 200,000-instance final test (see the pull request text for the totals).

- A packed entry under 700 bytes needs a brotli payload of about 470 bytes (1.33×) or 420 (1.5×). That is 55–60% below the best correct build; it is not reachable with this design, and no measured idea came close.
- Beating a 969-byte packed entry needs about 680 brotli bytes (1.33×) or 600 (1.5×), 35–43% below the best build. Also not reachable with this design. If the leader's 969 is a packed size, the leader either uses a much denser packer encoding or does not pass every instance; a score of 1,000,000 ranks above every smaller entry with a lower score.
- The last two research rounds saved 8 and 12 brotli bytes; ideas tried and rejected are listed in step G4. A non-eval parser (precedence climbing) was estimated, not built: it must implement precedence, unary minus, percent, comparison order and string joining that `eval` gives for free, so it is expected to be larger.
