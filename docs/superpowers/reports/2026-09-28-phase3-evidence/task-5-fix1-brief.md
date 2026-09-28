# Task 5 — fix round 1 brief (controller)

The Task 5 review (commits ba22273..0380443) found one Important issue. The report is `task-5-report.md`.

**Finding.** The CartButton `night` variant has no valid evidence behind it.
- The value in `cart-button.night-overlay` (`rgba(255,255,255,0.5)`) traces through `governance/census/2026-09-26-proxy/coverage.json` (lines ~3024–3036) to Figma node `22765:49778`. That node is the product card's 「缺货公告」 out-of-stock announcement overlay (see `census/proxy/dc/048-23635-8904-agent-aade49.txt:247`); it is not part of the cart button.
- The cart button's real `property2="黑夜"` prop (`048-…txt:29-36`) only toggles an unrelated promo pill's visibility. It has no overlay effect.
- ddds code has no night variant.

**Ruling P3-R9 (controller).**
1. Remove the `night` variant from CartButton entirely:
   - the prop;
   - the `night &&` branches in `CartButton.tsx`;
   - the `night` demo, and its baseline PNG `cart-button-night-chromium-darwin.png` (use `git rm`);
   - any contract `variants`/`states` entry for it;
   - its mentions in `rules.md` and the report's comparison table.
2. Delete the token `cart-button.night-overlay` from `packages/tokens/src/component/cart-button.json`.
   - It is provisional, it has zero consumers once (1) is done, and its evidence is misattributed.
   - The value itself stays tracked as a residual of `exception.insufficient-attribution-evidence`, which is the 「缺货公告」 overlay that phase 4's ProductCard will own. So deleting loses no information.
   - If the group becomes empty, delete the file. If other `cart-button.*` tokens exist, keep them.
   - Run `pnpm tokens:build` and commit `dist/`. The freshness test must pass.
   - Don't hand-edit `governance/pending/phase-1.json`. Its provisional-token snapshot is refreshed at phase close.
3. Minor. In `packages/ui/src/cart-button/rules.md`, note that the forced 12px icon is asymmetric:
   - medium (22px button): 14→12px, ratio 0.636→0.545, reads about 14% smaller;
   - small (18px button): 11→12px, ratio 0.611→0.667, reads about 9% larger.

   Add the same note to the report's comparison table.

**Constraints.**
- Everything in `global-constraints.md` applies.
- TDD where it applies. For example, a contract or catalog test that fails while a `night` demo or state still exists isn't needed; removal is verified by the catalog test and the absence of the baseline.
- Run the full list in `component-standard.md` §9 before committing.
- No other baseline may change.
- Chinese commit message, no trailers, `git add`/`git rm` specific paths only.
- Append a "Fix round 1" section to `task-5-report.md`: what you changed, the commands and their output, and that there are no other baseline changes (`git diff --stat 0380443 HEAD -- '*.png'`).
