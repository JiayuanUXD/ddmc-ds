# Task 7 — fix round 1 brief (controller)

The Task 7 review (commits 9098b32..8568485) found two Important issues and three Minor ones. The report is `task-7-report.md`.

## 1. (Important) The checkmark icon has a ring; recoloring it doesn't hide it
`SelectButtonOption.tsx:73` renders `Check 2` with the class `icon-inverse`. Every "check" icon in the library bundles a container: `Check 1` has a rounded square, `Check 2` a circle, `circle-Check` a rounded square, and `Lock check` a padlock. At zoom, the white-recolored ring is clearly visible on the green and gold fills. The Task 6 precedent P3-R10 bans recoloring as a way to hide a ring.

**Ruling P3-R12:** add a bare-glyph icon family named **`Checks`**, the counterpart of `Pluses`/`Minuses`.
- Create `packages/ui/src/icon/svg/Checks/{12,16,24,32}.svg`. Each file keeps only the `<path>` of the same-size `Check 2/<size>.svg` and drops its `<circle>`. The viewBox, stroke, linecap and linejoin stay exactly as in `Check 2`. The path's source of truth is ddds's bare checkmark at `~/App/ddds/src/components/选择按钮/选择按钮.tsx:46` (`M2 7.5L5 11L9 3`, no ring). Cite it in `rules.md`.
- Regenerate `names.ts` with `pnpm --filter @ddmc-ds/ui gen:icons`. The icon count goes from 200 to 201; update any test or doc that hard-codes the count.
- Swap `SelectButtonOption.tsx:73` to `Checks`. Remove the recolor rationale comment (lines ~70–72) and the matching claim in `select-button/rules.md` (~123–135).
- The affected SelectButton baselines will change. That's intended: regenerate them, open each one, and confirm the check is bare with no halo. No other baselines may change.

## 2. (Important) The Switch transition is invalid CSS and never animates. Fix the root cause in the tokens
`Switch.tsx:60` builds `${vars.motion.duration.normal}ms`, which becomes `var(--motion-duration-normal)ms`. That isn't a valid `<time>`, so the computed `transitionDuration` is `0s`. The root cause is `packages/tokens/src/semantic/motion.json`: `motion.duration.*` are `$type: "number"`, so their CSS variables are unitless (`--motion-duration-normal: 200;`). Every other dimension token carries its unit inside the variable.

**Ruling P3-R11:** change the motion durations to the DTCG `duration` type.
- In `motion.json`, set `motion.duration.{fast,normal,slow}` to `$type: "duration"` with values in ms, so the CSS output is `--motion-duration-normal: 200ms;`. Use whatever `$value` form the build supports: `"200ms"`, or DTCG `{ "value": 200, "unit": "ms" }`. Add support to `packages/tokens/scripts/build.ts` (`cssValue`, and the type validation/zod schema if types are validated) so a duration emits with its unit.
- Figma export (`dist/figma/*.json`): keep durations as plain numbers in milliseconds, since Figma variables have no duration type. Check how the export maps types, and make sure `dist/figma` output for these three tokens stays numerically identical.
- `token-values.ts` and any JS consumer of raw values: make sure nothing breaks. Grep `motion` across `packages/*/src` and `apps/*/src`.
- Docs: `apps/docs/src/data/tokens.ts:200` appends `ms` for display, which would now show `200msms`. Fix it, and check `MotionScale.tsx`.
- `Switch.tsx`: use `var(--motion-duration-normal)` directly through `vars.motion.duration.normal`, with no suffix.
- Add a browser test asserting the Switch thumb's computed `transitionDuration` is non-zero and `transitionProperty` includes `transform`, so this regression can't recur silently.
- Run `pnpm tokens:build` and commit `dist/`. The freshness tests must pass. `pnpm lint:tokens` must pass; check that no TL_ rule misfires on the `duration` type.

## 3. (Minor)
- Add one line to `select-button/rules.md`: the 16px `选择按钮` instances in Figma (`fig.xml:9668-9669`) are a progress-node reuse in 我的页 福利积分, not a SelectButton size variant.
- The `SelectButtonOption` atom has no consumer yet. Add one line to its `rules.md` saying Cell's 单选按钮 type is the intended first consumer (see `cell/rules.md:32-34`).

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- TDD for item 2: the build test for duration output, then the browser transition test.
- Before committing, run the full list in `component-standard.md` §9.
- Commits: Chinese messages, no trailers, `git add` specific paths only.
- Append a "Fix round 1" section to `task-7-report.md` with:
  - what changed;
  - the commands and their output;
  - the changed baselines, each confirmed as opened and checked;
  - proof that `dist/figma` is numerically unchanged for the motion tokens.
