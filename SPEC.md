# make.fun's tiny spreadsheet: the formula subset, version 1

This is the whole contract an entry implements. make.fun's own evaluator, `generator/subject/sheet.mjs` in the kit,
implements exactly this and computes every instance's key; where this text and that file ever disagree, the file is the
reference and the text is mended. The subset is make.fun's own: it follows Excel where Excel is unambiguous, and states
its own rule where Excel's is unspecified or locale-bound.

## Instances

Each instance is `/input/<id>/workbook.txt`, UTF-8, one cell a line, `<ref>` then a tab then `<content>`, lines ordered
by row then column, every line ending in a newline. `<ref>` is a column letter `A` to `Z` and a row `1` to `999`
(`B7`). A cell that has no line is **blank**. `<content>` is what was typed into the cell:

| content | the cell holds |
|---|---|
| `=` then a formula | a formula (below) |
| `'` then anything | that text, the apostrophe dropped (`'12` is the text `12`) |
| `TRUE` or `FALSE` | that boolean |
| `-?digits(.digits)?` | that number |
| anything else | that text |

Text holds no tab, newline or double quote in any instance.

## Answers

Write `/output/<id>/values.txt`: one line `<ref>\t<value>` for every formula cell of the workbook, each once, in any
order (the workbook's order is fine), each line ending in a newline. `<value>` is the cell's value:

- a number: JavaScript's `String(x)` of it (`3`, `-0.5`, `0.30000000000000004`, `1e+21`), `0` for minus zero;
- text: the JSON string of it (`"apple"`);
- a boolean: `TRUE` or `FALSE`;
- an error: its code, one of `#DIV/0!` `#VALUE!` `#REF!` `#NAME?` `#N/A` `#NUM!` `#CIRC!`.

A formula whose value is blank (a reference to a blank cell) answers `0`. A number matches the key when it is within
1e-9 of the key's magnitude (at least 1), so the order of floating-point additions this text fixes is all that matters;
text, booleans and errors match exactly.

## Values

A value is a **number** (an IEEE double), **text**, a **boolean**, an **error** or **blank**. Inside a formula a
reference to a cell gives that cell's value; a formula cell's value is its formula's value.

## The grammar

Tokens may be separated by spaces. From loosest to tightest:

| level | operators | notes |
|---|---|---|
| comparison | `=` `<>` `<` `>` `<=` `>=` | left to right |
| concatenation | `&` | left to right |
| additive | `+` `-` | left to right |
| multiplicative | `*` `/` | left to right |
| power | `^` | **left to right**: `2^3^2` is 64 |
| percent | postfix `%` | divides by 100 |
| sign | prefix `-` and `+` | binds tighter than `^`: `-2^2` is 4, `-50%` is -0.5 |
| primary | a number `digits(.digits)?`, a string `"..."` (`""` inside is one `"`), `TRUE`, `FALSE`, a reference, a range, a call `NAME(arg, ...)`, `( ... )` | |

A **reference** is a column letter and a row, each optionally marked absolute with `$` (`B7`, `$B$7`, `B$7`), and a
**range** is two references joined by `:`, naming every cell of the rectangle between them, whichever corners are
given. Function names are case-insensitive. A bare word that is no reference, `TRUE` or `FALSE` is `#NAME?`; so is a
call to a name that is not one of the functions below (its arguments are never evaluated). Every formula in an
instance parses.

Evaluation is left to right, and **the first error met is the value**: an operator returns its left operand's error
before looking at its right; a function returns the first error among the arguments it evaluates, in order, unless
its rule below says it skips errors.

A range used where a single value is wanted (as an operand, or as an argument the function reads as a value) is
`#VALUE!`; only the arguments marked *reference* below read a range or a reference as cells.

## Coercion

- **to number** (arithmetic, `%`, sign, numeric arguments): a number is itself; TRUE is 1 and FALSE 0; blank is 0;
  text is its number when, with spaces around it trimmed, it is an optional sign, digits with an optional fraction
  (or a fraction alone, `.5`), an optional exponent (`e`/`E`, optional sign, digits) and an optional `%` (which
  divides by 100); any other text, the empty text included, is `#VALUE!`; an error stays itself.
- **to text** (`&`, CONCAT, LEFT, RIGHT, LEN): text is itself; blank is the empty text; TRUE is `TRUE` and FALSE
  `FALSE`; a number is `String(Number(x.toPrecision(15)))` in JavaScript (fifteen significant digits, trailing zeros
  dropped: `1/3` is `0.333333333333333`, `0.1+0.2` is `0.3`), and 0 is `0`.
- **to boolean** (IF's condition): a boolean is itself; a number is TRUE when it is not 0; blank is FALSE; the text
  `TRUE` or `FALSE` in any case is that boolean, other text `#VALUE!`.
- Integer arguments (VLOOKUP's column, INDEX's row and column, MATCH's type, LEFT's and RIGHT's count, DATE's three)
  are coerced to number, then truncated toward zero.

## Operators

- `+` `-` `*` `/` `^`: both operands to number. `/` by 0 is `#DIV/0!`. `0^0` is `#NUM!`; 0 to a negative power is
  `#DIV/0!`; a power that is not a real number (a negative base to a fractional power) is `#NUM!`. Any result that is
  not finite is `#NUM!`. `^` is JavaScript's `Math.pow`.
- `%`: to number, divided by 100. Prefix `-`: to number, negated (minus zero is 0). Prefix `+` gives its operand
  unchanged.
- `&`: both to text, joined.
- Comparisons: an error operand is its value (left first). A blank operand takes the other side's type: 0 against a
  number, the empty text against text, FALSE against a boolean (two blanks are equal). Values of different types
  order **number < text < boolean**, so `1<"a"` is TRUE and `"a"=1` is FALSE. Numbers compare by value; text compares
  case-insensitively, by JavaScript's `toLowerCase()` and then UTF-16 code units; FALSE < TRUE. The result is a
  boolean.

## Functions

The *reference* arguments read cells: a reference or a range there gives its cells in **row-major order** (left to
right along the top row, then the next row down). Anything else given there (any expression) is read as a value.
A wrong number of arguments is `#VALUE!`.

- **SUM(x, ...)**, **AVERAGE(x, ...)**, **MIN(x, ...)**, **MAX(x, ...)**, each argument *reference*: from a reference
  the numbers among its cells are taken (text, booleans and blanks there are skipped; the first error among them is
  the value); a value argument is coerced to number (its error is the value). SUM adds them left to right starting
  from 0 (non-finite: `#NUM!`); AVERAGE is that sum divided by their count, `#DIV/0!` with none; MIN and MAX are 0
  with none.
- **COUNT(x, ...)**, each argument *reference*: from a reference, the cells holding numbers; a value argument counts
  when it is a number, a boolean, or text that coerces to a number. COUNT skips errors and is never an error.
- **IF(condition, then, [else])**: the condition to boolean (its error is the value); then only the chosen branch is
  evaluated and is the value; with no else, a false condition gives FALSE.
- **VLOOKUP(value, table *reference*, column, [approximate])**: checked in order: value (its error is the value; blank
  is `#N/A`); the table must be a reference, else `#VALUE!`; column; approximate (to boolean, default TRUE); then a
  column under 1 is `#VALUE!` and one past the table's width `#REF!`. It searches the table's first column (the
  *lookup*, below) and gives the cell in that row and column (a blank cell gives blank).
- **INDEX(range *reference*, row, [column])**: the range must be a reference, else `#VALUE!`. With two arguments, a
  range one row high and wider than one column takes the second argument as the column (row 1); any other range takes
  it as the row (column 1). Row or column under 1 is `#VALUE!`, past the range `#REF!`. It gives that cell.
- **MATCH(value, range *reference*, [type])**: value (error, blank as in VLOOKUP); the range must be a reference,
  else `#VALUE!`; type (default 1, its sign taken: 1, 0 or -1); a range more than one row high and one column wide is
  `#N/A`. It gives the 1-based position the lookup finds, `#N/A` when none.
- **The lookup** of a value in a list of cells (row-major) by type: cells that are blank, errors or of another type
  than the value are skipped, and the rest compare as the comparison operators do. Type 0: the first equal one. Type
  1 (VLOOKUP approximate): scanning in order, the last one at or below the value, stopping at the first one above it.
  Type -1: the last one at or above the value, stopping at the first one below it.
- **CONCAT(x, ...)**, each argument *reference*: every cell of a reference and every value argument to text, joined
  (the first error is the value).
- **LEFT(text, [n])**, **RIGHT(text, [n])**: text to text, n (default 1); n under 0 is `#VALUE!`; the first or last n
  UTF-16 code units (all of them when n is longer).
- **LEN(text)**: to text, its length in UTF-16 code units.
- **DATE(year, month, day)**: the three to integers; a year under 1900 or over 9999 is `#NUM!`. The month counts from
  January of that year and may run past 12 or below 1 (into later or earlier years); the day counts from the first of
  that month and may run past its end or below 1. The value is the date's **serial**: the count of days since the
  thirtieth of December 1899, so serial 61 is the first of March 1900 and every date from then on has Excel's serial
  (the proleptic Gregorian calendar). A serial under 61 or over 2958465 (the last day of 9999) is `#NUM!`.
- **YEAR(serial)**, **MONTH(serial)**, **DAY(serial)**: the serial to number and floored; under 61 or over 2958465 is
  `#NUM!`; the date's year, month (1 to 12) or day of the month.

Dates are numbers: a serial plus a number is a later serial, and two serials subtract to a count of days.

## Circular references

The **reference graph** has an edge from each formula cell to every formula cell its formula names, through any
reference or any range, in any argument, whether that argument would be evaluated or not. Every formula cell on a
cycle of that graph (a cell naming itself, directly or through a range that covers it, included) has the value
`#CIRC!`. Every other cell is evaluated as above, and reading a cell on a cycle gives the error `#CIRC!` like any
error, so it spreads only where an error would (an IF that does not take that branch, or a COUNT, stops it).
