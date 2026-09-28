# Task 10 report — Dialog（弹窗）、Menu（菜单）

## 1. What was implemented

Two new `packages/ui` components, both mounted into the device container (`useDeviceContainer`) via `createPortal`, following the declarative `visible`/`onClose` pattern already established by `Sheet`/`Toast`:

- **`Dialog`** (`packages/ui/src/dialog/`) — full-screen modal covering ddds's three structures (feedback/confirm/input), with `title`/`description`/`actions`/`stackActions`/`scrollable`/`children` data props, `onClose`/`onAction({key})` callbacks. **Self-built, not an antd-mobile wrapper** (see §2).
- **`Menu`** (`packages/ui/src/menu/`) — nav-bar "more" dropdown, `items`/`arrowRight` data props, `onSelect({key})`/`onClose` callbacks. Self-built from the start (never an antd candidate).

Both ship with contract, demos, `rules.md`, `index.ts`, and are registered in `packages/ui/src/contracts.ts` and `packages/ui/src/index.ts`.

## 2. antd-vs-self-built decision (Dialog)

The brief specified `base: 'antd-mobile/Dialog'`. I read antd-mobile 5.43.0's actual Dialog implementation before writing any code, and found it cannot meet the rulings' a11y/focus requirements without reaching past its public API into undocumented internals — the §5.3 exit condition. Evidence (file paths relative to `node_modules/.pnpm/antd-mobile@5.43.0_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/antd-mobile/es/components/`):

| Requirement (task-10-rulings.md 裁决 3) | What antd-mobile actually exposes | Citation |
|---|---|---|
| `data-ddmc-component` marker on the root — not actually a blocker, see correction below | `withNativeProps` (`utils/native-props.js:14-19`) forwards any `data-*`/`aria-*` prop it's given, and `CenterPopup` itself is wrapped with `withNativeProps(mergedProps, ...)` (`center-popup.js:58`) — passing the marker straight to `CenterPopup` would reach the DOM. It's only dropped when going through `Dialog` because `Dialog`'s own function (`dialog.js:48-69`) hand-picks a fixed prop list into `React.createElement(CenterPopup, {...})` instead of spreading `...props`, so anything outside that list never reaches `withNativeProps` | `dialog/dialog.js:48-69`, `utils/native-props.js:14-19`, `center-popup/center-popup.js:58` |
| `aria-modal="true"` | Not settable anywhere — `NativeProps` only exposes 4 CSS custom properties | `dialog/dialog.d.ts:15` (`NativeProps<'--background-color' \| '--border-radius' \| '--max-width' \| '--min-width' \| '--z-index'>`) |
| `aria-labelledby`/`aria-describedby` | Not settable — the wrap div only receives `role`/`aria-label`, hardcoded by `Dialog` itself | `dialog/dialog.js:67-68` (`role: 'dialog', "aria-label": props['aria-label']`) forwarded to `center-popup/center-popup.js:81-82` |
| Escape closes | No keydown listener anywhere in the stack | `grep -n "keydown\|onKeyDown\|\.focus(\|addEventListener" dialog.js center-popup.js mask.js` → **zero matches** |
| Focus moves in on open / trap / restore on close | No `.focus()` call anywhere in the stack | same grep, zero matches |
| Three action tones (primary/secondary/danger) | `DialogActionButton` hardcodes `color: action.danger ? 'danger' : 'primary'` — every non-danger action is forced green; there is no public hook for ddds's black "secondary" tone | `dialog/dialog-action-button.js:18` |
| Mask click policy per structure | `closeOnMaskClick`/`closeOnAction` both default `false`, global booleans, not content-aware | `dialog/dialog.js:11-12` |

**Correction (fix round 1, P3-R18):** the first row above was rewritten. The original version said `Dialog` "only forwards a fixed allowlist of named props to `CenterPopup`... nothing else survives" and counted the missing `data-ddmc-component` marker as evidence for the §5.3 exit condition. Review found that overstated: `withNativeProps` does forward `data-*`/`aria-*` props, so the real limitation is specific to `Dialog`'s own hand-picked prop list (it doesn't spread `...props` into `CenterPopup`), not to antd's underlying architecture — and this repo already has a precedent for a marker that can't attach to the real popped-up DOM node (`Toast.tsx:27-30`'s placeholder `<span>`), so even a genuine block here wouldn't by itself have justified self-building. This row's requirement also isn't sourced from task-10-rulings.md 裁决 3 the way the table header implies (ruling 3 covers a11y/focus/mask behaviour, not observability markers) — the actual source is `docs/superpowers/specs/2026-09-24-ds-architecture-design.md:391` ("组件最外层元素带 `data-ddmc-component`"). The self-built decision itself is unaffected: it rests on the six other rows (aria-modal, aria-labelledby/describedby, Escape, focus, tone, mask policy), all still verified and unchanged, none of which `withNativeProps` or a direct `CenterPopup`/`Mask` composition solves — see `dialog/rules.md`'s "决策：自研而不是封装 antd-mobile" for the fuller fix-round-1 writeup, including why the thinner `CenterPopup`+`Mask` composition was separately considered and also rejected.

The only way to add the missing a11y/focus behavior would be `querySelector`-ing `.adm-dialog`/`.adm-center-popup-wrap` (undocumented, version-fragile internals) and manually driving focus/keydown from outside — exactly the "large-scale override of internal structure" §5.3 names as the exit condition. I built `Dialog` from scratch instead, keeping the external API identical to what an antd wrapper would have looked like (`visible`/`onClose`, mounted to the device container), so this is a drop-in decision, not a scope change. `dialogContract` has no `base` field, consistent with the architecture doc's convention for self-built components.

`Menu` was never a candidate: it doesn't appear in the architecture doc's §5.3 antd-wrapping candidate list, and neither `task-10-brief.md` nor `task-10-rulings.md` assign it a `base`. It was self-built from the start, not a fallback.

## 3. Mask behaviour (Dialog)

Decision: **mask click calls `onClose` unless the dialog has custom `children` (the input structure)**. Evidence from ddds `~/App/ddds/src/components/弹窗/rules.md`'s three worked examples: 反馈类 and 确认类 both pass `onMaskClick`; the 输入类 (input) example is the only one that omits it. I implemented this as `handleMaskClick` checking `children != null` (`Dialog.tsx:221-224`) rather than inferring from "confirm vs feedback," because the concrete ddds evidence points at the input structure specifically, not at "confirm." The ruling's parenthetical ("confirm-type dialogs often don't close on mask") is a general heuristic that ddds's own confirm example doesn't actually follow (its delete-confirmation dialog does close on mask) — I went with the literal, checkable evidence. Flagged in §12 (concerns) in case the controller intended the broader reading.

## 4. Triangle technique (Menu)

ddds's `Menu.tsx` (lines 20-24) draws the arrow with the classic CSS border trick: `borderLeft`/`borderRight: '7px solid transparent'` + `borderBottom: '6px solid <bg>'` — hard-coded border widths standing in for triangle geometry, which task-10-rulings.md 裁决 5 explicitly disallows. I used `clip-path: polygon(50% 0%, 0% 100%, 100% 100%)` on a plain `div` sized by two new component tokens, `menu.arrow-width` (14px = 7+7, matching ddds's effective base width) and `menu.arrow-height` (6px, matching ddds's border-bottom height) — see `Menu.tsx:198-202`. I did not use the alternative the ruling mentions (a rotated 45° square) because that technique is inherently equilateral and can't reproduce ddds's flatter 14×6 triangle; `clip-path` lets width and height vary independently, both driven by real design tokens.

## 5. TDD evidence

Tests were written first (contract/catalog expectations + full browser interaction suites for both components), then run to confirm red, then implementation followed. Captured red run (before `Dialog`/`Menu` existed):

```
FAIL |unit| test/contracts.test.ts > ... 包含全部组件的契约，包括 Sheet 与 Toast
AssertionError: expected [ 'Badge', 'Button', …(21) ] to deeply equal [ 'Badge', 'Button', …(23) ]
  - 'Dialog', 'Menu' missing from received array

FAIL |browser (chromium)| test/browser/overlays.test.tsx [ test/browser/overlays.test.tsx ]
Error: Failed to import test file .../overlays.test.tsx
Caused by: TypeError: Failed to fetch dynamically imported module
  (import { Dialog } from "../../src/dialog/Dialog.js" — file did not exist yet)

Test Files  2 failed | 2 passed (4)
     Tests  1 failed | 297 passed (298)
```

After implementing `Dialog`, then `Menu`, then fixing the issues found along the way (see §11), the same file set is fully green (§6).

## 6. Full-suite results

Component-standard §9 checklist, run once against the final combined state (after both components landed):

| Check | Result |
|---|---|
| `pnpm -r run typecheck` | 11/11 packages, clean |
| `pnpm -r run test` | all packages green; `packages/ui`: **31 test files / 794 tests passed** |
| `pnpm lint:tokens` | 250 files scanned, 0 hard-coded values |
| `pnpm check:pages` | 1 page, 0 issues |
| `pnpm manifest` | 583 design variables, **29 components** (was 27), 10 blocks/templates, 1 page |
| `pnpm export product-detail` | 714 KB / 2048 KB budget, passes |
| `pnpm docs:build` | builds clean (exit 0) |

`packages/ui` interaction-test summary: Dialog — open/markers, action callback + no-auto-close, P1-R11 inert actions, mask-closes (no children) / mask-inert (children), Escape, focus-in (with actions / without actions), Tab/Shift+Tab trap, focus-restore. Menu — open/markers/first-item focus, ArrowUp/Down wrap, Home/End, Enter+Space select without auto-close, Escape-closes-and-restores, outside-click-closes-and-restores, P1-R11 inert items.

One flaky, non-deterministic screenshot-capture timeout ("Could not capture a stable screenshot within 5000ms") was observed twice across ~15 repeated runs, always on `dialog：multi-actions`, always resolved by a bare re-run; I verified the underlying baseline PNG is byte-identical (`md5`) across passing runs, confirming it's a capture-timing flake under load, not a rendering/animation issue in the component (Dialog has no CSS transitions).

## 7. ddds comparison tables

### Dialog — vs `~/App/ddds/src/components/弹窗/弹窗.tsx` (node `3873:17915`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| Card width | `320` — 弹窗.tsx:147 | `dialog.width` (new) | 320px | exact |
| Card bg | `light.white` (#FFFFFF) — 弹窗.tsx:148 | `color.bg.card` (reuse) | #FFFFFF | exact |
| Card radius | `12` — 弹窗.tsx:149 | `radius.12` (reuse, className `rounded-12`) | 12px | exact |
| Overlay | `rgba(0,0,0,0.5)` — 弹窗.tsx:137 | `color.overlay.mask` (reuse) | rgba(0,0,0,0.5) | exact |
| Content padding top | `32` — 弹窗.tsx:161 | `space.32` (reuse, `pt-32`) | 32px | exact |
| Content padding x | `24` — 弹窗.tsx:162-163 | `space.24` (reuse, `px-24`) | 24px | exact |
| Content gap | `hasInput ? 16 : 8` — 弹窗.tsx:166 | `space.16`/`space.8` (reuse) | 16px / 8px | exact |
| Card-level gap (content↔actions) | `32` — 弹窗.tsx:153 | `space.32` (reuse) | 32px | exact |
| Text-section gap | `8` — 弹窗.tsx:174 | `space.8` (reuse) | 8px | exact |
| Text-section / input width | `272` — 弹窗.tsx:171,211 | *(none — derivable)* | `w-full` inside 320−24×2 padded box | equivalent, not duplicated (see rules.md) |
| Title style | weight 500 / 16px / 18px, `dark.black90` — 弹窗.tsx:182-186 | `text.header.16` + `color.text.primary` (reuse) | 500/16/18, #1A1A1A | exact |
| Description (with title) | weight 400 / 16px / 22px — 弹窗.tsx:196-198 | `text.paragraph.16` (reuse) | 400/16/22 | exact |
| Description (no title) | weight 500 / 16px / 22px — 弹窗.tsx:196-198 | `dialog.description-strong` (new) | 500/16/22 | exact |
| Description scrollable max-height | `240` — 弹窗.tsx:192 | `dialog.description-max-height` (new) | 240px | exact |
| Input box width/bg/radius/padding | `272`/`dark.black4`/`6`/`12` — 弹窗.tsx:211-214 | `w-full` + `color.bg.page` + `radius.6` + `space.12` (reuse) | #F5F5F5, 6px, 12px | exact (width via layout, see above) |
| Input text | weight 400/16px/22px, `dark.black70` — 弹窗.tsx:226-229 | `text.paragraph.16` + `color.text.secondary` (reuse) | 400/16/22, #4D4D4D | exact |
| Button padding | `'12px 24px'` — 弹窗.tsx:45 | `space.12`/`space.24` (reuse) | 12px/24px | exact |
| Button text | 16px/24px — 弹窗.tsx:47-48 | `dialog.button-text` (pre-registered) | 16px/24px | exact |
| Button weight — secondary | `400` — 弹窗.tsx:20 | `dialog.button-text` (regular) | 400 | exact |
| Button weight — primary/danger | `600` — 弹窗.tsx:19,21 | `dialog.button-text-strong` (new) | 600 | exact |
| Button color — primary | `accentGreen.primary` #00B740 — 弹窗.tsx:19 | `color.brand.default` (reuse) | #00B740 | exact |
| Button color — secondary | `dark.black90` #1A1A1A — 弹窗.tsx:20 | `color.text.primary` (reuse) | #1A1A1A | exact |
| Button color — danger | `accentRed.primary` #FF3133 — 弹窗.tsx:21 | `color.status.error` (reuse) | #FF3133 | exact |
| Button divider (every button) | `0.5px solid dark.black4` — 弹窗.tsx:25,44 | `size.0-5` + `color.border.subtle` (reuse) | 0.5px, #F5F5F5 | exact |
| Two-button vertical divider | width `1`, height `56` — 弹窗.tsx:110-111 | `size.1` (reuse) + `dialog.action-row-height` (new) | 1px × 56px | exact |
| `role="dialog"` | 弹窗.tsx:143 | n/a (structural) | `role="dialog"` | exact, plus `aria-modal`/`aria-labelledby`/`aria-describedby` added (ddds has none) |

Deviations: text/input width (272→derived, not duplicated), the a11y attributes ddds's static markup never had (aria-modal, labelledby, describedby, focus management) — additive, not a mismatch.

### Menu — vs `~/App/ddds/src/components/Menu/Menu.tsx` (node `10479:16891`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| Background (arrow + body) | `MENU_BG = rgba(0,0,0,0.8)` — Menu.tsx:7 | `menu.bg` (new) | rgba(0,0,0,0.8) | exact |
| Divider | `DIVIDER = rgba(255,255,255,0.2)` — Menu.tsx:8 | `menu.divider` (new) | rgba(255,255,255,0.2) | exact |
| Arrow default offset | `arrowRight = 18` — Menu.tsx:10 | `menu.arrow-right` (new) | 18px | exact |
| Arrow geometry | CSS border trick, 7px+7px / 6px — Menu.tsx:20-24 | `menu.arrow-width`/`menu.arrow-height` (new) | 14px × 6px, via `clip-path` | visually equivalent, technique changed per ruling |
| Menu width | hard-coded `130` — Menu.tsx:12,32 | `menu.max-width` (new) | auto, capped at 315px | **intentional deviation** — ddds's own `rules.md:17` says "自适应，最大 315px"; 130 is a content-specific snapshot, not the design constraint (see rules.md) |
| Body radius | `rounded-xl` = 12px (ddds tailwind.config.js:163) — Menu.tsx:31 | `radius.12` (reuse) | 12px | exact |
| Item padding/gap | `gap-1.5 px-3 py-3` = 6/12/12px (ddds tailwind.config.js) — Menu.tsx:38 | `space.6`/`space.12` (reuse, `gap-6 px-12 py-12`) | 6px, 12px | exact |
| Item divider (i>0) | `0.5px solid DIVIDER` — Menu.tsx:42 | `size.0-5` + `menu.divider` | 0.5px, rgba(255,255,255,0.2) | exact |
| Icon size/color | 16px, `light.white` — Menu.tsx:47 | `icon-inverse` className (reuse) | 16px, #FFFFFF | exact |
| Label text | `text-[14px] leading-[16px]`, white — Menu.tsx:48-50 | `type-standard-14` + `text-inverse` (reuse) | 14px/16px regular, #FFFFFF | exact |
| Top offset (under nav bar) | 标题栏.tsx:4 states the nav bar height directly ("高度 42px（px-9 + 24px 内容）") | `nav-bar.height` (new, fix round 1) + `layout.safe-area.top` (reuse) | `calc(var(--layout-safe-area-top) + var(--nav-bar-height))` = 86px | exact — see correction below |

**Correction (fix round 1, P3-R18):** the row above was rewritten. It originally registered a standalone `menu.top` (86px) component value and marked it "estimated, not a direct citation," on the reasoning that ddds's nav bar had no registered height token so 42px had to be reverse-engineered from `NavBar`'s own padding+icon layout formula. That framing was wrong: ddds's `标题栏.tsx:4` states the height directly in a source comment ("高度 42px（px-9 + 24px 内容）") — it was never an estimate, just not yet registered as a token. Fix round 1 registers it as `nav-bar.height` (`packages/tokens/src/component/nav-bar.json`, citing that line) and deletes the standalone `menu.top` value directly (it had no consumer besides `Menu.tsx`, so no deprecation flow needed); `Menu.tsx` now computes the offset with `calc(var(--layout-safe-area-top) + var(--nav-bar-height))` instead of a literal 86px. The resolved value is unchanged (86px) and every Menu screenshot baseline stayed byte-identical (`git diff --stat e6ddac9 HEAD -- '*.png'` is empty). See `menu/rules.md`'s "决策：顶部偏移" for the fuller writeup.

## 8. New baselines

7 new PNGs under `packages/ui/test/browser/__screenshots__/overlays.test.tsx/`, all opened and visually checked:

- `dialog-feedback-chromium-darwin.png` — single full-width "知道了" button, no title.
- `dialog-confirm-chromium-darwin.png` — title + description + 取消(black)/确认删除(red) split by a vertical divider.
- `dialog-input-chromium-darwin.png` — title + light-gray input box + 取消/保存.
- `dialog-stacked-chromium-darwin.png` — two full-width stacked green buttons.
- `dialog-multi-actions-chromium-darwin.png` — three stacked buttons (green/green/black).
- `dialog-scrollable-chromium-darwin.png` — long paragraph inside the capped description box.
- `menu-default-chromium-darwin.png` — dark rounded panel, clip-path triangle pointing up, 3 icon+label rows with dividers.

No existing baseline changed (`git show --stat` on both commits contains no `M` line touching an existing `__screenshots__` PNG; confirmed via `git status` before staging that no tracked PNG showed as modified).

## 9. Token changes

`packages/tokens/src/component/dialog.json` (edited, pre-registered group):
- Kept `button-text` (regular, secondary tone), **removed** its `plannedComponent` extension now that Dialog has landed.
- Added `button-text-strong` (semibold, primary/danger), `width` (320px), `action-row-height` (56px), `description-strong` (16/22/medium), `description-max-height` (240px).

`packages/tokens/src/component/menu.json` (new group — Menu was not pre-registered): `bg`, `divider`, `arrow-width`, `arrow-height`, `arrow-right`, `max-width`, ~~`top`~~ (removed in fix round 1 — see §7 correction and the "Fix round 1" section below; replaced by `nav-bar.height` + a `calc()` in `Menu.tsx`, no standalone menu-positioning value).

`packages/tokens/src/semantic/z.json` (edited): added `z.dialog = 250`, between `z.sheet` (200) and `z.toast` (300) — Dialog needs to sit above Sheet (a confirm dialog can be triggered from inside an open half-sheet) but stay below Toast, per Sheet's own established "Toast always on top" policy. Flagged in §12 since no demo in this task actually exercises Dialog-over-Sheet nesting.

`packages/ui/src/token-values.ts`: added `MENU_ARROW_RIGHT_PX` (parses `values.menu.arrowRight` to a number for the `arrowRight` prop default) — required because `pnpm lint:tokens`'s TL_VALUES rule only allows raw `values` imports in this whitelisted file, not inside component source.

All ran through `pnpm tokens:build`; `packages/tokens/dist/` committed per convention.

## 10. Task 13 carry-forward

The input-type Dialog structure currently composes a **native `<input>`** (`dialog.demos.tsx`'s `input` demo), styled only with existing tokens (`bg-page`, `rounded-6`, `type-paragraph-16`, `text-secondary` — no new tokens needed since 16/22/regular already matches `text.paragraph.16` exactly), labelled via a visible `sr-only` `<label>`. `Dialog.tsx` itself has no knowledge of "input" — it only reacts to whether `children` is present (content-area gap 8→16, mask-click suppression). **When Task 13 ships `Input`, swap the native `<input>` in `dialog.demos.tsx`'s input demo for `<Input>`; `Dialog.tsx` itself should not need to change.** Left as a `// Task 13` comment in the demo file and called out in `dialog/rules.md`.

## 11. Files changed

Commit `a9e64fd` (Dialog):
- New: `packages/ui/src/dialog/{Dialog.tsx,dialog.contract.ts,dialog.demos.tsx,index.ts,rules.md}`, 6 dialog screenshot PNGs.
- Edited: `packages/tokens/src/component/dialog.json`, `packages/tokens/src/semantic/z.json`, `packages/tokens/dist/*`, `packages/ui/src/contracts.ts`, `packages/ui/src/index.ts`, `packages/ui/test/{catalog.test.ts,contracts.test.ts,browser/catalog.test.tsx,browser/overlays.test.tsx}`, `apps/docs/test/build-lazy.test.ts`.

Commit `e6ddac9` (Menu):
- New: `packages/ui/src/menu/{Menu.tsx,menu.contract.ts,menu.demos.tsx,index.ts,rules.md}`, `packages/tokens/src/component/menu.json`, 1 menu screenshot PNG.
- Edited: `packages/ui/src/token-values.ts`, `packages/tokens/dist/*`, `packages/ui/src/contracts.ts`, `packages/ui/src/index.ts`, `packages/ui/test/{catalog.test.ts,contracts.test.ts,browser/catalog.test.tsx,browser/overlays.test.tsx}`, `apps/docs/test/build-lazy.test.ts`.

`git status` is clean at HEAD; `~/App/ddds` was never written to (read-only throughout).

## 12. Self-review

Found and fixed during review, before committing:
- `Dialog.tsx` comment had a typo ("固定allowlist" → "固定的 allowlist").
- `hasTitle` was computed as `title != null`, which (unlike ddds's `!!title`, 弹窗.tsx:93) would treat an explicit empty-string `title=""` as "has a title" and render an empty labelled heading. Changed to `!!title` to match ddds exactly.
- Two real bugs found only once browser tests ran (not caught by typecheck): (a) `useDeviceContainer()` returns `document.body` on the very first render and only resolves to the real device div after `DeviceProvider`'s own `useLayoutEffect` fires and triggers a re-render — my focus-management effects depended only on `[visible]`, so they fired once against a DOM node that was about to be discarded, leaving `document.activeElement` on `document.body`. Fixed by adding `container` to both effects' dependency arrays. (b) Restoring focus synchronously in the effect cleanup lost the race against the browser's own default action for a click on a non-focusable target (mask/outside-click), which blurs to `document.body` after React's synchronous work finishes; fixed by deferring the restore with `window.setTimeout(..., 0)`. Both fixes are commented in place and documented in commit `a9e64fd`'s message (Menu's commit message notes it reuses the same pattern).
- A stray `Icon` SVG-whitespace artifact was polluting `textContent`-based test assertions on icon-containing buttons/menu items; added a `activeElementText()` helper that strips whitespace before comparing.
- Deleted 10 stray failure-screenshot PNGs left behind by transcript runs that failed before the fixes above landed (auto-captured by the test runner, not `toMatchScreenshot` baselines).

## 13. Concerns

- **Mask-click-on-confirm ambiguity**: I implemented "mask closes unless there's custom content" based on the one concrete ddds example that differs (input type). The ruling's parenthetical calls out "confirm-type dialogs" specifically, which my implementation does *not* special-case (ddds's own confirm example does close on mask). If the controller intended confirm-type to also suppress mask-click, that's a one-line change in `Dialog.tsx`'s `handleMaskClick`.
- **Input-type initial focus**: on open, Dialog always focuses the last action button, never the input field itself, even for the input structure — this follows the ruling's literal two options ("the primary action, or the dialog itself") but arguably a text-entry dialog would be more usable if it auto-focused the input. Not changed without an explicit instruction to add a third option. **Resolved in fix round 1** (see the "Fix round 1" section below): input-type structures now focus the first focusable element in the content slot.
- **`menu.top` (86px)** is the one value in this task with no direct ddds citation — it's derived from `layout.safe-area.top` (44px) plus `NavBar`'s own padding/icon formula (42px, not itself a registered token). If a real page's nav bar differs, this default will be off; flagged in both `rules.md` and the token's `$description`. **Resolved in fix round 1** (see the "Fix round 1" section below): 42px was never actually an estimate (ddds's `标题栏.tsx:4` states it directly); it's now registered as `nav-bar.height`, and `menu.top` was deleted in favor of a `calc()` of two token references.
- **New `z.dialog` semantic value (250)**: added because a Dialog opened from inside an open Sheet should sit on top of it, but no demo or test in this task actually exercises that nesting — it's a preventive addition, not something concretely exercised.
- **Screenshot capture flakiness**: `dialog：multi-actions`'s screenshot occasionally hits Playwright's "stable screenshot" timeout under load (observed twice in ~15 runs); confirmed via `md5` that the underlying accepted baseline doesn't change between passing runs, so this is environmental, not a rendering defect, but worth knowing about if CI shows an intermittent red here.
- **`docs:build`** prints a Rollup "chunk larger than 500kB" warning for `TokensPage`/`ComponentPage` chunks — pre-existing, unrelated to this task (those chunks don't reference Dialog/Menu specifically), not investigated further.

## Fix round 1

Base `e6ddac9`. Review verdict: "Needs fixes" (see `progress.md`) — (1) the self-build write-up under-explored the `CenterPopup`+`Mask` alternative and one evidence row was mislabeled/overstated; (2) the input-type Dialog focuses the last action instead of the input (WAI-ARIA); (3) `menu.top` (86px) was called "estimated" but ddds `标题栏.tsx:4` states 42px directly. Ruling **P3-R18** accepted the self-built Dialog itself and asked for four things: the doc correction, the evidence-row fix, the focus fix, and the `menu.top` derivation. All four addressed below.

### 1. `dialog/rules.md` — CenterPopup+Mask alternative documented (P3-R18)

Added a new passage to "决策：自研而不是封装 antd-mobile" addressing the reviewer's specific point: going one level down to antd's own `CenterPopup`+`Mask` primitives (instead of the higher-level `Dialog`) and composing them ourselves was considered and rejected, because:
- The a11y/focus gap is unchanged at that layer — the original `keydown`/`focus()` grep across `center-popup.js`/`mask.js` (zero matches) was already evidence read directly from those two files, not from `dialog.js`.
- `CenterPopup` (`center-popup.js:1,25-33`) drives its own `useSpring` (`@react-spring/web`) enter/exit animation on `scale`/`opacity`. ddds `弹窗.tsx` has no `transition`/`animation`/`useSpring` anywhere — confirmed by grep, zero matches — and neither does this component. Going through `CenterPopup` would add an effect ddds doesn't have.
- Scroll lock: this component matches ddds line-for-line — `document.body.style.overflow = 'hidden'` (`Dialog.tsx:149-157`, ddds `弹窗.tsx:76-81`). `CenterPopup`'s own `useLockScroll` (`center-popup.js:52`, `utils/use-lock-scroll.js`) is a `touchmove`-driven, iOS-12-compatible implementation — considerably more machinery than ddds has, and not something this component gets "for free" by routing through `CenterPopup`.

Conclusion documented in `rules.md`: both the direct-`Dialog` path and the thinner `CenterPopup`+`Mask` path hit the same §5.3 exit condition (a11y/focus have to be built from scratch either way), and the self-build already matches ddds 1:1 on animation (none) and scroll lock (body overflow). The accepted cost — no iOS-aware touch-scroll handling — is noted as acceptable for prototypes, to revisit in phase 5.

### 2. Evidence-row correction (`task-10-report.md` §2, `Dialog.tsx` header comment)

Verified against the actual antd-mobile source (`utils/native-props.js:14-19`, `center-popup/center-popup.js:58`, `dialog/dialog.js:48-69`): `withNativeProps` does forward any `data-*`/`aria-*` prop, and `CenterPopup` itself is built with `withNativeProps`. The `data-ddmc-component` marker is only lost when going through the higher-level `Dialog` wrapper, because `dialog.js` hand-picks a fixed prop list into `CenterPopup` instead of spreading `...props` — a limitation of that one wrapper, not of antd's architecture. Rewrote §2's first table row and added a correction paragraph (citing `Toast.tsx:27-30`'s placeholder-marker precedent, and the correct source for the marker convention itself, `docs/superpowers/specs/2026-09-24-ds-architecture-design.md:391`, not task-10-rulings.md 裁决 3). Made the matching correction in `Dialog.tsx`'s header comment. The self-built decision is unaffected — it stands on the six other verified rows (aria-modal, aria-labelledby/describedby, Escape, focus, tone, mask policy).

### 3. Input-type Dialog now focuses the input on open (TDD)

`Dialog.tsx:169` (old) always focused `focusables.at(-1)` regardless of content. Added a browser test first (`packages/ui/test/browser/overlays.test.tsx`) that renders the real `input` demo from `dialogDemos` and asserts `document.activeElement` is `#ddmc-dialog-demo-input`; confirmed it failed against the old code (active element was the "保存" button). Fix: hoisted `hasCustomContent` above the effects, added a `contentRef` on the existing content wrapper `<div>` (title+description+`children`, no new DOM node), and in the focus-management effect, when `hasCustomContent` is true, focus the first focusable element found inside `contentRef` before falling back to the previous rule (`focusables.at(-1) ?? card`). `hasCustomContent` was added to that effect's dependency array. Test now passes; full `overlays.test.tsx` suite (40 tests) and full `packages/ui` suite (795 tests, up from 794) both green. No screenshot changed: the demo's `<input>` already carries `outline-none`, and the pre-existing baseline showed no visible focus ring on the button either, so moving focus produced zero pixel difference (confirmed both by the unchanged `dialog-input` baseline and by `git diff --stat e6ddac9 HEAD -- '*.png'` being empty). Updated `dialog/rules.md`'s "决策：焦点管理" and the `Dialog` function's JSDoc to describe the new two-branch rule.

### 4. `menu.top` now derived from tokens, not a standalone estimate

Registered `nav-bar.height` = 42px in `packages/tokens/src/component/nav-bar.json`, citing ddds `标题栏.tsx:4`'s own comment ("高度 42px（px-9 + 24px 内容）") — a direct citation, not a re-derivation of `NavBar`'s padding+icon formula as the original `menu.top` entry had done. Deleted `menu.top` from `menu.json` outright (added this task, no consumer besides `Menu.tsx`, so no deprecation flow needed). `Menu.tsx` now computes the offset as `` `calc(${vars.layout.safeArea.top} + ${vars.navBar.height})` `` (module-level `MENU_TOP` constant) instead of reading a literal `vars.menu.top`. Added a short comment in `NavBar.tsx` pointing at the new token for future reuse, without changing NavBar's own layout. Ran `pnpm tokens:build` and committed `dist/`; the design-variable count is unchanged at 583 (one token removed, one added). Verified `git diff --stat e6ddac9 HEAD -- '*.png'` is empty — every Menu screenshot baseline, and every other baseline, stayed byte-identical. Updated `menu/rules.md`'s "决策：顶部偏移" to drop the "唯一推算值" framing and cite `标题栏.tsx:4` directly, and corrected the corresponding row in this report's §7 Menu comparison table (plus §9's token list and §13's concern bullet, both annotated rather than rewritten).

### Verification

Full `component-standard.md` §9 checklist, run once after all four fixes landed:

| Check | Result |
|---|---|
| `pnpm -r run typecheck` | 11/11 packages, clean |
| `pnpm -r run test` | all packages green; `packages/ui`: **31 test files / 795 tests passed** (+1 new focus test) |
| `pnpm lint:tokens` | 250 files scanned, 0 hard-coded values |
| `pnpm check:pages` | 1 page, 0 issues |
| `pnpm manifest` | 583 design variables (unchanged — one swapped for another), 29 components, 10 blocks/templates, 1 page |
| `pnpm export product-detail` | 714 KB / 2048 KB budget, passes |
| `pnpm docs:build` | exit 0 (same pre-existing chunk-size warning as before, unrelated) |
| `git diff --stat e6ddac9 HEAD -- '*.png'` | empty — zero screenshot baselines changed, Menu included |

Stray failure PNG from the TDD red run (`test/browser/__screenshots__/overlays.test.tsx/Dialog----------------------------------------------------action-----WAI-ARIA-APG--------------------1.png`) deleted before committing. `git status` clean at HEAD. `~/App/ddds` was read-only throughout (only read for citations, never written).

### Commits

- `e87a95b` — `fix(ui): 弹窗复审修复——输入类结构打开时聚焦输入框，更正自研决策证据（fix round 1，P3-R18）`. Files: `packages/ui/src/dialog/Dialog.tsx`, `packages/ui/src/dialog/rules.md`, `packages/ui/test/browser/overlays.test.tsx`.
- `0d24bed` — `fix(tokens): 菜单顶部偏移改由 layout.safe-area.top + 新增的 nav-bar.height 用 calc() 算出（fix round 1，P3-R18）`. Files: `packages/tokens/src/component/menu.json`, `packages/tokens/src/component/nav-bar.json`, `packages/tokens/dist/{figma/component.json,index.d.ts,index.js,tokens-lite.json,tokens.css,tokens.json}`, `packages/ui/src/menu/Menu.tsx`, `packages/ui/src/menu/rules.md`, `packages/ui/src/nav-bar/NavBar.tsx`.

### Concerns carried forward (unchanged by this fix round)

- Mask-click-on-confirm ambiguity (§13) — not in scope for this fix round, not touched.
- `z.dialog` (250) nesting-over-Sheet is still untested (§13) — not in scope for this fix round, not touched.
- Screenshot capture flakiness on `dialog：multi-actions` under load (§13) — not observed during this fix round's runs, but not specifically re-stress-tested either.
- `docs:build`'s pre-existing chunk-size warning — unchanged, still unrelated to Dialog/Menu.

### Self-review notes

- Confirmed the `data-ddmc-component`-marker correction is scoped precisely: the brief named `task-10-report.md` and any repeating `Dialog.tsx` comment, but `dialog/rules.md`'s own antd-decision section (lines 62-65 in the old version) repeated the identical overstated claim almost verbatim — corrected it there too for internal consistency, since leaving a now-contradicted claim sitting next to the newly-added CenterPopup+Mask discussion in the same document would have been confusing to a future reader.
- Double-checked that no other file references the deleted `menu.top` (`grep` across the repo, excluding `dist/`) before deleting it — only `Menu.tsx` and `menu/rules.md`, both updated.
- Verified empirically (not just by reasoning about `:focus-visible` heuristics) that the input-focus change produces zero screenshot diff, by actually running the full screenshot suite and checking `git diff --stat` against `*.png`, rather than assuming it from the presence of `outline-none` on the demo's input.
