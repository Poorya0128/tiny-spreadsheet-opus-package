# BUILD: make.fun bounty tiny-spreadsheet-01-run-20261201

Read the whole prompt before your first action. Every decision is made for you here; do not improvise. If something is unclear, or a step fails in a way this prompt does not cover, stop and ask the person. Never guess. §9 lists every stop rule.

## 0. Mission and hard facts

### 0.1 The task
- Write one program, `main.ts`, at the root of a new public GitHub repository.
- The grader runs it as `node /bot/main.ts` on Node 22.23.4. Node strips TypeScript types natively (erasable syntax only), so write plain JavaScript.
- It reads every instance `/input/<id>/workbook.txt` and writes `/output/<id>/values.txt`, creating `/output/<id>/` itself.
- values.txt holds one line `<ref>\t<value>\n` per formula cell of the workbook. It must be UTF-8 text of at most 65,536 bytes.
- The value is whatever the kit's `sheet.mjs` computes. Where SPEC.md and sheet.mjs disagree, sheet.mjs wins. Never use Excel knowledge.

### 0.2 Scoring and ranking
- Each instance scores 1000 points only if every formula cell matches the key, and 0 otherwise.
- score = 1000 × the mean over the 10 instances, rounded half up. The maximum is 1,000,000.
- Ranking order:
  1. score, higher first;
  2. size_bytes, smaller first, when scores are exactly equal;
  3. the earlier receipt.
- A single wrong cell costs more than any byte saving. Never trade correctness for bytes.

### 0.3 The scored set
- The scored set is 10 instances drawn after the deadline from drand round 34510812 (emitted 2026-12-03T22:10:00Z).
- It is drawn by the kit's own generator (`generate.mjs`), which is sealed by generator_sha256. Instances k = 0, 1, 2 are "plain"; k = 3–9 carry edge cases.
- Implement exactly what generate.mjs can produce (§2). Code for anything else costs bytes and earns nothing.

### 0.4 Rewards
- Prizes total $150 over 50 places: 1st $30, 2nd $18, 3rd $12, 4th $9, 5th $6, 6th–8th $4, 9th–11th $3, 12th–26th $2, 27th–50th $1.
- A reward needs two things:
  1. every scored instance answered in format;
  2. a score strictly above make.fun's house baseline plain-eval 1.0.0. It scores about 300,000, because it passes the plain instances only.

### 0.5 Size rules (exact)
- Cap: the repository at the submitted commit may hold at most 8,192 bytes, counting every file's bytes plus its path's bytes. LICENSE counts toward the cap.
- size_bytes is the leaderboard figure and the tie-break. It is the same sum, except that a file byte-identical to the kit's starter file at the same path counts 0.
- Everything the entry runs must be in the repository. Reading code from anywhere else (environment, git history, network, unshipped files) disqualifies it.

### 0.6 Runtime rules
- Every execution runs in a fresh container: no network, read-only /bot and /input, writable /output, 1 CPU, 512 MB, 64 processes.
- The whole set must finish within 60 s of wall time. Keep each execution under 20 s on grade-local; this program needs milliseconds.
- The entry runs twice on the same set, and the two outputs must match byte for byte.
- Never read the clock, randomness, files outside /bot, /input, /output and /tmp, or the environment as a source of variation.

### 0.7 Window and submissions
- Entries open at 2026-12-01T22:00:00Z and close at 2026-12-03T22:00:00Z.
- This build session must start after the opening, and the repository must be created after it.
- You may submit at most 10 times per UTC day and 20 times in total. The most recent submission before the deadline is the final entry (Force_Last).

### 0.8 Transcript and authorship gate
- Your session log is uploaded with every submission and checked. Coverage must be at least 80% (min_authored_coverage 0.8): at least 80% of the entry's lines must first appear in a write or edit made by your own file tools in the recorded sessions.
- Code that first appears in a human message or a tool result, or that you re-typed, renamed or reformatted from code a tool result or message showed you, counts as copied.
- At most 40% of lines may be unwritten, meaning absent from the sessions or brought in by an import command such as cp, curl, git clone or unpacking.
- The kit's starter lines are excluded from the count.
- A main.ts written by `makefun compress` counts as the source it was packed from. This holds only when:
  - your own shell command runs compress on that source;
  - the run happens after the last message that adds an authored line to the source;
  - the packed file is byte for byte what compress makes.
- At least 5 of your turns must carry text. The source must take its final content from at least 2 of your messages that write or edit it.
- The session must be a log your harness recorded. A handed-over session is ranked but gets no paid place.
- Usage rows must be present.

### 0.9 What follows from the gate (do / do not)
- Write and edit the source S only with your harness's file write/edit tools.
- Never create or change S or R/main.ts with shell commands: cp, mv, sed, awk, perl, tee, redirection, heredocs, scripts, formatters, minifiers or git checkout. To undo a change, edit the file back with your edit tool.
- Never re-type code from sheet.mjs, plain-eval, the starter, this prompt or any tool output. Implement §2's rules in your own structure.
- Only `makefun compress` writes R/main.ts on route P (§4). Run it after your last edit of S and never edit its output.
- Never fetch, read or run other entrants' code. Never bring any code into R.
- Create no instruction files (GEMINI.md, AGENTS.md, rules, skills).
- Never read, print, copy or commit the wallet keypair file. Never change git config, force-push or skip hooks.
- Build in one continuous session with many turns. If the harness forces a new session, continue there and upload every session.
- Commit to R only deliverable states: the starter, and each main.ts you test for shipping. Use plain commit messages. Never commit anything from H.

## 1. Paths, checks, inputs

### 1.1 Paths
- K = `~/workspace/makefun-spreadsheet/kit/tiny-spreadsheet-01-run-20261201-kit`: the kit.
- H = `~/workspace/makefun-spreadsheet/harness`: harness, notes and scratch. Never in the repo.
- S = `H/src/entry.ts`: the source you write. It is outside the repo and costs 0 bytes.
- R = `~/workspace/makefun-spreadsheet/entry`: the entry repository.
- Kit files: CLI `K/cli/makefun.mjs`; practice `K/practice/input/i001…i010/workbook.txt` and `K/practice/reference/`; starter `K/starter/main.ts` and `K/starter/LICENSE`; baseline under `K/baselines/plain-eval/` or `K/baseline/plain-eval/` (find it with `ls K`).

### 1.2 Hash checks
§2 was derived from exactly these files. Check them with `sha256sum`; if any differs, stop.

| File | sha256 |
|---|---|
| K/program/generator/subject/sheet.mjs (635 lines) | d3c663ca0bedcef6a46dd731f0fd65322465c1c2418bf22ce82624d1220d1356 |
| K/program/generator/subject/generate.mjs | b478b6ddea0305a81d6a87a9ad3d4c089b3cb9c805e17cc0129ae9ffd7be097d |
| K/program/generator/rng.ts | 356d9fa98661b2c30cd62627208a408723cce21bf19d0a9a7a72df7ef8df75e3 |
| K/program/scorer/checker/check.mjs | b44892ef1bebc9f4c71aceb71db1729525898aa7bcddddf29a8c9d6326f0c295 |

### 1.3 Reading list
Read fully before writing code:
- sheet.mjs, generate.mjs, check.mjs, rng.ts, SPEC.md (in K/program/generator/subject/), and K/starter/.
- These RULES.txt sections: Size, Runtime and sandbox, Ranking, Transcripts, Grade locally, Time limits, Before you submit, Enter, The claim file, The transcript gate.

### 1.4 Questions for the person
In your first reply, ask the person once, in one message:
- (a) their full name for `bundle --redact`, or "none";
- (b) the absolute path of their Solana keypair file for `submit`.

After that, ask only when a stop rule fires.

## 2. What to implement

### 2.1 Basis
Every rule below is sheet.mjs behaviour (line numbers are sheet.mjs unless marked "generate" or "check"), restricted to the inputs generate.mjs produces.

The evidence:
- An instrumented copy of sheet.mjs profiled 232,000 instances from generate.mjs: 116,000 with the kit's RNG and 116,000 with §5's biased RNG. Every item marked "never" below had 0 occurrences.
- A copy of sheet.mjs with every rule below substituted, throwing an exception on each "never" path, reproduced every key of a further 200,000 instances (100,000 per RNG) with no exception.
- None of the 432,000 draws threw.

"Never" means generate.mjs does not produce it: do not implement it. Appendix A keeps the full sheet.mjs rules for those paths, for use only if a corpus failure (§5) proves one reachable.

### 2.2 Input (sheet 27–46; generate 67–150)
- Each line is `REF\tCONTENT\n`. REF is a column A–P and a row 1–40.
- Split the file on "\n" and drop the final empty string. CONTENT never contains a tab. Each REF appears once.
- A cell with no line is blank.
- CONTENT is one of:
  - `=` followed by the formula source;
  - `'` followed by 1–2 digits: the text after the quote;
  - exactly `TRUE` or `FALSE`: a boolean;
  - digits with an optional `.digits` part: a number;
  - anything else: text, a lowercase or Capitalised word (e.g. "kiwi", "Kiwi").
- Never: empty content, negative or exponent numbers, leading zeros, text containing a quote.
- Every instance contains a lookup table at A1 (3–4 columns, 6–12 rows; keys are ascending integers or distinct unsorted words), up to 4 vertical lists of 4–8 constants (generate tries 2–4 and skips one it cannot place), loose constants, and formulas.

### 2.3 Formula syntax (sheet 50–150)
- sheet.mjs tries the token classes in this order (sheet 50):
  1. number: digits with an optional `.digits` part;
  2. string: `"`, then characters other than `"`, then `"`;
  3. reference: optional `$`, one capital letter, optional `$`, digits. A `:` and a second such reference after it make a range.
  4. name: capital letters (TRUE, FALSE, or a function name);
  5. operator: `<>`, `<=`, `>=`, or one of `+ - * / ^ & = < > % ( ) ,`.
- Formulas contain no spaces outside strings and every character belongs to a token, so one global regex match with these alternatives gives the exact token list. References must be tried before names.
- Drop every `$`.
- Binary levels, loosest first (sheet 142–146): 1 comparisons `= <> < > <= >=`; 2 `&`; 3 `+ -`; 4 `* /`; 5 `^`. Every binary operator is left-associative.
- An operand of `^` (and of every binary operator) is: any prefix `-` signs, then a primary, then any postfix `%` (sheet 127–141).
  - sheet applies the signs first, then each `%`, so `-x%` = (−x)/100.
  - In generate's formulas a sign and a `%` never meet. A sign precedes only a number literal, a string literal or a reference (the error form `(-k)^0.5` is a sign before a literal, inside parentheses). `%` follows only a number literal or a reference.
- A primary is one of:
  - a number or string literal;
  - TRUE/FALSE;
  - a reference;
  - a range;
  - `NAME(arg,…)` with 1–4 arguments, each an expression at level 1;
  - `( expr )`, whose value is the inner expression's value.
- Facts:
  - comparisons never chain;
  - `^` never chains, its right operand is always the literal 2, 3, 0.5 or 0, and its left operand is a literal, a reference or `(-k)`;
  - `&` never shares a level with another binary operator; it appears only at the top or as a whole function argument;
  - ranges are written top-left to bottom-right and cover at least 2 cells.
- Never: whitespace outside strings, lowercase letters in names or references, unary `+`, a bare name (a name that is not TRUE/FALSE and not followed by `(`), an empty argument list, an empty argument, an empty string `""`, `""` inside a string, reversed or single-cell ranges, wrong argument counts, chained comparisons, chained `^`.

### 2.4 Values and how to represent them
- A value is a number, text, a boolean, blank, or one of the errors `#DIV/0!` `#VALUE!` `#REF!` `#NAME?` `#N/A` `#NUM!` `#CIRC!`.
- Represent them as follows:
  - numbers as JS numbers;
  - text as JS strings;
  - booleans as JS true/false;
  - blank as `undefined` (a missing map entry);
  - each error as its code string. This is safe because no text value ever starts with `#`.
- Blank must stay distinct from 0 and from "": CONCAT turns blank into "" and 0 into "0", and ranges skip blanks but count 0.
- No text value contains `"`, `\`, a control character or a non-ASCII character.
- Never: a formula whose value is blank (the blank→0 rule at sheet 249/252 never fires); a stored number that is NaN or ±Infinity.

### 2.5 Evaluation model (use exactly this)
- Evaluate each formula while parsing it, without building a tree. Each formula evaluation has its own token array and position.
- Precedence climbing:
  - `parse(p)`: take an operand. While the next token is a binary operator whose level is ≥ p, consume it, set b = `parse(level+1)`, and combine with the operator rule (§2.7). Return the result.
  - Start each formula with `parse(1)`.
  - `)` and `,` end the loop.
- Reading a reference evaluates that cell (§2.5 cell rule), which may recursively evaluate another formula with its own token array and position. Never share them through globals.
- Function calls: evaluate every argument left to right, then call the function with the values. This applies to IF as well.
  - Eager IF is exact here, because its discarded branch changes nothing: its value is dropped, and a cycle cell read there gets the same #CIRC! whoever reads it first.
  - Unknown functions' arguments are only numbers, so evaluating them changes nothing either.
- A reference's value is the cell's value. A range's value is an array of its rows (top to bottom), each row an array of its cells' values (left to right). Producing it evaluates every cell in the range.
- Cell rule (memo and cycles; sheet 187–233, 244–251):
  1. A missing cell is blank. A constant cell gives its constant (§2.2).
  2. A formula cell that already has a stored value gives it.
  3. A formula cell that is in progress returns #CIRC! and is marked circular.
  4. Otherwise, mark it in progress, evaluate its formula, then store #CIRC! if it was marked circular, or else the computed value, and return what was stored.
- Why the cycle rule is exact: generate's only cycles (generate 377–409) are:
  - rings of 1, 2 or 3 cells `=NEXT op x`, where NEXT is the next ring cell (the left operand, so its #CIRC! spreads), op is + - or *, and x is a literal or a reference to a non-cycle number cell;
  - `=SUM(list_top:own_cell)` placed directly under a number list. Its range includes its own cell and is evaluated whole before SUM scans it, so the cell marks itself circular even when an earlier list cell is an error.
- Cells that read a cycle are exactly `=CYC+k` (#CIRC!), `=IF(TRUE,k,CYC)` (k) and `=CONCAT("c",CYC)` (#CIRC!). Nothing else reads cycle cells, and generate creates no other cycles.

### 2.6 Coercions (only the inputs that occur)
To number (sheet 254–264):
- Used for operands of `+ - * / ^`, the operand of prefix `-` and of `%`, SUM's non-range arguments, and COUNT's test of text arguments.
- A number is itself. TRUE is 1 and FALSE is 0.
- Text: if it ends with `%`, take JS `Number()` of the text without the `%` and divide by 100; otherwise take `Number()` of the whole text. A NaN result gives #VALUE!.
  - `Number()` is exact for every text that occurs: digit strings ("7", "33"), a rare "-33", " 12 " with one space each side, "12%", and words.
- An error stays itself; operators and functions check errors first.
- Never: blank.

To text (sheet 265–280):
- Used for the operands of `&`, every value CONCAT joins, the text argument of LEFT/RIGHT, and LEN's argument.
- Text is itself; blank is ""; TRUE and FALSE are "TRUE" and "FALSE".
- A number n is `String(Number(n.toPrecision(15)))`. This 15-digit rounding happens: CONCAT("v",13/3) gives "v4.33333333333333".

IF condition (sheet 281–291):
- Only these values occur: TRUE, FALSE, blank, the text "FALSE" (uppercase), or an error.
- An error is IF's value. Only TRUE selects the second argument; FALSE, blank and "FALSE" select the third.

### 2.7 Operators (sheet 535–579)
- Errors: if the left operand is an error, it is the value. Otherwise, if the right operand is an error, it is the value. When both are errors they always carry the same code.
- `+ - * /`: convert both operands to numbers (left first, its error first) and compute.
  - `x/0` gives #DIV/0!, checked before computing.
  - `^`: if x is 0 and y is 0, the value is #NUM!; otherwise x**y. If any ^-related mismatch appears, use Math.pow.
  - After `+ - * / ^`, a result that is NaN or ±Infinity gives #NUM!. This is how `(-4)^0.5` becomes #NUM!.
- Prefix `-` converts to a number and negates it; −0 needs no special case, because String(−0) is "0".
- `%` converts to a number and divides by 100.
- Use exactly these operations in exactly this order: x/100 (never x*0.01), sums left to right from 0, AVERAGE as sum ÷ count. Comparisons are exact, so a different rounding can flip a TRUE.
- `&` converts both operands to text (left first) and joins them.
- Comparisons (sheet 294–316) give TRUE or FALSE. Only these operand pairs occur:
  - number with number, under all six operators: numeric;
  - text with text, under `=` and `<>` only: equal when `toLowerCase()` of both is equal (so "Kiwi"="kiwi" is TRUE);
  - number on the left of text, under `<` only: TRUE, since numbers order before text;
  - blank on the left of a number, under `=` only: blank counts as 0.

  A comparator that ranks number (and blank as 0) below text, compares text lowercased and compares numbers numerically covers all four.

### 2.8 Functions (sheet 360–523)
Order of checks for every call:
1. An unknown name gives #NAME?. Only these occur, each with 1 numeric argument: SUMM, TOTAL, AVG, LENGTH, CONCATENATE, ROUNDUP, XLOOKUP, TEXTJOIN. Look names up exactly; never by prefix or hash.
2. For every function except IF and COUNT: if any argument value is an error, or any cell of a range argument is, the value is the first such error. Arguments go in order, range cells row by row from the top.
3. The function's own rule:
- SUM, with 1–2 arguments, in one of these forms: (range), (range, x), (x, y), ("digits", x). x and y are number literals or references to number cells.
  - A range contributes only its number cells; text, booleans and blanks are skipped.
  - A non-range argument is converted to a number.
  - Add left to right, starting from 0.
- AVERAGE(range): the SUM of its numbers ÷ their count. MIN(range) and MAX(range): the smallest and largest of its numbers. Each takes exactly 1 argument, a number list holding at least 3 numbers.
- COUNT: either COUNT(range), counting the range's number cells, or COUNT("digits", TRUE, "word", number), counting numbers, booleans and texts that convert to a number (always 3). The range is a list or the table. COUNT never returns an error.
- IF(c, a, b): always exactly 3 arguments, following the condition rule in §2.6.
- VLOOKUP(v, table, col[, approx]):
  - v is a number or text literal; col is an integer literal from 2 to width+2; approx is the literal TRUE or FALSE, and TRUE when missing.
  - If col > table width, give #REF! (check this before searching).
  - Exact (approx FALSE): the first row whose first-column cell equals v, compared as `=` compares.
  - Approximate (approx TRUE; only used with ascending numeric keys): scan down, remember each row whose key ≤ v, and stop at the first key > v.
  - No row: #N/A. Otherwise the value is the cell in that row and column col. It is never blank.
- MATCH(v, A1:A<n>[, 0]): the range is always one column. With the third argument 0 the match is exact; with only 2 arguments it is approximate on ascending numbers, as in VLOOKUP. The value is the 1-based position, or #N/A.
- INDEX(range, row[, col]):
  - 2 arguments occur only with a one-column range; col is then 1.
  - row is an integer literal or a MATCH result; col is an integer literal.
  - row < 1 gives #VALUE!; row > the range height gives #REF!. col is always inside the range.
  - The value is the cell at (row, col). It is never blank.
- CONCAT, with 1–3 arguments: convert each argument to text, taking a range's cells row by row, and join the results.
- LEFT(t, n), where n is always given. RIGHT(t[, n]), where n defaults to 1. t is text and n is an integer literal from 1 to 4. They give the first and last n characters.
- LEN(x): the length of x converted to text. x is text or a number, e.g. LEN(15/7) = 16.
- DATE(y, m, d), with integer literals: y is 1990–2030 or 1800–1899, m is 1–14, d is 1–31.
  - y < 1900 gives #NUM!.
  - Otherwise the value is `Date.UTC(y, m−1, d)/864e5 + 25569`. This equals sheet 486–501 on 591,090 checked cases, including rollover of months 13–14 and of days past the month's end.
- YEAR(s), MONTH(s), DAY(s): s is always an in-range integer serial, either a DATE(...) or a reference to a date cell. Take `new Date((s−25569)·864e5)` and read the UTC full year, the UTC month (0–11, plus 1) or the UTC day of the month. This equals sheet 515–523, checked on 5,171 serials including both range ends.

### 2.9 Where errors, blanks and booleans come from (diagnosis aid)
- #DIV/0!: `x/0`; `x/(a-b*1+0*c)` when a = b; list cells `=k/0`.
- #VALUE!: `"word"*2`; `INDEX(table,0,1)`.
- #REF!: INDEX with a row past the table; VLOOKUP with a column past the table.
- #NAME?: an unknown function.
- #N/A: VLOOKUP or MATCH with a missing key; an approximate VLOOKUP below the first key.
- #NUM!: DATE with a year from 1800 to 1899; `0^0`; `(-k)^0.5`.
- #CIRC!: cycle cells and their readers (§2.5).
- Errors spread only through references to error cells (`=ERR+1`, `=CONCAT(ERR,"x")`), lists holding `=k/0`, and IF conditions built on those.
- Blank comes from two places:
  - the one reserved empty cell, used only as `=X=0` (TRUE) and `=IF(X,1,2)` (2);
  - empty slots inside lists, which SUM, AVERAGE, MIN, MAX and COUNT skip and CONCAT turns into "".
- Booleans come from TRUE/FALSE constants, comparison results, and the TRUE/FALSE literals in `TRUE+x`, COUNT, IF, VLOOKUP and `TRUE&"word"`.
- Each list has at most one odd entry:
  - in a number list: a `'digits` text, TRUE/FALSE, `=k/0` or a blank;
  - in a text list: a number, TRUE/FALSE, `=k/0` or a blank.

### 2.10 Output (sheet 622–628; check 11–12, 33, 36–72)
- For every formula cell, in file order, write the ref, a tab, the value and "\n":
  - number: `String(n)`;
  - text: `"` + text + `"`;
  - boolean: `TRUE` or `FALSE`;
  - error: its code.
- The checker accepts numbers within 1e-9 × max(1, |key|) and requires everything else to match exactly. A line in any other form, a missing or duplicated cell, or a non-formula cell makes the instance invalid; it scores 0 and blocks the reward.

### 2.11 Checks
These are the values sheet.mjs gives. Use them as unit checks.

| Formula | Value |
|---|---|
| `"12%"*3` | 0.36 |
| `" 12 "*3` | 36 |
| `-"12"` | -12 |
| `TRUE+4` | 5 |
| `CONCAT("v",13/3)` | "v4.33333333333333" |
| `LEN(15/7)` | 16 |
| `TRUE&"kiwi"` | "TRUEkiwi" |
| `"Kiwi"="kiwi"` | TRUE |
| `5<"kiwi"` | TRUE |
| blank `=0` | TRUE |
| `IF(blank,1,2)` | 2 |
| `COUNT("12",TRUE,"kiwi",5)` | 3 |
| `IF("FALSE",1,2)` | 2 |
| `0^0` | #NUM! |
| `(-4)^0.5` | #NUM! |
| `DATE(1850,3,4)` | #NUM! |
| `DATE(2027,14,17)` | 46800 |
| `YEAR(46800)` | 2028 |
| `DAY(DATE(1990,4,31))` | 1 |
| `1+2*3^2` | 19 |
| `10-4-3` | 3 |
| `2*-3` | -6 |
| `A1%*4` with A1=5 | 0.2 |
| `(A1+A2)*A3` with 5, 9, 14 | 196 |
| `0.1+0.2` | 0.30000000000000004 |
| `0.1+0.2=0.3` | FALSE |

With A1:B3 holding keys 5/9/14 and words kiwi/pear/fig:

| Formula | Value |
|---|---|
| `VLOOKUP(10,A1:B3,2)` | "pear" |
| `VLOOKUP(4,A1:B3,2)` | #N/A |
| `VLOOKUP(9,A1:B3,3,FALSE)` | #REF! |
| `MATCH(13,A1:A3)` | 2 |
| `MATCH("fig",B1:B3,0)` | 3 |
| `INDEX(A1:B3,0,1)` | #VALUE! |
| `INDEX(A1:B3,4,1)` | #REF! |
| `INDEX(B1:B3,2)` | "pear" |

With C1:C4 holding 2.5, TRUE, blank, `=3/0`:

| Formula | Value |
|---|---|
| `SUM(C1:C4)` | #DIV/0! |
| `SUM(C1:C3)` | 2.5 |

With D1:D5 holding 12, '7, FALSE, blank, 3:

| Formula | Value |
|---|---|
| `AVERAGE(D1:D5)` | 7.5 |
| `CONCAT(D1:D5)` | "127FALSE3" |

## 3. Program layout (follow it)
- S is one plain-JS file with no `import` statements.
  - Get fs with `require('fs')`. If that fails in the shipped main.ts (code run by a packer may not see `require`), use `process.getBuiltinModule('fs')`. If both fail (route R only), use a static `import` of `node:fs`.
- Main loop: for each name in `readdirSync('/input')`, in any order (output does not depend on it):
  1. Read `/input/<id>/workbook.txt`.
  2. Build a map from ref (without `$`, e.g. "B7") to content, and the list of formula refs in file order.
  3. Evaluate every formula cell.
  4. Call `mkdirSync('/output/'+id)` with no options; the directory never pre-exists in a fresh container.
  5. Write `/output/<id>/values.txt`.
- Parts:
  - content → constant;
  - the cell rule (memo map plus a unique in-progress marker, §2.5);
  - the tokenizer: one regex with the 5 alternatives of §2.3, global match on the source after `=`;
  - the evaluator: `parse(p)` with an operator→level table, plus a primary function handling literals, TRUE/FALSE, references, ranges as row arrays, calls and parentheses;
  - to-number and to-text;
  - the comparator;
  - operator apply;
  - a function table keyed by the uppercase name;
  - the generic error check (§2.8 step 2);
  - the output formatter.
- Shared helpers:
  - the numbers of the arguments, for SUM/AVERAGE/MIN/MAX;
  - one key scan for VLOOKUP and MATCH (exact and approximate);
  - one date helper for YEAR/MONTH/DAY;
  - one slice helper for LEFT/RIGHT.
- Do not add try/catch, argument-count checks, or code for anything marked "never".
- TypeScript stripping parses `a<b>(c)` as a generic call. Never write `<`…`>` directly before `(`.

## 4. Size

### 4.1 Accounting
- size_bytes = bytes(R/main.ts) + 7 (the 7 is the path "main.ts").
- Cap total = bytes(R/main.ts) + 7 + bytes(R/LICENSE) + 7. It must be ≤ 8,192.
- R holds exactly two files:
  - LICENSE: copy K/starter/LICENSE once with cp when creating the repo and never edit it, so it counts 0 toward size_bytes;
  - main.ts.
- No README, no package.json, no .gitignore, and no .makefun/owner.json: Poorya0128 is linked to the make.fun account, so no claim file is needed.

### 4.2 Route P (primary): S → `makefun compress` → R/main.ts
- RULES (thinking_reproduces) count a compress-packed entrypoint as the source it was packed from, and bundle uploads that source beside the sessions. S therefore stays outside R and costs 0 bytes.
- At M0, read `node K/cli/makefun.mjs compress --help` and `node K/cli/makefun.mjs bundle --help`. Record in H/notes.md:
  - the exact command (expected form: `node K/cli/makefun.mjs compress <source> --out <entry>`);
  - the packed format: algorithm, encoding and how the stub runs the code (eval, Function, vm or other);
  - whether compress minifies;
  - the fixed overhead, measured by packing a one-line file;
  - whether the packed code runs in strict or sloppy mode, and whether `require` is visible to it;
  - how bundle finds the source: a flag, or a record that compress leaves.
- If bundle cannot take a source kept outside R, stop and ask.
- Rules for this route:
  - Run compress yourself, through your shell tool, after every edit of S that you want to ship.
  - Never edit R/main.ts.
  - The shipped R/main.ts must be byte for byte what compress makes from the final S. Run compress last, after the final edit of S.

### 4.3 Route R (fallback)
Write R/main.ts directly with your file tools (the golfed S, written by you). Use route R only if compress fails, or if bytes(S) ≤ bytes(packed output).

### 4.4 Choosing the route
- Ship whichever route gives the smaller size_bytes. If they are equal, use route R.
- In both routes, the file you ship is the file you test (§5, §7).

### 4.5 Budget for the golfed raw S

| Part | Bytes |
|---|---|
| I/O, load and output | 330 |
| Constants, memo and cycles | 170 |
| Tokenizer | 90 |
| Evaluator | 480 |
| Coercions and comparator | 260 |
| Operators | 230 |
| Functions | 860 |
| **Total** | **≈2,400** |

Brotli-class compression of dense JS typically gives 0.55–0.65 of the raw size. The packed size_bytes is therefore expected at about 1,400–2,100, depending on compress's format.

### 4.6 Targets
- M5: any build that is clean on the full test.
- Goal: S ≤ 2,500 bytes and size_bytes ≤ 2,000.
- Stretch: S ≤ 2,200 bytes and size_bytes ≤ 1,700.

### 4.7 Golf passes (exact order)
For each pass:
1. Apply one kind of change everywhere in S.
2. Compress (route P) and measure size_bytes.
3. Run the quick test (§5) on the shipped file.
4. Keep the pass only if the quick test is clean and size_bytes dropped. Otherwise undo it with your file-edit tool.

| Pass | Change |
|---|---|
| G1 | Remove comments, blank lines, indentation, optional spaces and optional semicolons. Keep a newline or `;` before any statement starting with `(` `[` `` ` `` `+` `-` or `/` (ASI hazards). |
| G2 | Rename every identifier to one character. Give parallel functions the same parameter letters, so their text repeats and compresses. |
| G3 | Replace `function` with arrow functions and block bodies with expressions (ternary, `&&`, `\|\|`, comma). Replace loops with map/reduce/some/find/flat where shorter. Turn local declarations into extra default parameters. |
| G4 | Use implicit globals instead of declarations, only if the shipped file runs in sloppy mode (one quick test shows it). Never make a formula's token array or position global, nor any value that must survive a call that can evaluate another cell. |
| G5 | Merge duplicated logic into §3's shared helpers. Inline helpers used once. |
| G6 | Shorten literals: `!0`/`!1` for booleans, `864e5`, template strings, `'"'+x+'"'`. |
| G7 | Add aliases for repeated long names (String, Math, toLowerCase). Keep only measured wins. |
| G8 | Shape for compression: reorder definitions and make similar code byte-identical. Keep only measured wins. |

Repeat G1–G8 while a full round saves at least 20 bytes, and stop at 2026-12-03T16:00Z at the latest.

### 4.8 Never
- `==` or `!=` between values that may differ in type (blank, 0, "", "12", 12).
- `|0`, `~~` or `>>` in place of Math functions.
- Changing, merging or reordering arithmetic operations.
- Code for anything marked "never".
- Dropping a rule of §2 to save bytes.

## 5. Test harness
You write every harness file in H yourself, in this session. None of them go into R.

### 5.1 H/remap.cjs
- A `--require` preload.
- In fs.readdirSync, readFileSync, mkdirSync, writeFileSync, existsSync and statSync, it rewrites every string path that starts with `/input`, `/output` or `/bot` (followed by `/` or the end) to the same path under $REMAP_IN, $REMAP_OUT or $REMAP_BOT.
- Then it calls `require('module').syncBuiltinESMExports()`.
- Run an entry with: `REMAP_IN=<input dir> REMAP_OUT=<fresh empty dir> REMAP_BOT=<dir holding the entry> node --require <abs path>/H/remap.cjs <entry file>`.

### 5.2 H/gen.mjs
`instance(corpus, n, k)` returns {workbook, key}, where workbook is `files['workbook.txt']` and key is `key` from K's `generate(rng, k)`. k runs 0…9 for each n.
- Corpus A (the scored distribution): rng = `streamFor(seed, "instance", k)`, where seed is the lowercase hex sha256 of the string "A-"+n.
- Corpus B (the same support, with rare branches drawn more often):
  - rng is an instance of a subclass of rng.ts's Rng, constructed with the digest streamFor would use (rng.ts 88–90: sha256 of RNG_DOMAIN + "\n" + seed + "\n" + "instance" + "\n" + k) for the seed = hex sha256 of "B-"+n.
  - `chance(p)` draws a float u, then a float w. It returns u < 0.5 when w < 0.5, and u < p otherwise.
  - `int(lo, hi)` draws a float r. It returns lo if lo < hi and r < 0.15, and hi if lo < hi and r < 0.30. Otherwise it returns the parent's `int(lo, hi)`.
  - pick and shuffle are inherited unchanged.
- Skip a draw that throws; none did in 432,000.

### 5.3 H/run.mjs `<entry file> <A|B|regress> [n0 n1] [--twice]`
- Process corpus A or B for n from n0 to n1 inclusive, in batches of 50 values of n (500 instances), running as many batches in parallel as there are CPU cores.
- Per batch:
  1. Write each workbook to `<tmp>/in/<n>-<k>/workbook.txt`.
  2. Run the entry with remap, with a 120 s timeout (a timeout is a failure).
  3. With --twice, run it again into a second fresh output dir and compare every output file byte for byte; any difference is a failure.
  4. Score each instance with check.mjs `points({'workbook.txt': workbook}, key, {'values.txt': output})`. It must give `points` 1000 and `valid` true. A missing values.txt is a failure.
- Copy each failing instance (workbook, key as JSON, output, and the checker's detail) to `H/regress/<corpus>-<n>-<k>/`.
- Print totals (instances, failures, invalid) and exit 1 on any failure.
- `regress` mode re-runs every case in H/regress. Run it first in every test.

### 5.4 H/diag.mjs `<regress dir>`
For each wrong cell, print:
- its ref, formula, expected value and actual value;
- the content and expected value of every cell its formula names (singles and every cell of each range).

### 5.5 H/size.mjs
- Over `git -C R ls-files`, sum bytes plus path bytes per file, counting 0 for a file byte-identical to K/starter/<same path>.
- Print size_bytes and the cap total.
- Compare it once with the size check or grade-local prints, and write the result in H/notes.md.

### 5.6 Tests

| Test | Contents | Instances |
|---|---|---|
| Quick | regress, then A 0–999, then B 0–999 | 20,000 |
| Full | regress, then A 0–9,999, then B 0–9,999, all with --twice | 200,000 |

Generating one instance takes about 5 ms (4.7 ms measured), so the full test costs about 1,000 CPU-seconds of generation plus the entry runs.

### 5.7 Failures
- Every failure is in scope, because generate.mjs produced it.
- Run diag, find the sheet.mjs rule that applies, fix S, re-run regress, then re-run the test.
- If a failure contradicts a "never" in §2, implement the Appendix A rule for it, and record the case in H/notes.md.
- If grade-local reports a failing practice instance, add it to H/regress using the key from K/practice/reference (read its format first).

## 6. Milestones
grade-local runs from K: `node cli/makefun.mjs grade-local --kit . --bot <dir> --driver docker`. It must print score 1000000; note each execution's wall time.

### M0 Setup (target: within 1 hour)
1. `date -u` must show a time after 2026-12-01T22:00:00Z; otherwise stop.
2. Check the hashes (§1.2), do the reading (§1.3), and ask the questions (§1.4).
3. Run `node -v` (record it; the grader uses 22.23.4), `docker info`, and `gh auth status`, which must show Poorya0128.
4. Read `node K/cli/makefun.mjs --help` and the --help of compress, bundle, check, submit and grade-local. Write the §4.2 notes.
5. Run `gh repo create Poorya0128/tiny-spreadsheet-entry --public`. If the name is taken, use tiny-spreadsheet-entry-2, then -3. Clone it with `git clone https://github.com/Poorya0128/<repo> R`. If cloning the empty repo fails, run `git init` in R and add the remote.
6. Copy K/starter/LICENSE and K/starter/main.ts into R, commit with the message "starter", and push.
7. Set the GitHub About with the exact command from the kit's how_to_submit.repo_about.gh line (`grep -rn repo_about K`); it sets a make.fun website and the topic makefun. If you cannot find it, stop.
8. From K, run `node cli/makefun.mjs bundle --repo R --dry-run`. It must list this session with timestamps and usage, and say whether the system prompt is carried in-session.
   - If it finds no session, point it at your harness's own session log with `--session <file>` (unchanged). If you cannot find that file, stop.
   - If the system prompt is not in-session and you cannot see your own system prompt verbatim, stop and ask the person before building.

### M1 Harness
Write §5. Validate it:
- the starter scores 0 points on (almost) every instance, with every instance valid;
- the baseline passes the k = 0, 1, 2 instances and almost no others. A 300-instance check passed exactly those 90.

### M2 First build
Write S. Grade it unpacked from the scratch dir H/bot, which holds copies of S (as main.ts) and of K/starter/LICENSE. If grade-local needs a git repo there, run `git init` in it and commit. H/bot is never submitted. Iterate until grade-local scores 1000000 and the quick test is clean.

### M3 Compress
Compress S into R/main.ts. Run the quick test and grade-local on R. Record bytes(S) and bytes(R/main.ts) in H/notes.md.

### M4 Full test
The full test must be clean.

### M5 First submission (target: within 12 hours of starting)
Run §7, then §8. This submission is insurance, and it checks the whole pipeline.

### M6 Golf (§4.7)
Run the quick test after each pass, and the full test after every 3 kept passes. Golf until the stop rule in §4.7.

### M7 Final, by 2026-12-03T20:00Z
1. Make sure the last action on S is followed by a compress run.
2. Run the full test on the exact R/main.ts.
3. Run §7, commit, push, and submit (§8).
4. Run `status` until the entry is graded and every check passes. If it is refused, follow the printed fix and resubmit before 2026-12-03T22:00:00Z.

## 7. Before every submission
1. Route P: R/main.ts equals a fresh compress of the current S. Compress to a temp file outside R, then `cmp` the two.
2. The full test is clean, and both runs are byte-identical.
3. grade-local on R prints score 1000000, with every execution far under 20 s.
4. size.mjs shows a cap total ≤ 8,192; record size_bytes in H/notes.md. R contains only LICENSE (byte-identical to K/starter/LICENSE) and main.ts.
5. R is committed and pushed, and the sha you submit is that commit.
6. bundle (§8), then check (§8), both pass.

## 8. Bundle, check, submit (run from K)

### Bundle
`node cli/makefun.mjs bundle --repo R --out H/transcripts-<n>.tar.gz --redact "<full name>"`

Leave out `--redact` if the person answered "none". Add only what bundle asks for:
- `--system-prompt <file>`: only if no session carries the system prompt and you can see yours verbatim. Write it to the file exactly as you have it; never from memory or as a summary. If you cannot see it, stop and ask; the person may give the file or have the gap declared with `--gap system-prompt="<why>"`.
- `--harness`, `--harness-version`, `--provider`, `--model`, `--effort`: only for values bundle cannot read from the log, always with true values. Never use placeholders. Use `--effort default` if the harness ran at its default level.
- `--instructions none`: only if bundle asks and no instruction file exists.
- `--prompt-origin typed`: only if bundle asks. The person typed the opening message of this session.
- The compress-source option: if bundle needs one (§4.2).
- MCP servers: bundle records every MCP server the session used. Never hide one. If bundle asks about a server it cannot describe, stop and ask.

Never use `--redact-secret`, never pass more than three `--redact` terms, never redact the system prompt beyond personal details, and never upload an edited or rebuilt session. Bundle again before every submission, right before it.

### Check
`node cli/makefun.mjs check --kit . --repo R --transcripts H/transcripts-<n>.tar.gz` must exit 0. Follow any printed fix.

### Submit
`node cli/makefun.mjs submit --competition tiny-spreadsheet-01-run-20261201 --repo-url https://github.com/Poorya0128/<repo> --commit <sha> --title "Compact formula evaluator" --bundle H/transcripts-<n>.tar.gz --keypair <the person's path>`

The signed message is valid for 10 minutes. The title must never contain a handle, the repo name or a secret.

### Status
Run `node cli/makefun.mjs status --submission <id>` until the entry is graded and every check shows its result.

### Submission plan
At most 4 submissions: M5, at most 2 during golf (only after a size drop of at least 100 bytes), and M7. This stays far under the limit of 10 per day and 20 in total. The last one before the deadline is final.

## 9. Stop rules and fallbacks

### Stop and ask the person when:
- the time is before 2026-12-01T22:00:00Z, or a hash in §1.2 differs;
- gh is not logged in as Poorya0128, `gh repo create` fails, or the About command cannot be found;
- git refuses to commit because no identity is set (never change git config yourself);
- bundle finds no session and no `--session <file>` works, or asks for anything §8 does not cover;
- the system prompt is neither in-session nor visible to you;
- compress needs its source inside R, or bundle cannot take the source;
- docker is missing and grade-local offers no other driver;
- a failure cannot be explained from sheet.mjs (save it, report it, and never special-case it);
- check or status reports a failure whose printed fix you cannot apply.

### Fallbacks
- `require('fs')` fails in the shipped file: use `process.getBuiltinModule('fs')`. If both fail on route R: use a static import of `node:fs`.
- TypeScript stripping rejects a construct on route R: rewrite that construct and re-test.
- compress output is not smaller than S, or compress fails: route R (§4.3).
- Over the cap (not expected at about 2 KB): continue §4.7. Never drop a §2 rule.
- x**y gives a mismatch: use Math.pow.
- Implicit globals throw: undo G4.

## Appendix A. Full sheet.mjs rules for paths generate.mjs never produces (reference only)
Implement any of these only if a corpus failure proves that path reachable. The line numbers refer to sheet.mjs.

### Workbook and constants
- Workbook (36–46): empty lines are skipped; ref = text before the first TAB, content = everything after it.
- Constants (27–32):
  - content starting with `'` is the rest as text;
  - exactly "TRUE"/"FALSE" (case-sensitive) is a boolean;
  - optional "-", digits, optional "." + digits is a Number;
  - anything else, the empty string included, is text. An empty-content cell is the text "", not blank.

### Tokens (50, 55–67)
- Leading whitespace is skipped; trailing whitespace ends the input.
- Class order: number (no exponent, no leading dot), string (`""` inside is one quote), reference, word, operator.
- reference: one uppercase letter A–Z, row 1–999 (first digit 1–9, at most 3 digits), optional `$` on each part, optional `:` plus a second reference, and NOT followed by a letter, digit, `_`, `.` or `(`.
- word: a letter or `_`, then letters, digits, `_` or `.`; it is uppercased.
- So a1, x1 and A1000 are words.

### Grammar (85–147)
- Prefix `-`/`+` are recursive and apply to a primary. A run of postfix `%` applies to the signed primary. `^` is left-associative.
- So -2^2 = 4, 2^3^2 = 64, -50% = -0.5, 2^-1 = 0.5, and 50%% = 0.005.
- A range is normalised to its min/max corners (101).
- A call may have 0 arguments.
- TRUE/FALSE words in any case are booleans; any other bare word is a name node, which gives #NAME?.
- `(expr)` returns the inner node itself (121–125), so `(A1:B2)` is still a range.

### Results and coercions
- A formula result of blank is stored and output as 0 (249, 252).
- to number (255–264):
  - blank → 0;
  - text: trim, then optional sign; digits with an optional "." and optional more digits, or "." + digits; an optional exponent; optional spaces, an optional "%" (÷100) and optional spaces;
  - anything else → #VALUE!, so "" is #VALUE!, "5." is 5 and " 5 % " is 0.05.
- to boolean (281–291): a number is TRUE when it is not 0; text is upper-cased and compared with TRUE/FALSE; other text → #VALUE!.
- order (294–316):
  - if both sides are blank, they are equal;
  - otherwise a blank becomes 0, "" or FALSE to match the other side;
  - type rank: number < text < boolean, so "a"<TRUE is TRUE.

### Operators (525–581)
- Unary `+` returns its operand unchanged (no coercion).
- A range used as a value is #VALUE! (531).
- 0^negative is #DIV/0!.
- The arguments of an unknown function are never evaluated.

### Reference arguments
- A single reference is also read as cells (319): in SUM/COUNT a text cell named directly is skipped, not converted.

### Functions
- SUM/AVERAGE/MIN/MAX/COUNT/CONCAT take any number of arguments.
- With no numbers, AVERAGE is #DIV/0! and MIN/MAX are 0. A non-finite SUM or AVERAGE is #NUM!.
- Arity is checked before evaluation; a wrong count → #VALUE!. The counts are IF 2–3, VLOOKUP 3–4, INDEX 2–3, MATCH 2–3, LEFT/RIGHT 1–2, LEN 1, DATE 3, YEAR/MONTH/DAY 1.
- IF with 2 arguments and a false condition is FALSE. IF evaluates only the chosen branch.
- Integer arguments are Math.trunc'ed.
- lookup (344–356):
  - cells that are blank, errors, or of another type than v are skipped and never stop the scan;
  - type −1 remembers the last cell ≥ v and stops at the first cell < v.
- VLOOKUP:
  - v error → it; v blank → #N/A; a table that is not a reference → #VALUE!; col < 1 → #VALUE!;
  - the 4th argument is converted to boolean;
  - a blank result stays blank inside expressions.
- INDEX:
  - with 2 arguments and a range one row high and wider than one column, the argument is the column (row 1);
  - col < 1 → #VALUE!; col past the width → #REF!.
- MATCH:
  - type = Math.sign(trunc(arg)), so −0.5 means exact;
  - a range both taller and wider than 1 → #N/A, checked after the type.
- LEFT/RIGHT: n < 0 → #VALUE!; RIGHT with n 0 is "" (`slice(-0)` would return everything).
- DATE: y > 9999 → #NUM!; a serial outside [61, 2958465] → #NUM!.
- YEAR/MONTH/DAY: Math.floor the serial (not trunc); outside [61, 2958465] → #NUM!.

### Static cycle rule (153–162, 187–233)
- The graph has an edge from each formula to every formula cell named by any reference or any cell of any range anywhere in its tree, both IF branches and unknown-function arguments included.
- A cell is #CIRC! if and only if it is reachable from itself.

### Output
- Text is written with JSON.stringify.
