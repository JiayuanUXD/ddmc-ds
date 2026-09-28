# Task 8 — fix round 1 brief (controller)

The Task 8 review (commits 98a28c1..32de4d4) found three Important issues and some Minor ones. The report is `task-8-report.md`.

## 1. (Important) PromoBar card width: the chevrons moved about 5px
**Root cause** (confirmed live by the reviewer): `packages/blocks/src/promo-bar/index.tsx` puts `mx-page-gutter mt-page-gutter` on `OptionalPressable`. That renders a `<button>`, which shrink-wraps to its widest row instead of filling the container. When the Tag adoption made the 领券 row's chips wider, the card grew, and every row stretched with it, so all three chevrons moved.

The shrink-wrap itself is a phase-1 bug: the card was never full width. `packages/blocks/src/service-bar/index.tsx` has the same structure.

**Ruling P3-R15:** fix both blocks the way `packages/ui/src/cell/Cell.tsx:123` already does.
- Move `mx-page-gutter mt-page-gutter` onto a plain wrapping `<div>`.
- Add `w-full` to the `OptionalPressable`.
- The reviewer measured that `w-full` alone, with the margin left on the button, overflows the viewport by 9px. The wrapper-div version is correct.

**Verification:**
- Measure both cards in a real render (`getBoundingClientRect` in a browser test, or the docs preview). After the fix, each card's width must equal the container width minus 2× the page gutter.
- In the product-detail page render, PromoBar's and ServiceBar's right edges must line up with the neighbouring full-width cards.
- Add a browser test asserting full width for both blocks, so this can't regress.
- The affected baselines will change (`promo-bar-default`, `service-bar-default`, and any template or page screenshot that contains them). This is intended: it fixes the phase-1 shrink-wrap. Open each changed baseline, and list each one in the report with a zoomed before/after crop.

## 2. (Important) Token manifest shipped in the runtime bundle
`packages/ui/src/contract/token-ref.ts:41` eagerly imports `@ddmc-ds/tokens/tokens-lite.json`, and every contract imports the contract barrel. The reviewer found the manifest strings (e.g. `add-to-cart-bar.ai-badge-radius`) and the validation messages inside `dist-html/product-detail.html`. Checking that a path exists is authoring-time validation; the runtime only needs the path → CSS-var mapping.

**Ruling P3-R16:**
- The runtime contract schema checks token paths syntactically only (a dotted kebab path).
- Existence and `$type` checks against the manifest move to node-side validation. Suggested design: the validator (`packages/page`, run by `check:pages` and the tests) supplies the manifest to the check, for example through the existing contract-level `checks` / PageCheck context, or an equivalent injection. That way no ui runtime module imports the manifest.
- `resolveTokenVar` becomes manifest-free.

**Tests must still prove:**
- a non-token path is rejected, now by the validator / `check:pages`;
- a wrong-`$type` path is rejected;
- demos in the ui catalog are still checked against the manifest (call the node-side check from the ui unit tests).

**Verify:**
- `pnpm export product-detail`: size goes back towards 706 KB, and `grep -c 'add-to-cart-bar.ai-badge-radius' dist-html/product-detail.html` returns 0.
- Report the docs entry chunk size. Restore the 700K budget if it fits; otherwise explain the remaining growth.

## 3. (Important) Wrong ddds citations in the comparison tables
In `task-8-report.md`, the `FrenzyPriceTag` table (report lines ~167–176) and the `PriceTextTag` table have wrong `file:line` pointers. The values are correct. Task 14 relies on these tables.
- Re-read `~/App/ddds/src/components/疯抢价标签/疯抢价标签.tsx` and `价格文字标签/价格文字标签.tsx` and correct every citation in both tables.
- Correct any citations in the two components' `rules.md` as well.
- The `ProductImageTag` table is correct; leave it.

## 4. (Minor)
- **Chip normalization.** Ruling P3-R13 (controller): PromoBar chips adopt Tag's Figma-backed `size="18"` spec (padding 6, radius 3, font 11). ddds `标签/rules.md:33-40` defines exactly 4 Tag sizes, and the old hand-rolled 4/2/12 values aren't one of them. Restate this reason in `promo-bar/rules.md` and in the report, replacing the false claim "can't be extended without breaking baselines". Adding a size is additive; the actual reason is Figma traceability.
- **ΔE merges.** Ruling P3-R14 (controller): keep both merges (#FFF0F0→#FFF5F5 ΔE 2.19 and #FFEFEF→#FFF5F5 ΔE 2.61). Label each one in its token `$description` as a manual merge above the automatic snap threshold (`tools/figma/snap-rules.json`, ΔE < 2), with its ΔE value, reversible by the design owner. Run `pnpm tokens:build` and commit `dist/`.

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- Use TDD for items 1 and 2.
- Run the full list in `component-standard.md` §9 before committing.
- Commits: Chinese messages, no trailers, `git add` specific paths only.
- Append a "Fix round 1" section to `task-8-report.md` covering:
  - what changed;
  - commands and their output;
  - changed baselines with crops;
  - the export size and the grep count;
  - the docs entry chunk size;
  - the corrected citations.
