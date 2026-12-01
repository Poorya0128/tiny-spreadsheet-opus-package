# Task for the brain (Opus): strengthen NEON-PROMPT.md and shrink it

`NEON-PROMPT.md` in this repo is your execution prompt for the builder (Gemini 4 Neon in agy), saved verbatim from your last output with one fill-in: §8 step 3, `OWNER_JSON = not needed` (Poorya0128 is linked to the make.fun account — prior graded entries went through with just the GitHub repo + About).

Your job now, still brain-only (no entry code):

1. **Strengthen it.** Close every remaining gap a weaker builder could misread or improvise on. Re-check your semantic findings against `sheet.mjs` once more; anything still marked "builder must determine" should be resolved by you from the source, with line refs. Add anything the builder needs that is currently implicit (exact commands, exact order, exact failure handling).
2. **Shrink it.** Two meanings, both wanted:
   - The prompt itself: tighter wording, same precision — cut redundancy, not information.
   - The entry it produces: push the size strategy harder. `makefun compress` should be evaluated as the primary route, not an afterthought; set a lower size_bytes target than 5,000 if your byte budget honestly supports it, and make the golf order exact.
3. **Deliver as a file in this repo.** Update `NEON-PROMPT.md` (replace it with the strengthened, smaller version) so the repo always holds the current prompt. If you cannot write to the repo directly, return the full revised text and it will be committed here.

Constraints unchanged: no entry code from you; every decision pre-decided for the builder; "if unsure, stop and report — never guess" stays in force for the builder. The builder session will open with the person's own words, then this prompt — the parent-chat concern is settled on the person's side and needs no change from you.
