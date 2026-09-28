# Task 6 — fix round 1 brief (controller)

The Task 6 review (commits 6b1c472..89ee6da) found one Important issue and some Minor ones. The report is `task-6-report.md`.

## 1. (Important) Stepper minus glyph has a ring that ddds doesn't have
Stepper uses the library icon `Minus`. Its SVG draws a rounded-square ring around the bar. ddds's Stepper minus is a bare bar: `~/App/ddds/src/components/步进器/步进器.tsx:26,28` (`MINUS_PATH_20`, `MINUS_PATH_12`). The plus beside it is the bare `Pluses` icon, so the two glyphs now look inconsistent.

Ruling P3-R10: add a bare-bar icon family **`Minuses`**, the counterpart of `Pluses`.
- Create `packages/ui/src/icon/svg/Minuses/{12,16,24,32}.svg`. Each file is the horizontal-bar part of the same-size `Pluses/<size>.svg`: same viewBox, stroke width, linecap and color attribute conventions. The two glyphs must match in weight at every size.
- Add all four sizes to mirror the `Pluses` family, even though Stepper uses only some of them. It's an asset family, and the Icon gallery shows families by size.
- Regenerate `names.ts` with `pnpm --filter @ddmc-ds/ui gen:icons`. Don't hand-edit it. The freshness test must pass.
- Switch Stepper's minus from `Minus` to `Minuses` (`packages/ui/src/stepper/Stepper.tsx`, around lines 62 and 114). QuantityControl keeps `circle-Minus`: its ring is faithful, because ddds 加减号 has a green ring.
- Update `stepper/rules.md`. Drop the "ring is acceptable" text and document the `Minuses` choice with its ddds source lines.
- Stepper baselines that show the minus will change. That is intended: regenerate them, open each one, and confirm the minus is now a bare bar matching the plus. No other baseline may change. Check with `git diff --stat 89ee6da HEAD -- '*.png'`.
- Icon count goes from 199 to 200. Update any test or doc that hard-codes 199, e.g. icon-related tests, the Icon `rules.md`, and the docs gallery tests if they assert a number.

## 2. (Minor) Stepper `max` default
There's no ddds basis for a ceiling. Make `max` default to unbounded (no ceiling); keep `min` = 1. Update the prop JSDoc, the contract description and `rules.md`. The `max-reached` demos set `max` explicitly.

## 3. (Minor) Stepper step-overshoot browser test
QuantityControl has one (`packages/ui/test/browser/components.test.tsx` ~1077–1082). Add the equivalent for Stepper: with a `step` that doesn't evenly divide the range, `onChange` receives the clamped value.

## Afterwards
Dismissing the user-facing follow-up chip about the ring is the controller's job, not yours.

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- Use TDD for items 2 and 3.
- Run the full list in `component-standard.md` §9 before committing.
- Commit messages in Chinese, no trailers, `git add` of specific paths only.
- Append a "Fix round 1" section to `task-6-report.md` covering: what changed, the commands and their output, and the list of changed baselines with confirmation that you opened each one.
