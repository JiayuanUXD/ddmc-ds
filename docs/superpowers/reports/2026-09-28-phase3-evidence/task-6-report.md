# Task 6 report — 加减号 QuantityControl、步进器 Stepper

Base: `d4dcf30`. Final: `89ee6da`（3 commits）。`git status` clean at the end.

## What was implemented

1. **`QuantityControl`** (`packages/ui/src/quantity-control/`) — new ui component. Fixed 69×22px (ddds has no size variant). Controlled `value`/uncontrolled `defaultValue` + `onChange(value)`; `min` (default 1), `max` (default 999), `step` (default 1), all clamped. Minus disables natively at `min`; plus turns grey and disables at `max` (icon stays white, matching ddds exactly). No `onDelete`/delete-affordance — see "keyboard/lower-bound decisions" below.
2. **`Stepper`** (`packages/ui/src/stepper/`) — new ui component. `size`: `large` (free-floating) / `small` (three-cell segmented border). Four states derived from props: `default` / `min-reached` / `max-reached` (from `value` vs `min`/`max`) / `disabled` (explicit prop, ddds's "无法修改"). Same controlled/uncontrolled/clamping contract as `QuantityControl`. ddds itself has no built-in `value`/`min`/`max` — only a `count` display number plus an externally-driven `状态` enum; this task's ruling 3 asked for the value semantics to be added, so this is a genuine extension, not a 1:1 port.
3. Two new component token groups: `packages/tokens/src/component/quantity-control.json` (3 tokens), `stepper.json` (5 tokens) — see "New tokens" below.

## Keyboard-model decision (both components — same reasoning, done once)

Ruling 1 offered two WAI-ARIA shapes: (a) an editable `role="spinbutton"` number with Up/Down arrow keys, or (b) a display-only number with the +/- buttons as the focus targets (Enter/Space).

Checked both ddds sources directly:
- `~/App/ddds/src/components/加减号/加减号.tsx:56-69` renders the count as a plain `<span>{count}</span>`.
- `~/App/ddds/src/components/步进器/步进器.tsx:101-112` (large) and `:160-173` (small) do the same — plain `<span>{count}</span>` in both size variants.

Neither ddds component ever renders an `<input>` or supports typing. So (b) is the pattern that actually fits: the number is non-interactive text (no `role`, not focusable); the two buttons are `Pressable` (real `<button>`, so Enter/Space work with zero extra key-handling code); accessible names are fixed Chinese strings "减少"/"增加"; the number is wrapped in `aria-live="polite"` + `aria-atomic="true"` so a screen reader announces the new value after a click, instead of a `spinbutton`'s `aria-valuenow`. This satisfies the brief's "键盘（上下方向键或 Enter/Space 在按钮上）" via the second option. Covered in the browser suite: click, Enter, Space, and disabled-blocks-both-click-and-key for every boundary/state.

## Two judgment calls that needed investigation beyond the rulings

**1. QuantityControl's lower bound (ruling 2 — delete vs. disable).** ddds's `加减号.tsx` has **no code at all** for the minus button at the lower bound: it's always the same green-outline visual, always calls `onDecrement` unconditionally; the minimum (1) is enforced only by the caller (`Math.max(1, q - 1)` in both the component's own doc example and the real `src/dev/pages/购物车.tsx` usage). ddds's `rules.md` prose says "减到最小值时减号置灰；再次点击弹 Toast", but that behavior was never implemented in the shipped `.tsx` — a documentation/code mismatch of the same kind Task 5 found with CartButton's "night" variant. I grepped the whole ddds repo (including `src/dev/`) for any delete/`onDelete`/删除 trace tied to 加减号 and found none. Given ddds's own code offers zero support for either option, I picked **disable** because it's the one mechanism ddds already implements for the *sibling* boundary (plus disables at max via `加号可点击`) — same `disabled`-attribute mechanism, just computed from `min` instead of a caller-supplied boolean. Documented at length in `quantity-control/rules.md` under "决策：到达最小值时减号禁用，不是变删除". This was a real finding, not a contradiction between the brief/rulings/standard themselves, so I did not stop for `NEEDS_CONTEXT` — I judged it resolvable with in-repo evidence, the same way Task 5's implementer/reviewer treated the CartButton misattribution.

**2. Icon selection for bare +/- glyphs.** ddds draws both minus (a bare horizontal bar) and plus (a bare cross) with no surrounding box — the box/circle in QuantityControl's case is hand-drawn separately, and Stepper's icons have no box at all. The `Icon` library has no bare-minus asset: `Minus`/`circle-Minus` both bundle their own outline (rounded-square / circle) baked into the same SVG as the bar, and there is no "Minuses" counterpart to the existing bare-cross `Pluses` icon. This is a genuine gap in the shared icon set (icon/rules.md's own stated exception path for "no matching icon" is to ask before adding one), but since a defensible nearest-available substitute existed for every case, I followed this project's established pattern (CartButton's icon-size approximation, already accepted in Task 5) of picking the closest option and documenting the deviation rather than blocking:
   - Plus: `Pluses` (bare cross, no box) for both components — an exact shape match to ddds, only the size is approximated (12 vs. ddds's ~10px glyph).
   - QuantityControl minus: `circle-Minus` — its baked-in ring actually **replaces** the custom Squircle-border technique I'd first sketched (see rules.md decision); ddds's minus legitimately has a ring (the green outline), so this isn't a spurious addition, just a different way to draw the same ring+bar.
   - Stepper minus: `Minus` (adds an unwanted rounded-square ring ddds doesn't have — most visible on the `large` type, which is otherwise fully chromeless in ddds). This is the one real, visible, unavoidable deviation in the whole task; documented prominently and repeated in Concerns below.
   I flagged the missing bare-minus icon as a spawned follow-up suggestion (see end of this report) rather than blocking the task on it.

## TDD evidence

**RED** — captured by writing all tests first, then temporarily reverting the just-written implementation (component dirs, contracts.ts/index.ts, token registration) back to the pre-task state via `git checkout HEAD --` + scratchpad backups (never `git stash`), running the tests, then restoring:

```
$ vitest run --project unit test/quantity-control.test.tsx test/stepper.test.tsx test/contracts.test.ts test/catalog.test.ts
 FAIL  test/quantity-control.test.tsx
Error: Cannot find module '../src/quantity-control/QuantityControl.js' imported from .../test/quantity-control.test.tsx
 FAIL  test/stepper.test.tsx
Error: Cannot find module '../src/stepper/Stepper.js' imported from .../test/stepper.test.tsx
 FAIL  test/contracts.test.ts > ... > 包含全部组件的契约，包括 Sheet 与 Toast
AssertionError: expected [ 'Badge', 'Button', …(12) ] to deeply equal [ 'Badge', 'Button', …(14) ]
 Test Files  3 failed | 1 passed (4)
      Tests  1 failed | 157 passed (158)

$ vitest run --project browser test/browser/components.test.tsx -t "QuantityControl|Stepper"
Error: Failed to resolve import "../../src/quantity-control/index.js" from "test/browser/components.test.tsx"
Error: Failed to import test file .../test/browser/components.test.tsx
 Test Files  1 failed (1)
```

**GREEN** after implementing — full `packages/ui` suite (unit + browser, includes 11 new screenshot baselines on first pass, matched on the immediate re-run):

```
$ vitest run   (packages/ui)
 Test Files  21 passed (21)
      Tests  449 passed (449)
```

Unit-test split (per the task's "unit vs. browser" boundary — no jsdom/testing-library in this package, only SSR (`renderToStaticMarkup`) for the "unit" project):
- `test/quantity-control.test.tsx` / `test/stepper.test.tsx`: pure-function tests for the exported `clampQuantity`/`clampStepperValue` (below min → min, above max → max, in-range unaffected, min===max, and "already at the boundary + one more step clamps to the same value" — the math the component uses to decide not to fire `onChange`); SSR tests for controlled-value-wins-over-defaultValue, defensive clamping of an out-of-range `value` prop, native `disabled` present/absent per boundary and per the four Stepper states, `aria-live="polite"` presence, and contract markers.
- `test/browser/components.test.tsx` (`describe('QuantityControl 交互')` / `describe('Stepper 交互')`): real click, Enter, Space, force-click-while-disabled-fires-nothing at both boundaries and (Stepper) the `disabled` prop, a controlled-mode test proving the displayed value doesn't move if the caller ignores `onChange`, and a step-overshoot test proving `onChange` receives the *clamped* value (10), not the raw overshoot (13), when `step` doesn't evenly divide the remaining range.

## Full-suite results (final state, all commands from component-standard.md §9)

```
pnpm -r run typecheck   → 11/11 workspace projects: Done, 0 errors
pnpm -r run test        → all 11 projects green, 2273 tests total, 0 failed:
                            tokens 105, governance 70, token-lint 124, ui 449,
                            figma 373, biz 86, blocks 136, structure 435,
                            page 236, export 48, docs 211
                            (packages/page prints its own expected error-path
                            lines from tests that exercise the error path;
                            apps/docs prints an expected "Cart" missing-icon
                            warning from Task 4's pre-existing counterproof
                            test that deliberately removes Cart from the
                            subset — both pre-existing, unrelated to this task)
pnpm lint:tokens        → 检查了 221 个文件，没有发现写死的数值。
pnpm check:pages        → 检查了 1 个页面，没有发现问题。
pnpm manifest           → 20 个组件（18→20：+QuantityControl +Stepper）、
                            10 个楼层/骨架、1 个页面、541 个设计变量（533→541，+8
                            new component tokens; 533 not 534 because Task 5's
                            fix round already removed cart-button.night-overlay)
pnpm export product-detail → 704 KB / 2048 KB，12 个图标（unchanged — neither
                            component is wired into product-detail yet）
pnpm docs:build         → built in ~450ms, exit 0 (pre-existing >500KB
                            TokensPage chunk-size warning, unrelated)
```

Run in full twice (once after implementation, once again after the self-review commit), plus targeted `typecheck`/`vitest run`/`lint:tokens` re-checks at each of the three commit boundaries (see Commits).

## ddds comparison table

### QuantityControl (source: `~/App/ddds/src/components/加减号/加减号.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| overall width | `加减号.tsx:39` (`width: 69`) | `quantity-control.width` | 69px | ✅ |
| overall height / button size | `加减号.tsx:39`, `:45`, `:76` (three separate `22`s) | `quantity-control.button-size` | 22px | ✅ |
| minus fill | `加减号.tsx:18` (`light.white`) | `bg-card` (existing) | #FFFFFF | ✅ |
| minus border color | `加减号.tsx:18` (`accentGreen.primary`, strokeWidth 1) | n/a — via `circle-Minus` icon's own ring, colored `icon-brand` | #00B740 | ✅ value; ⚠ technique differs (icon-provided ring vs. a separately-drawn stroke; icon's own stroke is ~1.5px at its 24px canvas vs ddds's 1px) |
| minus icon (bar) | `加减号.tsx:50-52` (bare `M1 1H9`, 10×2 viewBox, no box) | `Icon name="circle-Minus" size={24}` | ring+bar combined | ❌ intentional — no bare-bar icon exists in the shared library; nearest option bundles a ring (see rules.md 决策; this ring happens to double as the border ddds also wants, so it's a net simplification, not a pure loss) |
| minus icon size vs. button | 22px button, `Icon` enum is 12/16/24/32 | `size={24}` (nearest to 22, distance 2 vs. 6 for 16) | 24px | direction: larger |
| plus fill (enabled) | `加减号.tsx:25` (`accentGreen.primary`) | `bg-brand` (existing) | #00B740 | ✅ |
| plus fill (disabled) | `加减号.tsx:25` (`dark.black20`) | `quantity-control.disabled-fill` (alias `{color.neutral.200}`) | #CCCCCC | ✅ (same value as `cart-button.disabled-fill`, registered separately per component-standard rule 4) |
| plus icon color | `加减号.tsx:82-83` ("always WHITE regardless of disabled") | `icon-inverse`, never conditional | #FFFFFF | ✅ |
| plus icon (cross) | `加减号.tsx:82-83` (bare `M5 1V9M1 5H9`, 10×10 viewBox) | `Icon name="Pluses" size={12}` | bare cross | ✅ shape exact match; size 12 vs ~10, direction: larger |
| count text size/weight/line-height | `加减号.tsx:61-63` (14px/500/16px) | `type-header-14` (existing) | 14px/500/16px | ✅ |
| count text color | `加减号.tsx:64` (`dark.black90`) | `text-primary` (existing) | #1A1A1A | ✅ |
| lower-bound behavior | rules.md prose says "灰 + Toast"; the `.tsx` itself has zero logic (always active, caller clamps) | native `disabled` when `value <= min` | — | ❌ ddds rules.md/code mismatch (see "judgment calls" above); chose the one mechanism ddds's own code already proves (plus's disable) |
| `value`/`min`/`max`/`step`/`onChange` | not present — only `onDecrement`/`onIncrement`, caller-side clamp | new controlled/uncontrolled API | — | new, ruling 3 |

### Stepper (source: `~/App/ddds/src/components/步进器/步进器.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| large button hit-area | `步进器.tsx:87` (no explicit size — sized by its 20×20 icon child) | Tailwind `w-20 h-20` (existing) | 20px | ✅ |
| large gap | `步进器.tsx:82` (`gap: 3`) | Tailwind `gap-3` (existing) | 3px | ✅ |
| large count box size | `步进器.tsx:94-99` (`width:46,height:26`) | `stepper.count-box-width-large` / `count-box-height-large` | 46×26px | ✅ |
| large count box radius | `步进器.tsx:97` (`borderRadius:6`) | Tailwind `rounded-6` (existing) | 6px | ✅ |
| large count box bg | `步进器.tsx:21` (`BOX_BG '#F7F7F7'`, ddds's own comment: "接近 dark.black4 #F5F5F5 但不完全一致") | `stepper.box-bg` | #F7F7F7 | ✅ (kept ddds's exact value, not the nearby existing token, per global "no local const / no just-close-enough aliasing" rule) |
| small cell size | `步进器.tsx:130` (`width:24,height:23`) | Tailwind `w-24` (existing) + `stepper.cell-height-small` | 24×23px | ✅ |
| small cell border | `步进器.tsx:22`, `:131` (`0.5px solid #EBEBEB`, ddds's own comment: "接近 dark.black10 #E6E6E6 但不完全一致") | `stepper.cell-border` + `vars.size['0-5']` (existing) | 0.5px #EBEBEB | ✅ |
| small cell outer radius | `步进器.tsx:146`, `:179` (`12px 0 0 12px` / `0 12px 12px 0`) | Tailwind `rounded-l-12` / `rounded-r-12` (existing) | 12px | ✅ |
| small cell border overlap | `步进器.tsx:133` (`marginRight: -0.5`) | inline `calc(vars.size['0-5'] * -1)` | -0.5px | ✅ |
| small count cell width | `步进器.tsx:130` `width:24` only works because `padding:'2px 10px'` (`:157`) expands it under content-box sizing | no fixed width; auto width from `px-10 py-2` alone | auto | ❌ intentional reinterpretation — this repo's global Tailwind preflight is border-box, so copying ddds's literal `width:24` would clip 2-digit counts to a 4px content area; kept the *visual result* (auto-sized pill segment, 10px side padding), not ddds's content-box-dependent number (see rules.md 决策) |
| small count cell padding | `步进器.tsx:157` (`'2px 10px'`) | Tailwind `px-10 py-2` (existing) | 10px / 2px | ✅ |
| icon glyph size (both types) | visible glyph ≈8px in *both* 大 (20×20 canvas) and 小 (12×12 canvas) — ddds's own large/small canvases are mostly padding, not a bigger glyph | `Icon size={12}` for both | 12px | ✅ for `small` (exact canvas match); `large` is a closer match than it looks, since ddds's own glyph is the same size regardless of canvas |
| icon color active | `步进器.tsx:42` (`dark.black90`, repeated per icon fn) | `icon-primary` (existing) | #1A1A1A | ✅ |
| icon color disabled | `步进器.tsx:42` (`dark.black50`) | `icon-tertiary` (existing) | #808080 | ✅ |
| count text size/weight/line-height/color | `步进器.tsx:101-109` (14/500/16, `dark.black90`) | `type-header-14` + `text-primary` (existing) | 14px/500/16px, #1A1A1A | ✅ |
| minus icon shape | bare bar, no box, in both sizes | `Icon name="Minus"` (bundles a rounded-square ring) | boxed | ❌ real, visible, unavoidable deviation — see Concerns |
| plus icon shape | bare cross | `Icon name="Pluses"` | bare cross | ✅ |
| `value`/`min`/`max`/`step`/`onChange`, `disabled` | not present — only `count` (display) + external `状态` enum | new controlled/uncontrolled API, `min`/`max` defaults invented (1/99, not sourced from ddds) | — | new, ruling 3; internal `minusDisabled`/`plusDisabled` logic deliberately mirrors ddds's own `isMinusDisabled`/`isPlusDisabled` shape (`disabled \|\| at-boundary`) |
| four-state mapping | ddds `状态`: 默认/无法修改/无法减少/无法增加 | `default`/`disabled`/`min-reached`/`max-reached`, derived from `value`+`min`+`max`+`disabled` instead of a caller-supplied enum string | — | ✅ same shape, different derivation |

## New and reviewed baselines (11, all opened and inspected — several pixel-sampled with a small Python/Pillow script to verify exact color values, not just eyeballed)

**QuantityControl (3):**
- `quantity-control-default` (value 3) — clean single-ring green minus, green plus with white cross, "3" centered.
- `quantity-control-min-reached` (value 1) — minus ring/bar visibly switches from `icon-brand` green to the disabled `icon-tertiary` gray, confirmed via a zoomed crop of both screenshots side by side; a single clean ring, no double-ring artifact from the earlier-considered "two concentric Squircles" approach.
- `quantity-control-max-reached` (value 999, max 999) — plus turns solid `#CCCCCC` with a confirmed pure-white "+" (zoomed crop); "999" sits flush against both buttons with no gap, matching ddds's own "digits don't stretch the 69px width" behavior — not a clipping bug.

**Stepper (8, 4 states × 2 sizes):** `stepper-default`, `stepper-min-reached`, `stepper-max-reached`, `stepper-disabled`, `stepper-small-default`, `stepper-small-min-reached`, `stepper-small-max-reached`, `stepper-small-disabled`. Pixel-sampled the minus/plus icon regions across all four large-type states to confirm the active→disabled color switch is real and consistent (exact `(26,26,26)`/`(128,128,128)` core pixels for the minus ring's straight edge; the plus cross's thin anti-aliased strokes sample lighter in absolute terms but the same enabled/disabled *relative* darkening is present and pixel-identical between `max-reached` and `disabled`, confirming the color-class logic is applied correctly even though the raw antialiased pixel isn't a flat match). Small-type screenshots show a clean single-line pill border with no doubled-seam artifact from the `-0.5px` margin overlap.

**Unchanged:** confirmed via `git status --short -- '*.png'` before each commit — zero existing baselines touched (neither component reuses or is used by anything with existing screenshots yet).

## New tokens

**`quantity-control.*`** (3, all `provisional: true`, no pre-registered group existed): `width` (69px), `button-size` (22px), `disabled-fill` (`{color.neutral.200}` = #CCCCCC).

**`stepper.*`** (5, all `provisional: true`, no pre-registered group existed): `count-box-width-large` (46px), `count-box-height-large` (26px), `cell-height-small` (23px), `box-bg` (#F7F7F7), `cell-border` (#EBEBEB).

Manifest: 533 → 541 design variables (+8, matches exactly).

## Files changed

Non-screenshot:
- `packages/ui/src/quantity-control/{QuantityControl.tsx,quantity-control.contract.ts,quantity-control.demos.tsx,index.ts,rules.md}` (new)
- `packages/ui/src/stepper/{Stepper.tsx,stepper.contract.ts,stepper.demos.tsx,index.ts,rules.md}` (new)
- `packages/ui/test/{quantity-control.test.tsx,stepper.test.tsx}` (new)
- `packages/tokens/src/component/{quantity-control.json,stepper.json}` (new)
- `packages/tokens/dist/**` (rebuilt, twice — once per component commit)
- `packages/ui/src/{contracts.ts,index.ts}` (registration)
- `packages/ui/test/{contracts.test.ts,browser/components.test.tsx}` (contract-name list, interaction tests, demoSets)

Screenshots: 11 new (`packages/ui/test/browser/__screenshots__/components.test.tsx/{quantity-control,stepper}-*.png`), 0 changed.

## Commits

1. `6b1c472` feat(ui): 新增加减号 QuantityControl 组件
2. `30fcd2a` feat(ui): 新增步进器 Stepper 组件
3. `89ee6da` refactor(ui): 自我审查修正——去掉误导性注释与未核实的图标命名推测

Commits 1 and 2 were built and verified independently: both components' code/tests/demos were written together, then split by temporarily holding the not-yet-committed component (source dir + test file + token JSON, via `mv` to the scratchpad, never `git stash`) out of the tree, hand-re-applying just that commit's slice of the four shared files (`contracts.ts`, `index.ts`, `contracts.test.ts`, `components.test.tsx`) from a diff against the final combined version, rebuilding `packages/tokens/dist/`, and running `typecheck` + the full `packages/ui` vitest run + `tools/structure` + `lint:tokens` before each commit — then restoring the held-back component and diff-confirming the shared files came back byte-identical to the tested combined version before committing the second half. Commit 3 is a same-day self-review fix (see below).

## Self-review

- Found and fixed: two unit-test helper functions had a stray `// eslint-disable-next-line no-cond-assign` comment referencing an ESLint rule that isn't configured anywhere in this repo (confirmed no `.eslintrc*`/`eslint.config.*` exists at all) — removed the misleading comments, kept the code.
- Found and fixed: `rules.md` for both components originally asserted "`Pluses`'s directory name comes directly from the Figma layer name" as fact; I have no actual evidence of that (I inferred it from the odd pluralized naming), so reworded both to flag it as an unverified guess rather than a stated fact.
- Verified: every new component token's `$description` avoids literal `{}` — the token build treats any `{...}` in *any* string field as an alias reference (this is the exact trap Task 5's report flagged); my first `tokens:build` attempt did in fact fail on one description that quoted ddds's inline-style object literal (`style={{ width: 69, height: 22 }}`) — reworded to prose before any commit was made, so this never shipped in a commit.
- Verified via pixel-sampling (not just visual inspection) that the `icon-brand`→`icon-tertiary` and `icon-primary`→`icon-tertiary` color switches are real and correctly wired for every boundary/disabled state on both components, in both Stepper sizes.
- Verified `TL_PRIMITIVE`: neither component's `.tsx` reaches into `color.neutral.*`/`color.*` directly — the two new colors that alias a primitive (`quantity-control.disabled-fill`) do so only inside the token JSON, matching `cart-button.disabled-fill`'s precedent exactly.
- Verified both components' variant/state/demo names line up exactly per `catalog.test.ts`'s three requirements (variant→demo, state→demo, callback exercised by some demo) — this was true on the very first implementation pass, no fix needed here.
- Re-read the full diff of both components end to end after the split-commit reconstruction and confirmed (via `diff` against the pre-split, fully-tested combined version) that the four shared files came back byte-for-byte identical — no drift introduced by the manual split.
- Confirmed no baseline PNG outside `quantity-control-*`/`stepper-*` was touched, and that the two commits' screenshot sets don't overlap.

## Concerns

1. **Stepper's minus icon (`Minus`) carries a rounded-square ring that ddds's own glyph doesn't have**, and it's most visible on the `large` type, which is otherwise completely chromeless in ddds (transparent button, no border at all) — so `large`'s minus now looks visibly "boxed" next to a bare-cross plus. This is the one real, unavoidable visual deviation in this task, forced by the icon library having no bare-minus asset (`Minus`/`circle-Minus` both bundle their own outline; there's no "Minuses" counterpart to the existing bare `Pluses`). Documented in `stepper/rules.md` under "决策：减号统一用 `Minus`". I flagged a follow-up suggestion (see below) to add a bare minus-bar SVG asset to the shared icon library so a future pass can drop this deviation.
2. **QuantityControl's lower-bound choice (disable, not delete) rests on an absence of evidence, not a positive confirmation.** ddds's shipped `加减号.tsx` implements neither behavior for the minus button at all (see "judgment calls" above); I chose disable because it's the one mechanism ddds's own code proves out (on the plus side), and because a repo-wide grep found zero trace of any delete/`onDelete` concept tied to this component. If a future Figma inspection surfaces a "变删除" variant that isn't in the shipped ddds code, this would need revisiting (analogous to Task 5's CartButton night-variant fix round) — but unlike that case, I did not build any delete-related code that would need to be *removed*, so the blast radius of being wrong here is smaller (only a documented decision, not shipped dead code).
3. **Stepper's `min`/`max` defaults (1/99) are new inventions, not derived from ddds**, which has no built-in bounds concept at all — its four states are driven entirely by an external `状态` string the caller computes itself. This is called out three times (props doc, contract description, rules.md) so callers don't mistake `99` for a meaningful business default.
4. **The small-type Stepper's middle (count) cell intentionally does not reproduce ddds's literal `width:24`**, because that value only produces ddds's intended visual under content-box sizing (this repo's Tailwind preflight is border-box everywhere), and copying it verbatim would clip two-digit counts to a 4px content area. Reproduced the *visual result* (auto width from `px-10 py-2` padding) instead of the incidental implementation detail; documented in `stepper/rules.md`.
5. Same commit-splitting overhead Task 5's report flagged (temporarily holding back one component's files, hand-reconstructing shared-file diffs, rebuilding tokens per commit) — mechanically more involved than one combined commit, but it's now a well-worn, verifiable pattern (diffed the reconstructed shared files against the pre-split tested version and confirmed byte-identical before either commit).

## Follow-up suggestion spawned (out of scope for this task)

Flagged a background task suggesting a bare minus-bar SVG icon asset (paired with the existing bare `Pluses` cross) be added to `packages/ui/src/icon/svg/`, so `Stepper`'s `large` type (and any future stepper-shaped control) doesn't need to borrow `Minus`'s boxed variant. Not done here — adding a new icon asset/registering it in `names.ts` is explicitly gated behind the "组件使用流程" ask-first process in `icon/rules.md`, and is unrelated to this task's own file scope.

---

## Fix round 1

Base: `89ee6da` (Task 6 final). Final: `ca4cbd8` (3 commits). `git status` clean at the end. Addresses the one Important and two Minor findings in `task-6-fix1-brief.md` (controller review of `6b1c472..89ee6da`).

### 1. (Important) Stepper minus icon — new `Minuses` bare-bar icon family (P3-R10)

Added `packages/ui/src/icon/svg/Minuses/{12,16,24,32}.svg`. Each file keeps only the horizontal-bar segment of the same-size `Pluses/<size>.svg` path — e.g. 12px `Pluses` is `M6 10V6V2M10 6H2` (vertical stroke + horizontal stroke in one path); `Minuses` keeps just `M10 6H2`. viewBox, `stroke-width`, `stroke-linecap` and the `stroke="#1A1A1A"` color convention are copied verbatim from the matching `Pluses` file. Verified with `diff` against all four `Pluses` sizes: the only line that differs in any of the four files is the `<path d="...">` value. All four sizes were added (not just the 12px `Stepper` uses), per the brief — it's an asset family, and the Icon gallery shows families by size.

Regenerated `packages/ui/src/icon/names.ts` via `pnpm --filter @ddmc-ds/ui gen:icons` (199 → 200 icons); the diff only inserts one `"Minuses"` line in the union type and one in `ICON_NAMES`, alphabetically between `"Minus"` and `"More"` — nothing else moved. `test/icon-names-freshness.test.ts` passes against the regenerated file.

Switched `Stepper.tsx`'s minus icon from `name="Minus"` to `name="Minuses"` in both `LargeStepper` and `SmallStepper`. `QuantityControl` is untouched — it still uses `circle-Minus`, whose ring is the faithful rendering of ddds's green outline, not a spurious box (see its own rules.md).

Docs/count updates:
- `stepper/rules.md` — replaced the old "决策：减号统一用 `Minus`（图标自带方框）" section (which had accepted the box-vs-bare asymmetry as "更可接受"/acceptable) with "决策：减号用新增的 `Minuses`（裸横杠）", citing ddds's `步进器.tsx:26,28` (`MINUS_PATH_20`/`MINUS_PATH_12`) and `:27,29` (`PLUS_PATH_20`/`PLUS_PATH_12`) as evidence all four ddds paths are bare lines with no box, and documenting exactly how `Minuses` was derived from `Pluses`.
- `icon.contract.ts`'s `name` prop description and `icon/rules.md`'s header: 199 → 200.
- `all-svgs-lazy.ts`'s comment: "199×4" → "200×4" (same file whose glob this count describes).
- `quantity-control/rules.md` (self-review, not asked for by the brief): one sentence in its own icon-decision section said "the icon library has no bare-bar icon at all" — no longer true once `Minuses` exists. Reworded to acknowledge `Minuses` now exists but doesn't fit QuantityControl's need for a ring (a bare bar still needs a separately-drawn stroke, which is exactly what `circle-Minus` avoids). Left as-is otherwise.

**Deliberately not changed:** the various "199"/"796" mentions inside `apps/docs/**` and `apps/export/**` comments and test titles (icon-subset tests, `ComponentPage.tsx`'s iframe-sizing comment, `export.ts`). Checked every hit by grep + reading context: none asserts a literal number — they all use `ICON_NAMES.length`, dynamic `toBeGreaterThan(0)`/`toBeLessThan(N)` bounds, or are prose comments describing the subset mechanism in general terms (e.g. "全量 796 个 SVG（199 个图标 × 4 个尺寸）" inside a comment explaining what happens if a plugin's file-matching breaks). The brief's own conditional — "docs gallery tests **if** they assert a number" — draws exactly this line. Also left untouched: `docs/superpowers/specs|plans/*.md` and `governance/census/**`, which are dated historical planning/audit snapshots, not living docs that should track the current count.

**Baselines.** All 8 Stepper baselines changed (every demo shows a minus); nothing else did. Regenerated with:
```
cd packages/ui && npx vitest run --project browser test/browser/components.test.tsx -t "stepper：" -u
```
(`-t "stepper："` — fullwidth colon, matching only the 8 screenshot-baseline test names — first run without `-u` confirmed exactly "8 failed | 101 skipped" before regenerating). Scope confirmed with the exact check the brief asked for:
```
$ git diff --stat 89ee6da HEAD -- '*.png'
 stepper-default-chromium-darwin.png               | Bin 910 -> 745 bytes
 stepper-disabled-chromium-darwin.png              | Bin 932 -> 777 bytes
 stepper-max-reached-chromium-darwin.png           | Bin 971 -> 812 bytes
 stepper-min-reached-chromium-darwin.png           | Bin 665 -> 517 bytes
 stepper-small-default-chromium-darwin.png         | Bin 1297 -> 1121 bytes
 stepper-small-disabled-chromium-darwin.png        | Bin 1298 -> 1146 bytes
 stepper-small-max-reached-chromium-darwin.png     | Bin 1338 -> 1185 bytes
 stepper-small-min-reached-chromium-darwin.png     | Bin 1037 -> 881 bytes
 8 files changed, 0 insertions(+), 0 deletions(-)
```

Opened all 8 (cropped to the non-white content bbox and upscaled 10× nearest-neighbor, since the raw PNGs are only ~24-26px tall):

| Baseline | Value | Confirmed |
|---|---|---|
| `stepper-default` | 5 | minus is now a bare dark bar, same weight/style as the bare cross plus; no box |
| `stepper-min-reached` | 1 | minus bare bar, correctly grey (`icon-tertiary`, disabled); plus still dark |
| `stepper-max-reached` | 10 | minus dark (enabled); plus bare cross, correctly grey (disabled) |
| `stepper-disabled` | 3 | both minus and plus bare, both grey (disabled) |
| `stepper-small-default` | 5 | same bare-bar minus inside the 3-cell segmented pill; border/seam unaffected |
| `stepper-small-min-reached` | 1 | minus bare + grey, plus dark; pill border intact |
| `stepper-small-max-reached` | 10 | minus dark, plus bare + grey; pill border intact |
| `stepper-small-disabled` | 3 | both bare + grey; pill border intact |

All 8 confirmed correct: bare-bar minus matching the bare-cross plus in weight and style, correct per-state coloring carried over unchanged from the pre-existing `iconColorClass` logic, no leftover ring/box, no seam artifacts on the small type's segmented border.

### 2. (Minor) Stepper `max` default → unbounded

TDD. Added a failing unit test first (`test/stepper.test.tsx`, "不传 max 时没有上限：很大的 value 不会被钳制，加号也不会被禁用"), ran it against the pre-fix code and confirmed RED: `<Stepper value={1000000} onChange={...} />` rendered `99` (clamped to the old default ceiling) with the plus button carrying `disabled=""`. Changed `Stepper.tsx`'s destructured default from `max = 99` to `max = Infinity`; reran, GREEN — value renders unclamped (`1000000`) and the plus stays enabled. `min` stays `1`, untouched, per the brief.

Updated the `max` prop's JSDoc in `Stepper.tsx`, the `max` field's contract `description` in `stepper.contract.ts`, and two spots in `rules.md`: "关键 Props" (explains `99` was an invented, non-ddds-derived number — re-read ddds's `步进器.tsx` in full for this fix round and confirmed it has no `min`/`max`/`value` concept at all, only `count` + an external `状态` enum, so there was never a real default to preserve) and "常见误用" (the risk is now the opposite one: forgetting to pass `max` when a real business ceiling is needed, since the component no longer supplies one).

`max-reached` demos/variants already passed `max` explicitly (`max={10}` / `max: 10` in both `stepper.demos.tsx` and `stepper.contract.ts`), so they needed no change. Confirmed this item caused zero baseline drift: reran the full browser suite after this change alone (before item 3 existed) — 109/109, no new screenshot diffs.

### 3. (Minor) Stepper step-overshoot browser test

Mirrors `QuantityControl`'s existing test in `packages/ui/test/browser/components.test.tsx`. The brief cites "~1077–1082"; that doesn't match this file (272 lines total) — the actual test is at lines 182–187 (`'step 越过边界时钳制到 max 才调用 onChange，不是原始越界值'`, `defaultValue={8} step={5} max={10}` → `onChange` called once with `10`, not the raw `13`). Found it by matching the behavior `task-6-report.md` itself describes ("clamped value (10), not the raw overshoot (13)"), not the line number, so this wasn't treated as a brief/code contradiction worth a `NEEDS_CONTEXT` — the intended target was unambiguous once matched by content.

Added the equivalent Stepper test in the same file's `describe('Stepper 交互', ...)` block: `defaultValue={8} step={5} max={10}`, click 增加 once, expect `onChange` called once with `10`.

TDD rigor check: since `Stepper` already shares the exact same clamp-then-compare-then-fire shape as `QuantityControl` (`clampStepperValue` mirrors `clampQuantity`), this is a coverage addition for already-correct logic, not a bugfix — it was expected to pass immediately, and did on the first run. To confirm the test isn't a tautology, temporarily sabotaged `Stepper.tsx`'s `commit()` (`onChange?.(next)` instead of `onChange?.(clamped)` — i.e. skip the clamp when reporting the new value), reran → genuine RED, `onChange` received `13` instead of `10`. Reverted the sabotage (`git diff` against the item-2 commit confirmed byte-identical, no residue), reran → GREEN.

Side effect of the sabotage run worth recording: Vitest's browser mode auto-captures a screenshot on a failing test and saves it directly under `test/browser/__screenshots__/components.test.tsx/` (not `.vitest-attachments/`, so — unlike the actual/diff images `toMatchScreenshot` produces on a mismatch — this one is *not* gitignored). It landed as `Stepper----step----------max-----onChange---------fix-round-1--3--1.png`. Deleted it immediately after the RED check and before staging anything; `git status --short -- '*.png'` was re-checked clean of it, and the final png diff in §1 is exactly the 8 Stepper files, nothing more.

### Commands run (full `component-standard.md` §9 list, run once, after all three items were implemented and verified, before the last commit)

```
pnpm -r run typecheck   → 11/11 workspace projects: Done, 0 errors
pnpm -r run test        → all 11 projects green, 2275 tests total, 0 failed
                            (Task 6's own final count was 2273; +2 here: 1 new
                            unit test for item 2, 1 new browser test for item 3)
                            tokens 105, governance 70, token-lint 124, ui 451,
                            figma 373, biz 86, blocks 136, structure 435,
                            page 236, export 48, docs 211
                            (same pre-existing expected error-path print lines
                            in packages/page and "Cart" missing-icon warning in
                            apps/docs that Task 6's own report already noted —
                            unrelated to this fix round)
pnpm lint:tokens        → 检查了 221 个文件，没有发现写死的数值。（file count unchanged —
                            no new .ts/.tsx source files, only edits + 4 new
                            .svg assets, which lint:tokens doesn't scan）
pnpm check:pages        → 检查了 1 个页面，没有发现问题。
pnpm manifest           → 541 个设计变量、20 个组件、10 个楼层/骨架、1 个页面 — all
                            unchanged (this fix round adds an icon asset and a
                            prop-default/test change, no new tokens/components)
pnpm export product-detail → 704 KB / 2048 KB，12 个图标 — unchanged (neither
                            component is wired into product-detail yet)
pnpm docs:build         → exit 0, built in ~450ms (same pre-existing >500KB
                            TokensPage chunk-size warning Task 6's report noted)
```

Focused checks run while iterating (in addition to the full list above): `packages/ui` typecheck + unit project after item 1's source/rules edits; targeted `vitest run --project unit test/stepper.test.tsx` through item 2's RED → GREEN cycle; targeted `vitest run --project browser ... -t "越过边界"` and then the full `test/browser/components.test.tsx` suite through item 3's RED → GREEN cycle; `apps/docs` and `apps/export`'s own `vitest run` right after item 1 specifically, since that's where the rest of the icon-count-derived assertions live (211/211 and 48/48, both matching Task 6's own counts exactly).

### Self-review

- Confirmed the four new `Minuses` SVGs are byte-identical to their matching `Pluses` file except for the `<path d="...">` value, via `diff` on all four sizes.
- Confirmed via `git diff --stat 89ee6da HEAD -- '*.png'` that only the 8 Stepper baselines changed — no `QuantityControl` or other component baseline moved.
- Found and fixed, beyond the brief's literal ask: `quantity-control/rules.md` had a sentence that became false the moment `Minuses` was added; reworded it rather than leaving a claim I knew I'd just invalidated sitting next to it.
- Deleted a stray non-gitignored failure-screenshot artifact produced by the item-3 TDD sabotage step before it could be staged (see §3) — confirmed via `git status --short` it never appears in any commit.
- Confirmed `git diff 89ee6da HEAD --stat` touches exactly 22 files — 4 new `Minuses` SVGs, 8 regenerated Stepper PNGs, 10 source/contract/rules/test edits — no other component, contract, or token file appears anywhere in the diff.
- Re-read ddds's `步进器.tsx` in full for item 2 and confirmed directly (not just from memory of Task 6's own report) that it has no `min`/`max`/`value` concept at all, so the old `99` default truly had no source to defend.
- Checked that removing the `max=99` default doesn't affect any existing demo/variant/baseline: every `max-reached` demo/variant already sets `max` explicitly, and the `default`/`min-reached`/`disabled` demos never approach a scale where "no ceiling vs. 99" would render differently — confirmed by rerunning the full browser suite after item 2 alone, before item 3's test existed, with zero new diffs.
- Verified `git status` is clean and no `.env.local`/token files were created, no `git stash`/`timeout`/`playwright install` was used anywhere in this fix round, and `~/App/ddds` was only ever read, never written.

### Concerns

None blocking. One minor discrepancy noted for the record: the brief's cited line range for `QuantityControl`'s step-overshoot test ("~1077–1082") doesn't match `components.test.tsx`'s actual size (272 lines; the test is at 182–187). This didn't block the work — the test was unambiguous to locate by matching the behavior `task-6-report.md` already describes — but flagging it in case the line numbers were meant to point at something else that a plain text search wouldn't have surfaced.

### Commits

1. `0770a78` fix(ui): 步进器减号图标改用新增的 Minuses 裸横杠族
2. `fb40c62` fix(ui): 步进器 max 默认改为无上限
3. `ca4cbd8` test(ui): 补充步进器 step 越界钳制的浏览器测试
