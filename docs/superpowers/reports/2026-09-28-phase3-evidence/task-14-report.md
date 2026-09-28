# Task 14 report — 现有组件改造与状态核对

Repo `~/App/ddmc-ds`, branch `main`. Started fresh from `9ca36a1` (previous attempt died before writing anything, confirmed clean working tree at start). Other sessions committed concurrently to this same branch while this task ran (see Concerns); none of their paths overlapped with the files touched here.

Commits (chronological, interleaved with two concurrent commits `8332b32`/`be6e091` from another session that this task did not create and did not touch):

1. `c635d50` fix(ui): Cell 交互结构重做——整行与尾部按钮不再同时可交互
2. `1eb7227` feat(ui): Cell 补齐右侧开关/单选按钮类型
3. `b62d41a` fix(ui): Sheet 关闭按钮触控热区扩到 44px
4. `413c34b` test(tokens): 核对 7 组预登记组件值，补 token 组不变式回归测试
5. `59e736e` docs(ui): ui 层组件状态核对——24 个标 stable，11 个标 draft 并写明原因
6. `3f3e964` docs(ui): 修正 cell/rules.md 一处中英混杂措辞（self-review cleanup, see below）

## What was implemented

1. **Cell interaction rework** (`packages/ui/src/cell/Cell.tsx`) — replaced the old `<div onClick>` + nested `<Button>` compromise with a single-interactive-element design (task-14-rulings.md ruling 1).
2. **Cell trailing types** — added `trailing="switch"` (wraps `Switch`) and `trailing="select-button"` (wraps `SelectButtonOption`), completing the deferral noted in `cell/rules.md` since Task 7 landed both dependencies (ruling 2).
3. **`SelectButtonOption`** gained an optional `'aria-label'?: string` prop (it had none) so Cell can give the radio an accessible name.
4. **Sheet close button** (`packages/ui/src/sheet/Sheet.tsx`) — touch target expanded to 44×44 via padding + negative margin, asymmetric left/right split to stay inside the clipped body (ruling 3).
5. **Token-group verification** (ruling 4) — audited all 7 pre-registered groups; found no violations; added two regression tests.
6. **ui-layer status pass** (ruling 5) — 24 contracts flipped to `stable`, 11 stay `draft` with a documented reason in each `rules.md`.

## Cell interaction design, per combination

Design rule now applied uniformly: **exactly one element in the row is ever interactive.**

| `trailing` | callbacks present | Row element | Trailing element | Rationale |
|---|---|---|---|---|
| `button` | `onPress` (regardless of `onButtonPress`) | `Pressable` (real `<button>`, full row) | `Button` rendered with `onPress={undefined}` → auto-degrades to a non-focusable `<span>` (Button's existing P1-R11(a) logic, `Button.tsx` lines 110-116) | Row wins; button is forced inert so no nested `<button>` ever exists |
| `button` | only `onButtonPress` | plain `<div>`, no `onClick` | real `Button` (`onPress={onButtonPress}`) | Button is the only interactive element |
| `button` | neither | plain `<div>` | `Button` with `onPress={undefined}` → inert `<span>` | Nothing focusable (P1-R11) |
| `switch` | any (`onPress` ignored) | always plain `<div>`, never `Pressable` | `Switch` (always a real `<button role="switch">`, `aria-label={title}`) | The switch is unconditionally the row's interactive element — a value-holding control must never be made inert by a competing row click |
| `select-button` | any (`onPress` ignored) | always plain `<div>` | `SelectButtonOption` (`role="radio"`, `aria-label={title}`; disabled when `radioState="disabled"`) | Same reasoning as `switch` |
| `default` | `onPress` | `Pressable` | plain text+arrow (no interactive element there) | unchanged from before |
| `default` | none | plain `<div>` | plain text+arrow | unchanged from before |

Key implementation detail: `renderTrailing()`'s `button` branch computes `onPress={onPress != null ? undefined : onButtonPress}` — this single expression produces all three `button`-trailing rows in the table by reusing `Button`'s own existing inert-fallback, so Cell never re-implements "no callback → not focusable" itself. The old `stop`/`stopPropagation` helper was deleted: since the row and a *real* trailing button can now never coexist, there is nothing left to stop from bubbling.

For `switch`/`select-button`, the row is unconditionally non-Pressable even if the caller also passes `onPress` — verified by a dedicated test (`Cell trailing="switch"...: 即使整行传了 onPress，整行仍然不是 Pressable`). This is an asymmetric design versus the `button` case (documented in `cell/rules.md`): a `Button` can be safely degraded to a static label because it is a pure action trigger, but degrading `Switch`/`SelectButtonOption` would strip a value-holding control of all functionality, which is worse than a `onPress` prop that silently does nothing.

## New trailing types, ddds citations

Both read from `~/App/ddds/src/components/Cell/Cell.tsx` (read-only):

- **`switch`**: ddds lines 67-73 —
  ```
  if (类型 === '开关') {
    return (
      <div onClick={e => e.stopPropagation()}>
        <开关 尺寸="中" active={开关Active} onChange={on开关Change} />
      </div>
    )
  }
  ```
  Ported as `<Switch size="medium" checked={switchChecked} onChange={onSwitchChange} aria-label={title} />`. The `stopPropagation` wrapper div is not carried over — the row never has an `onClick` for this trailing type, so there is nothing to stop.
- **`select-button`**: ddds lines 74-80 —
  ```
  if (类型 === '单选按钮') {
    return (
      <div onClick={e => { e.stopPropagation(); on单选Click?.() }}>
        <选择按钮 状态={单选状态} 类型={单选类型} />
      </div>
    )
  }
  ```
  Ported as `<SelectButtonOption state={radioState} type={radioTheme} onClick={onRadioPress} aria-label={title} />`. Defaults come from ddds's own destructuring defaults: line 53 `单选状态 = '未选中'` → `radioState = 'unselected'`; line 54 `单选类型 = '默认'` → `radioTheme = 'default'`.
- Accessible name: neither ddds control has one; task-14-rulings.md ruling 2 requires "an accessible name taken from the row title," so both are wired to `aria-label={title}`. `SelectButtonOption` had no `aria-label` prop at all before this task (its own rules.md predicted Cell would be its first real consumer) — added as an optional prop, default `undefined`, fully backward compatible with its existing standalone usage/tests.
- 活动条 (the cart/checkout promo-bar variant in the same ddds file) remains out of scope — unrelated visual structure, not part of ruling 2, unchanged from the existing deferral.

## Sheet close-button target measurements

`packages/ui/src/sheet/Sheet.tsx`. Icon stays 16×16 (`Icon name="Close" size={16}`), positioned via existing CSS `top: var(--space-18); right: var(--space-12)` (unchanged, `sheet.css`).

- `touchTargetExpansion(16)` = `(44 - 16) / 2` = **14px** each side, symmetric top/bottom.
- Right side: header's right edge is clipped by `.ddmc-sheet-body`'s `overflow-hidden`; only 12px of slack exists before the icon's `right: 12px` offset hits that boundary. `closeSlopRight = min(14, spaceToPx('12')) = 12`.
- Left side absorbs the 2px shortfall: `closeSlopLeft = 2×14 − 12 = 16`.
- Final hit box: width = 16 (icon) + 16 (left) + 12 (right) = **44px**; height = 16 + 14 + 14 = **44px**. Exactly at the `size.touch.min` floor, entirely inside the clip boundary (no wasted invisible hit-area that would be unreachable).
- Verified with a real `getBoundingClientRect()` measurement in `test/browser/overlays.test.tsx` (`关闭按钮触控热区至少 44×44`): `rect.width/height >= 44`, both true.
- Visual: byte-identical baselines (`sheet-auto`, `sheet-max85` unchanged in git diff — Sheet's screenshots do not appear in the diff at all, confirming zero pixel change).

## Token-group verification table (ruling 4)

All 7 groups checked against `packages/tokens/src/component/*.json` + `pnpm tokens:build` output. **No violations found; no fixes needed.**

| Group | Component kebab | Match? | `plannedComponent` left? | Deprecation correct? |
|---|---|---|---|---|
| `cart-button` | `cart-button` | yes, exact | no | n/a (never renamed) |
| `dialog` | `dialog` | yes, exact | no | n/a |
| `frenzy-price-tag` | `frenzy-price-tag` | yes, exact | no | n/a |
| `location-bar` | `location-bar` | yes, exact | no | n/a |
| `notice-bar` | `notice-bar` | yes, exact | no | n/a |
| `product-image-tag-single` → `product-image-tag` | `product-image-tag` | renamed correctly | no (removed on either file) | yes — all 8 fields in `product-image-tag-single.json` carry `deprecated: { replacedBy: "product-image-tag.<field>", since: "2026-09-27" }`, and each `$value` is a `{...}` reference to that same replacement field (verified value-for-value) |
| `tab` → `tabs` | `tabs` | renamed correctly | no | yes — `tab.json`'s one field (`padding-x-two-col`) carries `deprecated: { replacedBy: "tabs.padding-x-two-col", since: "2026-09-27" }`, value is a reference to the same |

This was already fully correct going into this task (the renames were done correctly in Task 8 and Task 12 respectively, per their own rulings). Regression tests were added anyway (`apps/docs/test/component-tokens.test.ts`), since ruling 4 explicitly asks for a test that "encodes this invariant going forward," not just a one-time manual check:

1. No `componentTokenGroups()` entry with a `plannedComponent` may have a `plannedComponent.name` that matches any landed contract's `name` (across all layers) — guards against forgetting to remove `plannedComponent` when a component lands (exactly the class of bug already fixed for `location-bar`/`notice-bar`/`product-image-tag`/`tabs` in earlier tasks).
2. For every `ui`/`biz` contract that has a matched component-token group, the group's `kebabName` must equal the last path segment of the contract's `source` field.

Both pass on the current repo state (8/8 tests green in `component-tokens.test.ts`, including 6 pre-existing).

## Status table (ruling 5)

Criteria: (a) visual compared with ddds — evidence in the task-5..13b report tables, or phase-1 evidence; (b) demos cover every variant/state (enforced structurally by the catalog test); (c) interactive components have click+keyboard browser tests. All three must hold for `stable`.

Searched for phase-1 comparison evidence in `docs/superpowers/reports/2026-09-25-phase1-acceptance.md`, `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md`, `.superpowers/sdd/2026-09-25-phase1-pdp-slice/` (does not exist in this repo), and `governance/evidence/`, `governance/decisions/`. None contain a per-component, property-level ddds comparison table for the phase-1 components — only command-output records and decision logs. Per ruling 5, "absence of evidence means draft."

### stable (24)

| Component | (a) evidence | (b) | (c) |
|---|---|---|---|
| Badge | task-5-report.md §"Badge" | catalog test | click+keyboard n/a (no callbacks) — but interactive parent usage tested elsewhere |
| CartButton | task-5-report.md §"CartButton" | catalog test | `components.test.tsx` "CartButton 交互" |
| Dialog | task-10-report.md §7 "Dialog" | catalog test | `overlays.test.tsx` "Dialog（弹窗）" — click, Escape, Tab-trap, focus restore |
| Menu | task-10-report.md §7 "Menu" | catalog test | `overlays.test.tsx` "Menu（菜单）" — arrow keys, Enter/Space, Escape |
| Tag | task-8-report.md §"Tag（扩展部分）" | catalog test | non-interactive |
| ProductImageTag | task-8-report.md §"ProductImageTag" | catalog test | non-interactive |
| FrenzyPriceTag | task-8-report.md §"FrenzyPriceTag" | catalog test | non-interactive |
| PriceTextTag | task-8-report.md §"PriceTextTag" | catalog test | non-interactive |
| NoticeBar | task-9-report.md §"NoticeBar" | catalog test | `components.test.tsx` "NoticeBar 交互" — click+Enter/Space, 44px |
| Notification | task-9-report.md §"Notification" | catalog test | `components.test.tsx` "Notification 交互" |
| QuantityControl | task-6-report.md §"QuantityControl" | catalog test | `components.test.tsx` "QuantityControl 交互" |
| Stepper | task-6-report.md §"Stepper" | catalog test | `components.test.tsx` "Stepper 交互" |
| SelectButton | task-7-report.md §"SelectButton/SelectButtonOption" | catalog test | `components.test.tsx` "SelectButton 交互" — arrows, Space |
| Switch | task-7-report.md §"Switch" | catalog test | `components.test.tsx` "Switch 交互" |
| TabBar | task-11-report.md §"TabBar" | catalog test | `components.test.tsx` "TabBar 交互" — arrows, roving tabindex |
| LocationBar | task-11-report.md §"LocationBar" | catalog test | `components.test.tsx` "LocationBar 交互" |
| Tabs | task-12-report.md §"Tabs" | catalog test | `components.test.tsx` "Tabs 交互" |
| SegmentedFilter | task-12-report.md §"SegmentedFilter" | catalog test | `components.test.tsx` "SegmentedFilter 交互" |
| Input | task-13a-report.md §"Input" | catalog test | `components.test.tsx` "Input 交互" |
| TextArea | task-13a-report.md §"Input"/"TextArea" | catalog test | `components.test.tsx` "TextArea 交互" |
| Keyboard | task-13a-report.md §"Keyboard" | catalog test | mockup-only, no callbacks (contract summary says so explicitly) |
| Swiper | task-13b-report.md §6.1 | catalog test | `swiper.test.tsx` — hover/focus pause autoplay; no keyboard slide-nav exists in ddds/antd either, noted as N/A rather than a gap |
| ImageViewer | task-13b-report.md §6.2 | catalog test | `overlays.test.tsx` "ImageViewer" — click, Escape, focus |
| InfiniteScroll | task-13b-report.md §6.3 | catalog test | `infinite-scroll.test.tsx` |

### draft (11) — reason recorded in each `rules.md` under `## 组件状态：draft`

| Component | Missing | Note |
|---|---|---|
| Button | (a); also (c) is thin — "Button 交互" only tests click, not Enter/Space (Pressable's identical-structure test is circumstantial, not direct) | phase-1 origin |
| Cell | (a) for the pre-existing `default`/`button`/`avatar` shapes (this task's own additions *do* have citations + tests, noted in its rules.md) | phase-1 origin; this task improved (c) to fully pass |
| HomeIndicator | (a) | phase-1 origin; non-interactive |
| Icon | (a) for the bulk-imported majority of 207 icons — only individually-recreated families (`Minuses`, `Checks`, `TriangleUp/Down`, `Shift`/`Shift filled`/`Backspace`, etc.) have per-glyph ddds citations | phase-1 origin |
| NavBar | (a); **and (c) — a real gap found during this audit: zero real browser interaction tests exist (only SSR structural checks in `test/components.test.tsx`)** | see Concerns |
| Pressable | (a) — no ddds source exists to compare against at all (it's a phase-1 abstraction); ruling 5 applies the rule uniformly rather than carving out an exception | (b)(c) fully satisfied |
| Sheet | (a) | phase-1 origin; this task's touch-target work doesn't produce a full property table |
| Squircle | (a) | phase-1 origin; non-interactive |
| StatusBar | (a) | phase-1 origin; non-interactive |
| TitleTag | (a) — unlike sibling `Tag`, never touched by Task 8 or any later task | phase-1 origin |
| Toast | (a); `onClose` fires on auto-dismiss, not a user press, so (c)'s click/keyboard dimension doesn't apply | phase-1 origin |

Total: **24 stable, 11 draft**, all 35 ui-layer contracts accounted for. biz/blocks contracts untouched (phase 4, per ruling).

A regression test (`tools/structure/test/status-pass.test.ts`) now enforces: every `draft` contract's `rules.md` contains the literal heading `## 组件状态：draft`; every non-draft contract's `rules.md` does not. 36/36 pass.

## TDD evidence

Wrote all five required tests first and ran them, confirmed red, before touching implementation:

1. **Cell combination tests** (`components.test.tsx`) — before Cell.tsx changed: 6 failures (3 Cell combination assertions wrong element/tag, 3 Sheet/other — see below), including `expected 'BUTTON' to be 'DIV'` for the switch-trailing "row must never be Pressable" case and a straight `expected 16 to be greater than or equal to 44` for Sheet.
2. **Cell switch/radio trailing tests** — same run; failed because `trailing="switch"`/`"select-button"` fell through to the `default` render branch (unrecognized value), so `getByRole('switch'|'radio', ...)` never matched.
3. **Sheet close-button size test** — failed with the icon's real (unexpanded) 16×16 box.
4. **Token-group invariant test** — written and run; passed immediately (no red phase) because the 7 groups were already correct going into this task — a first-run pass here is a genuine finding (no defect to fix), not a process skip; noted explicitly rather than silently claiming a fake red/green cycle.
5. **Status-pass consistency test** — failed for 33/35 contracts on first run (none had a status marker yet, since this test was written before any `rules.md` was touched); after adding markers to 11 files and flipping status on 24 contracts, all 36 assertions pass.

Full red-run transcript (first command): `Test Files 2 failed (2) / Tests 6 failed | 324 passed (330)` in `packages/ui`.

After implementation, iterated with focused runs (`components.test.tsx`, `overlays.test.tsx`, `status-pass.test.ts`, `component-tokens.test.ts` individually) until each was green, then ran the full lists below once before each commit.

## Full-suite results (final state, after all 6 commits)

- `pnpm -r run typecheck` — exit 0, all 11 workspace projects "Done".
- `pnpm -r run test` — exit 0. `packages/tokens` 124, `tools/governance` 70, `tools/token-lint` 124, `packages/ui` 1129, `tools/figma` 373, `packages/biz` 86, `packages/blocks` 138, `tools/structure` 652, `packages/page` 236, `apps/export` 48, `apps/docs` 302 — all passed, zero failures.
- `pnpm lint:tokens` — "检查了 284 个文件，没有发现写死的数值。"
- `pnpm check:pages` — "检查了 1 个页面，没有发现问题。"
- `pnpm manifest` — "608 个设计变量、39 个组件、10 个楼层/骨架、1 个页面。"
- `pnpm export product-detail` — "721 KB / 2048 KB（余量 1327 KB）"，exit 0.
- `pnpm docs:build` — exit 0 (built in 511ms; the pre-existing >500KB chunk-size advisory is unrelated to this task, same as noted in phase-1 acceptance).

One transient failure during a full-suite run: `Swiper 交互 > autoplay 开启时悬停...` failed once under parallel-package load (a 220ms hover-then-assert timing window), then passed both in isolation and on the next full run. Not caused by anything in this task (Swiper was never touched); noted as pre-existing flakiness, not fixed here (out of scope).

## Baselines

- **Cell.** `cell-button` changed — 162 pixels (1%) differ, confined to the "设置" pill's anti-aliased edges (`bbox (324,18)-(366,43)` in the 375×61 image). Cause: removing the now-unnecessary `<div onClick={stop}>` wrapper changes the flex-layout sub-pixel rounding of the Button's box by a fraction of a pixel; both crops were zoomed 8× and visually compared side by side — no perceptible difference, same green pill, same glyph shapes, same position to the eye. Accepted and updated. `cell-default`, `cell-with-trailing-info`, `cell-avatar` — byte-for-byte unchanged (git shows no diff for those PNGs).
- **Cell new baselines** (from the two new trailing-type demos only, as required): `cell-switch` (a settings-style row with the ON toggle) and `cell-select-button` (two address rows, one filled green check / selected, one empty ring / unselected) — both opened and visually inspected, match the intended design.
- **Sheet.** Zero baseline changes — `sheet-auto`/`sheet-max85` do not appear in the git diff at all (confirmed byte-identical), consistent with the touch-target expansion being invisible (padding/negative-margin cancel out; only the interactive hit box grew).
- No other component's baseline changed (confirmed via `git diff --stat` scoped to `__screenshots__/`).
- Stray failure-run PNGs (auto-captured by the browser test runner on the early red-phase failures, landing directly in `__screenshots__/` instead of `.vitest-attachments/`) were found and deleted before committing: 5 under `components.test.tsx/`, 1 under `overlays.test.tsx/`, 1 under `swiper.test.tsx/` (from the transient flake). `.vitest-attachments/` directories (gitignored) were also cleared repeatedly as they accumulated across runs.

## Files changed (46 total, across 6 commits)

**Cell rework + trailing types:**
- `packages/ui/src/cell/Cell.tsx`, `cell.contract.ts`, `cell.demos.tsx`, `rules.md`
- `packages/ui/src/select-button/SelectButtonOption.tsx`, `rules.md`
- `packages/ui/test/browser/components.test.tsx`
- `packages/ui/test/browser/__screenshots__/components.test.tsx/cell-button-chromium-darwin.png` (updated), `cell-switch-chromium-darwin.png` (new), `cell-select-button-chromium-darwin.png` (new)

**Sheet:**
- `packages/ui/src/sheet/Sheet.tsx`, `rules.md`
- `packages/ui/test/browser/overlays.test.tsx`

**Token invariant:**
- `apps/docs/test/component-tokens.test.ts`

**Status pass:**
- 24 `*.contract.ts` files (status flip only): badge, cart-button, dialog, frenzy-price-tag, image-viewer, infinite-scroll, input, keyboard, location-bar, menu, notice-bar, notification, price-text-tag, product-image-tag, quantity-control, segmented-filter, select-button, stepper, swiper, switch, tab-bar, tabs, tag, text-area
- 11 `rules.md` files (added `## 组件状态：draft` section): button, cell, home-indicator, icon, nav-bar, pressable, sheet, squircle, status-bar, title-tag, toast
- `tools/structure/test/status-pass.test.ts` (new)

None of the 46 files overlap with the concurrent session's listed areas (`packages/tokens/src/component/status-bar.json` + `dist/`, Toast CSS, `tools/figma/src/proxy/design-context.ts`, `packages/page` test temp-dir cleanup, an icon name with a Cyrillic letter). `git status` was checked before every `git add`; only the exact paths above were ever staged; `git add -A`/`git add .`/`git commit -a` were never used; no `git stash`.

## Self-review

Read the full diff of every commit after writing it (`git diff --stat`/full diff on each touched file) before moving to the next step. Found and fixed during review:

- Two spots of English words dropped mid-Chinese-sentence in the new `rules.md` prose ("press target" in `toast/rules.md`, "touch 过" in `title-tag/rules.md`, "decision" in `cell/rules.md`) — all corrected; the last one landed after `59e736e` and got its own small follow-up commit (`3f3e964`) rather than an amend.
- Confirmed the `Cell`/`Sheet` diffs against the pre-task originals contain exactly the intended logic changes (no accidental reformatting or unrelated edits) via line-by-line `git diff` review.
- Verified the 24 status-flip commits changed exactly one line each (`sed` was scoped to files individually, spot-checked three at random).
- Verified no file outside this task's scope was ever staged, in particular `packages/page/test/node-safe-core.test.ts` (a concurrent session's change) was left untouched through all 6 commits.
- Confirmed `SelectButtonOption`'s new `aria-label` prop is additive/optional and its existing tests (`select-button.test.tsx`) still pass unmodified.

## Concerns

1. **NavBar has no real interaction tests.** Discovered during the status audit: `NavBar`'s contract declares four callbacks (`onBack`, `onRightTextPress`, `onCartPress`, `onSharePress`), but its only test coverage (`packages/ui/test/components.test.tsx`) is SSR (`renderToStaticMarkup`) structural checks — whether a `<button>` tag appears or not — never a real click or keyboard event asserting a callback actually fires. This is the same class of gap Task 14 was chartered to fix for `Cell`, but the brief/rulings never name `NavBar`, so it was left as `draft` with the reason recorded rather than fixed here (would be scope creep on an unrelated component). Worth a follow-up task.
2. **Button lacks its own keyboard test.** `components.test.tsx`'s "Button 交互" only covers click (+ disabled); Enter/Space activation is only proven indirectly via `Pressable`'s identical native-button mechanism. Noted in `button/rules.md`'s status section; not fixed here (Button's status was already blocked on missing (a) evidence regardless).
3. **Icon's ddds-fidelity coverage is uneven.** A handful of icon families have been individually re-derived from ddds geometry with line citations (across tasks 6, 7, 12, 13a); the bulk of the 207-icon library was a phase-1 batch import never checked glyph-by-glyph. `Icon` stays `draft` for this reason; closing it is a larger, separate effort (sampling or full audit).
4. **Pressable has no ddds source to compare against.** It's a phase-1 abstraction with no Figma/ddds counterpart (fully caller-styled). Ruling 5 was applied uniformly rather than inventing a carve-out, so it stays `draft` pending an explicit design-owner call on whether "no visual source" should exempt a component from the comparison-table requirement.
5. **Concurrent-session interference: none observed.** Two commits from another session (`8332b32` tokens fix, `be6e091` StatusBar fix) landed on `main` while this task was running, touching `packages/tokens/src/component/status-bar.json`/`dist/`, `packages/ui/src/status-bar/StatusBar.tsx`, several StatusBar/SecondaryTemplate baselines, and `packages/ui/test/components.test.tsx` (added 5 lines to the old SSR test file). None of these paths were touched by this task; `packages/page/test/node-safe-core.test.ts` was also modified by a session (matching the announced "packages/page test temp-dir cleanup" area) and was left untouched throughout. All full-suite runs after these commits landed remained green.
