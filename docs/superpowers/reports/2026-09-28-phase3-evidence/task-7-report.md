# Task 7 report — 选择按钮 SelectButton、开关 Switch

Base: `ca4cbd8`. Final: `8568485`（2 commits）。`git status` clean at the end.

## What was implemented

1. **`SelectButton`** (`packages/ui/src/select-button/`) — new ui component, the contracted/cataloged deliverable. An accessible, options-data-driven mutually-exclusive choice group: `role="radiogroup"` wrapping `role="radio"` rows, controlled `value`/uncontrolled `defaultValue`, `onChange({ value })` (object payload), group-level `type` (`default`/`green-card`) and `disabled`, required `aria-label`. Each option is `{ value, label, subtitle?, tag?, disabled? }`. Implements the full WAI-ARIA radio-group keyboard pattern: roving tabindex (only the checked item — or the first enabled item if none checked — is tabbable), all four arrow keys move focus **and** selection with wrap-around and skip-disabled, Space selects the currently focused item (Enter/click reuse the same native-`<button>` `onClick` path).
2. **`SelectButtonOption`** (same directory, `SelectButtonOption.tsx`) — the independent, 1:1 ddds-visual atom (24×24px hit area, `role="radio"` + `aria-checked`, `state`/`type`/`onClick`). Exported for reuse but **not separately contracted/cataloged** — see the group-API decision below. Not wired into any page yet (see Concerns).
3. **`Switch`** (`packages/ui/src/switch/`) — new ui component. Three sizes (`large`/`medium`/`small`, matching ddds's 56×32/48×24/32×16), `checked`/`defaultChecked`/`onChange(checked)`, native `<button role="switch" aria-checked>`, `disabled` = native `disabled` attribute (matching `Button`'s own disabled treatment, per ruling 3), required `aria-label`. Track-color and thumb-position transitions consume `motion.duration.normal`/`motion.easing.standard` (first real consumer of these pre-registered semantic tokens).
4. Two new component-token groups: `packages/tokens/src/component/select-button.json` (5 tokens), `switch.json` (4 tokens) — see "New tokens" below.

## The group API decision (ruling 1) and why

Ruling 1 offered two shapes: **(a)** an atom `SelectButton` + a container `SelectButtonGroup` in the same directory, or **(b)** a single group-level component taking `options` data, and asked me to decide after reading ddds's actual usage and checking what `tools/structure`/the catalog tests allow one directory to export/contract.

**What ddds actually shows.** `选择按钮.tsx` is a bare 24×24px circle with **no label, subtitle, or tag of its own** — `grep`-ing the whole ddds repo turns up exactly two real usages, both "bare dot, content owned externally": (1) `Cell`'s (`GroupedRow`'s) "单选按钮" trailing-accessory type — `<选择按钮 状态={单选状态} 类型={单选类型} />`, with the row's own title/subtitle and the cross-row "which one is selected" grouping logic living entirely outside the component; (2) the Figma source dump (`.superpowers/material/2026-09-23-figma-dumps/fig.xml`, "商品详情-单品/搭配购买2" frame) shows the same dot as a small overlay indicator on top of a **full product card** (image + title + price + stepper), again with the "content" being a much larger sibling component, not text baked into the dot. ddds never couples a label to this component — whatever couples them is always a bigger external container.

**Why a group-shaped component is unavoidable regardless of (a)/(b).** Ruling 1's closing paragraph is a hard requirement independent of which option is picked: page JSON must describe "the whole choice" via `options`/`value` data props with a `{ value }`-payload callback, and the WAI-ARIA keyboard semantics (roving tabindex, arrow-key nav, skip-disabled) are inherently group-level behavior that N independent bare dots cannot provide. So *some* options-driven container has to exist and be the one that's registered — the only real choice is whether a standalone bare atom *also* survives alongside it.

**Decision: structurally (a), because Cell already tells us the bare atom will be needed again.** `packages/ui/src/cell/rules.md`'s own "决策" section says Cell's "单选按钮" trailing type was deliberately deferred *because* `选择按钮` hadn't been migrated yet — i.e., a future task is expected to wire a **bare, non-grouped** dot into Cell, mirroring ddds's own real composition pattern. Dropping the atom now (option b) would make that later integration re-invent it. So both pieces are kept, in the same directory `select-button/`, exactly as `tools/structure`'s `checkFileSet` allows (an "existence check, not exhaustive" — confirmed by reading `file-set.ts` and its own `Pressable`/`OptionalPressable` precedent comment) and as `catalog.test.ts` requires (one contract per directory; a second export needs no separate contract).

**Naming diverges from ruling 1's illustrative names, on purpose.** Ruling 1's example calls the atom `SelectButton` and the container `SelectButtonGroup`. I did the opposite — atom = `SelectButtonOption`, container = `SelectButton` — because:
- `component-standard.md` rule 6 lists "SelectButton" alongside `Switch`/`Stepper`/`QuantityControl` as one of the self-sufficient, `value`+`onChange`-holding components; none of those is atom+group split, so naming the options-driven, page-facing piece `SelectButton` keeps that list literally true.
- Every existing contract's `name` equals `PascalCase(directory)` with zero exceptions (`stepper/`→`Stepper`, `quantity-control/`→`QuantityControl`, …). The directory can only reasonably be called `select-button` (matches the task title, the brief, and the CLAUDE.md-equivalent index everywhere else in this project). Naming the *contract* `SelectButtonGroup` while the directory/required-file is `SelectButton` would be the first name/directory mismatch in the repo; naming the contract `SelectButton` (matching dirname) avoids introducing that.
- The `Pressable`/`OptionalPressable` precedent for "one directory, two exports, one contract" was justified because the *uncontracted* export (`OptionalPressable`) has no independent Figma identity. Here it's the reverse — `SelectButtonOption` is the one with the real Figma node (`3460:14424`); `SelectButton` (the group) has none. The *mechanism* (one directory, one contract, an extra permitted file) is identical to the precedent; the *reason* for which export gets merged is inverted, so I called this out explicitly in `rules.md`'s "组 API 决策" section rather than silently mirroring the precedent's justification text.

Internally, `SelectButton`'s per-row buttons cannot reuse `SelectButtonOption` directly (it renders its own `<button role="radio">`, and nesting a `<button>` inside the group's own per-row `<button role="radio">` is invalid HTML). Both instead render a shared, non-interactive `SelectButtonMark` (`aria-hidden`, no button), each wrapping it in their own correct button semantics.

## TDD evidence

**RED** (written first, run against the pre-implementation tree):

```
$ npx vitest run --project unit test/select-button.test.tsx test/switch.test.tsx test/contracts.test.ts
 FAIL  test/select-button.test.tsx
Error: Cannot find module '../src/select-button/SelectButton.js' imported from .../test/select-button.test.tsx
 FAIL  test/switch.test.tsx
Error: Cannot find module '../src/switch/Switch.js' imported from .../test/switch.test.tsx
 FAIL  test/contracts.test.ts > ... > 包含全部组件的契约，包括 Sheet 与 Toast
AssertionError: expected [ 'Badge', 'Button', …(14) ] to deeply equal [ 'Badge', 'Button', …(16) ]
  - "SelectButton", "Switch" missing from received
 Test Files  3 failed (3)
      Tests  1 failed | 1 passed (2)

$ npx vitest run --project browser test/browser/components.test.tsx -t "SelectButton|Switch"
Error: Failed to resolve import "../../src/select-button/SelectButton.js" from "test/browser/components.test.tsx"
 FAIL  |browser (chromium)| test/browser/components.test.tsx
Error: Failed to import test file .../test/browser/components.test.tsx
 Test Files  1 failed (1)
```

**GREEN** after implementing (first pass, no fix-up needed for any interaction test):

```
$ npx vitest run --project unit test/select-button.test.tsx test/switch.test.tsx test/contracts.test.ts test/catalog.test.ts
 Test Files  4 passed (4)
      Tests  257 passed (257)

$ npx vitest run --project browser test/browser/components.test.tsx -t "SelectButton 交互|Switch 交互"
 Test Files  1 passed (1)
      Tests  13 passed | 125 skipped (138)
```

Screenshot baselines: first run per demo reported "No existing reference screenshot found; a new one was created" (expected — this **is** the RED→creation step for the visual assertions) for all 15 select-button/switch demos; the immediate re-run matched all 15 against the just-created baselines.

**Unit-test coverage** (`test/select-button.test.tsx`, 25 tests / `test/switch.test.tsx`, 8 tests — all SSR via `renderToStaticMarkup`, no jsdom in this package):
- `nextEnabledIndex` (exported pure function): next/prev enabled index, wrap in both directions, all-disabled no-op, single-enabled-option stays put.
- `SelectButton`: no selection by default, `defaultValue` picks initial selection, `value` wins over `defaultValue`, whole-group `disabled` puts native `disabled` on every option, a single option's own `disabled` only affects that option, roving-tabindex markup (first-enabled when nothing selected, the selected one otherwise, first-*enabled* when the very first option is itself disabled), `role="radiogroup"`/`aria-label` on the root and `role="radio"` per option, subtitle/tag text actually renders, contract markers.
- `SelectButtonOption` (added during self-review — see below): default renders `role="radio"`/unselected/not disabled, `state="selected"` → `aria-checked="true"`, `state="disabled"` → native `disabled` + `aria-checked="false"`, `type="green-card"` doesn't change structure.
- `Switch`: default `aria-checked="false"`, `defaultChecked` sets initial state, `checked` wins over `defaultChecked`, `disabled` → native `disabled` present/absent, `role="switch"`/`aria-label`, all three sizes render, contract markers.

**Browser-test coverage** (`test/browser/components.test.tsx`, all first-try green):
- `SelectButton 交互` (7 tests): click fires `onChange({ value })` (object, not positional); roving tabindex moves to the newly-selected option and the old one reverts to `-1`; arrow keys move focus+selection, skip a disabled middle option, and wrap in both directions (`ArrowDown` from the last option wraps to the first, `ArrowUp` from the first wraps to the last, both skipping the disabled one); Space selects the item Tab lands on when nothing was selected yet; re-clicking the already-selected option fires nothing; a single disabled option ignores a forced click; the whole group disabled ignores a forced click on any option.
- `Switch 交互` (6 tests): click toggles + calls `onChange(!checked)`; Enter toggles; Space toggles; disabled ignores a forced click; `aria-checked` flips after a click; the accessible name resolves to the `aria-label` text.

## Full-suite results (final state, after both commits, `component-standard.md` §9 run in full)

```
pnpm -r run typecheck   → 11/11 workspace projects: Done, 0 errors
pnpm -r run test        → all 11 projects green, 2404 tests total, 0 failed:
                            tokens 105, governance 70, token-lint 124, ui 549,
                            figma 373, biz 86, blocks 136, structure 455,
                            page 236, export 48, docs 226
                            (packages/page's own expected error-path print lines
                            and apps/docs's pre-existing "Cart"/"__demo_unknown__"
                            missing-icon warnings are unrelated, pre-existing —
                            same ones Task 5/6 already noted)
pnpm lint:tokens        → 检查了 228 个文件，没有发现写死的数值。
pnpm check:pages        → 检查了 1 个页面，没有发现问题。
pnpm manifest           → 22 个组件（20→22：+SelectButton +Switch）、
                            10 个楼层/骨架、1 个页面、550 个设计变量（541→550，+9）
pnpm export product-detail → 706 KB / 2048 KB，12 个图标（unchanged — neither
                            component is wired into product-detail yet）
pnpm docs:build         → built in ~465ms, exit 0 (pre-existing >500KB
                            TokensPage chunk-size warning, unrelated)
```

Run in full twice: once immediately after implementation (before splitting into per-component commits), once again after both commits landed, as the final check. `packages/ui`'s own `vitest run` (unit+browser) was additionally re-run at every stage of the manual commit split (SelectButton-only slice: 22 files/505 tests green; combined slice restored: 23 files/549 tests green) to make sure the split never left an inconsistent intermediate state.

## ddds comparison table

### SelectButton / SelectButtonOption (source: `~/App/ddds/src/components/选择按钮/选择按钮.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| hit area | `选择按钮.tsx:71` (`width:24,height:24`) | Tailwind `h-24 w-24` (existing) | 24px | ✅ |
| mark outer diameter (all 3 states) | `选择按钮.tsx:78,81,84` (r=8.25+stroke 1.5 ⇒ ⌀18; r=9 solid ⇒ ⌀18) | Tailwind `h-18 w-18` (existing) | 18px | ✅ |
| stroke width (unselected/disabled) | `:78,84` (`strokeWidth="1.5"`) | `vars.size['1-5']` (existing) | 1.5px | ✅ |
| default·unselected fill | `:32` (`light.white`) | `vars.color.bg.card` (existing) | #FFFFFF | ✅ |
| default·unselected stroke | `:32` (`dark.black20`) | `select-button.unselected-stroke` (alias `{color.neutral.200}`) | #CCCCCC | ✅ (no existing semantic alias for black20 — `border.default` is black10/#E6E6E6, a different value) |
| default·selected fill | `:32` (`accentGreen.primary`) | `vars.color.brand.default` (existing) | #00B740 | ✅ |
| green-card·selected fill / unselected-stroke | `:21,33` (`GOLD_FILL`, reused for both) | `select-button.gold-fill` | #EFD573 | ✅ same one token reused for both, matching ddds reusing the same const |
| green-card·unselected fill | `:22,33` (`GOLD_UNSEL`) | `select-button.gold-unselected-fill` | #FFF1BF | ✅ |
| disabled fill | `:24` (`DISABLED_FILL`, ddds: "接近 dark.black4/black10 但不完全一致") | `select-button.disabled-fill` | #F4F4F5 | ✅ (kept ddds's exact value, no just-close-enough aliasing) |
| disabled stroke | `:25` (`DISABLED_STROKE`) | `select-button.disabled-stroke` | #EAEAEB | ✅ |
| checkmark path | `:46` (bare `M2 7.5L5 11L9 3`, no outline, 10×14 viewBox) | `Icon name="Check 2" size={12}` | ring+check combined | ❌ intentional — no bare-checkmark icon exists in the shared library (`Check 1`/`Check 2`/`circle-Check` all bundle their own outline, the same class of gap Task 6 hit for a bare minus-bar); `Check 2`'s outline is the only *circular* one of the three, and recoloring the whole icon `icon-inverse` (white) turns the outline into a faint inset ring rather than a contrasting second circle — verified visually (10× crop), see Concerns |
| checkmark size vs. ddds bbox | 10×14 (non-square) vs. `Icon`'s 12/16/24/32 | `size={12}` | 12×12 | direction: width +20%, height −14% (opposite directions, same pattern as Task 5's CartButton icon approximations) |
| checkmark color | `:37,87` (always `light.white`, both types) | `icon-inverse` (existing) | #FFFFFF | ✅ |
| `role="radio"` + `aria-checked` | `:72-74` (unconditional on the atom) | — | same | ✅ ported 1:1 onto `SelectButtonOption`; the group's own per-row `<button>` carries the same attributes independently (see decision above) |
| label/subtitle/tag, `options`/`value`/`onChange`, `aria-label`, keyboard nav | not present at all — ddds's atom has no text and no grouping concept | new data-driven group API | — | new, ruling 1 (page-JSON "whole choice" requirement) — not a ddds port, an invented extension the same way Task 6 invented Stepper's value semantics |

### Switch (source: `~/App/ddds/src/components/开关/开关.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| width · large | `开关.tsx:25` (`width:56`) | `switch.width-large` | 56px | ✅ |
| width · medium | `:26` (`width:48`) | `switch.width-medium` | 48px | ✅ |
| width · small | `:27` (`width:32`) | `vars.size['32']` (existing, on the shared dimension ladder) | 32px | ✅ |
| height · large/medium/small | `:25-27` (32/24/16) | `vars.size['32']`/`['24']`/`['16']` (existing) | 32/24/16px | ✅ |
| thumb size · large/medium/small | `:25-27` (24/20/14) | `vars.size['24']`/`['20']`/`['14']` (existing) | 24/20/14px | ✅ |
| thumb inset · large/medium/small | `:25-27` (`thumbOff` 4/2/1) | `vars.size['4']`/`['2']`/`['1']` (existing) | 4/2/1px | ✅ |
| thumb travel · large/medium/small | `:25-27` (`translateX` 24/24/16) | `vars.size['24']`/`['24']`/`['16']` (existing) | 24/24/16px | ✅ |
| track off color | `:19` (`TRACK_OFF`, ddds: "Figma iOS系统灰，不在通用色板中") | `switch.track-off` | #E8E8EA | ✅ (nearest semantic, `neutral.100`/#E6E6E6, is a different value — no aliasing) |
| track on color | `:53` (`accentGreen.primary`) | `vars.color.brand.default` (existing) | #00B740 | ✅ |
| thumb fill | `:66` (`light.white`) | `bg-card` (existing) | #FFFFFF | ✅ |
| thumb shadow | `:30` (`THUMB_SHADOW`, two layers, ddds comment "2dp+24dp") | `switch.thumb-shadow` (`$type: "string"`, raw CSS) | `0px 2px 4px 0px rgba(0,0,0,.08), 0px 4px 24px 0px rgba(0,0,0,.08)` | ✅ value; registered as a raw CSS string (same technique as `motion.easing.*`) because the existing `shadow.level-*` tokens are all single-layer and DTCG's structured shadow type doesn't fit two layers without inventing new plumbing |
| transition duration | `:54,69` (`200ms`) | `motion.duration.normal` (existing semantic, pre-registered citing this exact file/line) | 200ms | ✅ first real consumer of this token |
| transition easing | `:54,69` (`ease`) | `motion.easing.standard` (existing semantic) | `cubic-bezier(0.4,0,0.2,1)` | ✅ closest semantic match (`standard` is documented for in-place, non-directional transitions; `decelerate`/`accelerate` are for screen-entry/exit, not applicable here) |
| track/thumb shape | `borderRadius:100`/`'50%'` — true pill/circle, no smoothing | Tailwind `rounded-full` (existing) | pill/circle | ✅ — no `Squircle` (real circles/pills have no continuous-curvature need, per `squircle/rules.md`'s own "when not to use" guidance) |
| `role="switch"` + `aria-checked` | `:43-44` | — | same | ✅ |
| `checked`/`defaultChecked`/`onChange`, `size` naming, `aria-label` (required) | ddds prop is `active`/`尺寸`（大/中/小） | renamed `checked`/`defaultChecked` (brief specifies these exact names), `size: 'large'|'medium'|'small'` | — | naming only — brief's own wording ("checked/onChange") plus this repo's abstract-size-name convention (`Button`, `CartButton`, `Stepper`) |

## New and reviewed baselines (15, all opened and visually inspected; several pixel-cropped/upscaled for close inspection)

**SelectButton (7):** `select-button-unselected` (three plain outline rings), `select-button-selected` (option 2 solid green + white check, others plain), `select-button-disabled` (option 1 selected/green, option 2 pale near-invisible gray — confirmed this low contrast is ddds's own literal hex values, not a rendering bug), `select-button-group-disabled` (selected option stays green/checked, the rest show the disabled gray — deliberate, see decision below the table), `select-button-with-subtitle` (two-line address rows, clean wrap within 375px), `select-button-with-tag` (inline green tag next to the label), `select-button-green-card` (gold fill, 10× crop confirmed a faint white inset ring from the `Check 2` icon's own outline — the documented checkmark deviation, not a defect).

**Switch (8):** `switch-on`/`switch-off` (large, green/gray track, thumb at right/left), `switch-disabled-on`/`switch-disabled-off` (faded via `opacity-disabled`), `switch-medium-on`, `switch-small-on`, `switch-small-off`. Pixel bounding-box check confirmed exact widths (56/49≈48/33≈32, the +1 being antialiasing) and heights slightly over the nominal 32/24/16 by 1–3px — verified this is the thumb's own soft box-shadow bleeding past the track edge (matches ddds's un-clipped shadow), not a sizing bug.

**Unchanged:** `git diff --stat ca4cbd8 HEAD -- '*.png'` — none listed (all 15 PNGs are `Bin 0 -> N bytes`, i.e. new files); no existing baseline anywhere in the repo was touched (also implicitly confirmed by every other package's/component's own screenshot tests staying green throughout).

**Decision documented in `select-button/rules.md`:** when the whole group is `disabled`, the *currently selected* option keeps its normal selected (green/gold + check) visual instead of also turning gray — ddds's `状态` enum treats selected/disabled as mutually exclusive per-atom states and has no combined case to copy, so this is a new judgment call: showing every option (including the selected one) as flat gray would make it impossible to tell what was chosen once the group is read-only, which seemed like a worse outcome than a still-colored, non-interactive selected mark.

## New tokens

**`select-button.*`** (5, all `provisional: true`): `unselected-stroke` (#CCCCCC, alias `{color.neutral.200}`), `disabled-fill` (#F4F4F5), `disabled-stroke` (#EAEAEB), `gold-fill` (#EFD573), `gold-unselected-fill` (#FFF1BF).

**`switch.*`** (4, all `provisional: true`): `width-large` (56px), `width-medium` (48px), `track-off` (#E8E8EA), `thumb-shadow` (raw two-layer CSS `box-shadow` string).

No pre-registered token group existed for either component name, so no `plannedComponent` removal was needed (component-standard rule 4's "remove plannedComponent in the same commit" only applies when a group was pre-registered ahead of the component landing — neither `select-button` nor `switch` had one). Manifest: 541 → 550 design variables (+9, matches exactly: 5 + 4).

## Files changed

Non-screenshot, split across two commits (see below):
- `packages/ui/src/select-button/{SelectButton.tsx,SelectButtonOption.tsx,select-button.contract.ts,select-button.demos.tsx,index.ts,rules.md}` (new)
- `packages/ui/src/switch/{Switch.tsx,switch.contract.ts,switch.demos.tsx,index.ts,rules.md}` (new)
- `packages/ui/test/{select-button.test.tsx,switch.test.tsx}` (new)
- `packages/tokens/src/component/{select-button.json,switch.json}` (new)
- `packages/tokens/dist/**` (rebuilt, once per commit so each commit's dist matches only its own token source)
- `packages/ui/src/{contracts.ts,index.ts}` (registration)
- `packages/ui/test/{contracts.test.ts,browser/components.test.tsx}` (contract-name list, interaction tests, demoSets)

Screenshots: 15 new (`packages/ui/test/browser/__screenshots__/components.test.tsx/{select-button,switch}-*.png`), 0 changed.

## Commits

1. `9098b32` feat(ui): 新增选择按钮 SelectButton 组件
2. `8568485` feat(ui): 新增开关 Switch 组件

Both components' code/tests/demos were written and fully verified together first (TDD red→green, full `packages/ui` vitest run, full repo `pnpm -r run test`/`typecheck`/`lint:tokens`/`check:pages`/`manifest`/`export`/`docs:build` — see "Full-suite results"), then **split into two commits after the fact**: Switch's entire source/token/test files were moved out to a scratchpad directory (`mv`, never `git stash`), the four shared files (`contracts.ts`, `index.ts`, `contracts.test.ts`, `components.test.tsx`) were hand-edited back down to their SelectButton-only slice, tokens were rebuilt, `typecheck`+full `packages/ui` vitest run+`lint:tokens` were re-run green (505/505 tests) before committing SelectButton alone; then Switch's files and the full combined shared-file versions were restored from the scratchpad backups, diffed byte-for-byte against the pre-split combined versions to confirm zero drift, tokens rebuilt again, the full suite re-run green (549/549) before committing Switch. This mirrors the pattern Tasks 5/6 used for the same reason (one commit per component with a self-contained, individually-green state) — see Concerns for the same overhead note those reports already flagged.

## Self-review

- Found and fixed: `SelectButtonOption` (the reusable, uncontracted atom) shipped with **zero test coverage** — the required browser/unit coverage list is about `SelectButton` (the group), so nothing forced a check on the atom, but it's still shipped, documented, exported code. Added 4 SSR unit tests (`test/select-button.test.tsx`) covering default render, `state="selected"`, `state="disabled"` (native `disabled` + `aria-checked`), and `type="green-card"` not breaking structure.
- Verified `git diff --stat ca4cbd8 HEAD -- '*.png'` lists only the 15 new files (all `Bin 0 -> N`) — no existing baseline anywhere in the repo changed.
- Verified the two commits' shared-file edits reconstruct byte-identical to the originally-tested combined versions (`diff` against scratchpad backups of `contracts.ts`/`index.ts`/`contracts.test.ts`/`components.test.tsx`, all four "IDENTICAL") — the manual split didn't silently drop or duplicate anything.
- Verified every new component token's `$description` avoids literal `{}` (the exact trap Task 5's report flagged) — none of the 9 new tokens' descriptions quote a JS/CSS object literal.
- Verified `TL_PRIMITIVE`: neither component's `.tsx` reaches into `color.neutral.*`/`color.green.*`/etc. directly — the one primitive alias (`select-button.unselected-stroke` → `{color.neutral.200}`) lives only in the token JSON, matching the `cart-button.disabled-fill`/`quantity-control.disabled-fill` precedent.
- Verified the `SIZE_SPEC`/`MARK_COLORS` lookup objects in `Switch.tsx`/`SelectButtonOption.tsx` hold only `vars.*` token references, never bare numeric/color literals — confirmed both by reading `tools/token-lint/src/scan-ts.ts`'s actual `checkStyleNumber` logic (a lookup table typed as a plain interface, not `CSSProperties` and not named `*Style(s)`, is out of scope for that check — the same mechanism `Button.tsx`'s own `SIZE_SPEC.iconSize: 16` already relies on) and by the real `pnpm lint:tokens` run passing clean.
- Verified every demo/variant/state name lines up exactly with `catalog.test.ts`'s three requirements (variant→demo, state→demo, callback exercised by some demo) — true on the first implementation pass for both components, no fix needed.
- Confirmed no `.env.local`/token files were created, `git stash`/`timeout`/`playwright install` were never used, and `~/App/ddds` was only ever read.

## Concerns

1. **The `Check 2` icon's bundled outline ring on the selected mark is a real, visible (if minor) deviation from ddds**, which has no ring at all on its checkmark — see the comparison table row above. Forced by a genuine gap in the shared icon library (no bare-checkmark asset exists; all three "Check"-family icons bundle their own outline), the same class of gap Task 6 hit for a bare minus-bar and resolved the same way (pick the closest available option, document the deviation, don't block). Mitigated by recoloring the whole icon white so the ring reads as a faint inset highlight rather than a contrasting second circle, verified via a 10× pixel crop. Per this task's own instructions I did not add a new icon asset or spawn a follow-up task chip for it; flagging it here as the equivalent of Task 6's `Minuses`-icon situation, in case a future pass wants to add a bare checkmark asset the same way `Minuses` was added.
2. **`SelectButtonOption` (the reusable bare atom) is not wired into anything yet.** It exists because Cell's own `rules.md` explicitly defers its "单选按钮" trailing accessory type pending this component landing, but actually updating `Cell` to use it is out of this task's scope (Cell wasn't listed in the brief, and its "decision" section frames that wiring as a separate future step). It's tested (added during self-review) but currently dead code from the rest of the app's point of view.
3. **The group-disabled visual treatment (selected option stays colored, others go gray) is a new judgment call, not a ddds-sourced behavior** — ddds's `状态` enum has no "selected+disabled" combination at all. Documented at length in `rules.md` and the baseline notes above; flagging in case a future Figma inspection surfaces a different intended treatment.
4. **Figma evidence (`fig.xml`) shows a 16×16px instance of `选择按钮`** (two adjacent nodes at `x=0,y=6`/`x=28,y=6`, width/height 16) alongside the eleven 24×24px instances — a size variant ddds's shipped `选择按钮.tsx`/`types.ts` never implements (hardcoded 24×24, no size prop at all). Since neither the brief nor the rulings ask for a size variant on `SelectButton`, and the shipped ddds code is what this task ports 1:1, I did not add one — flagging only as a documentation note in case a future task's Figma inspection wants it.
5. Same commit-splitting overhead Tasks 5/6 already flagged: temporarily holding back one component's files and hand-reconstructing shared-file diffs is mechanically involved (verified correct via byte-for-byte `diff` against backups both times), but it is now a well-worn pattern across three tasks in a row; still flagging in case a lighter-weight convention (e.g., one combined commit per multi-component task) is preferred going forward.

# Fix round 1

Base: `8568485` (Task 7 final). Two commits: `0caf227` (item 1 + item 3), `1649f48` (item 2).
`git status` clean at the end. Resolves review findings P3-R12 (Important) and P3-R11 (Important),
plus the three Minor items.

## Item 1 (P3-R12) — bare-glyph `Checks` icon, checkmark no longer has a ring

Added `packages/ui/src/icon/svg/Checks/{12,16,24,32}.svg`: each file is the same-size
`Check 2/<size>.svg` with its `<circle>` removed, keeping the `<path>`/viewBox/stroke/linecap/
linejoin verbatim — the same derivation `Minuses` used from `Pluses`. The path shape is the same
checkmark ddds draws as a bare path at `选择按钮.tsx:46` (`M2 7.5L5 11L9 3`, no ring), just in
`Check 2`'s own coordinate system/size.

Ran `pnpm --filter @ddmc-ds/ui gen:icons`: icon count 200 → 201 (confirmed by the regenerated
`names.ts`, which the pre-existing `icon-names-freshness.test.ts` passes byte-for-byte against).
Updated the three other places that hard-coded "200": `icon.contract.ts`'s prop description,
`icon/rules.md`'s header line, `all-svgs-lazy.ts`'s comment. Grepped for any test asserting a
literal icon count (`ICON_NAMES.length`/`toBe(200)`) — none exist; `apps/docs`'s icon-gallery
tests already assert against `ICON_NAMES.length` dynamically, so they adapted to 201 with no
edits needed (confirmed green in the full `apps/docs` test run, 226/226).

Swapped `SelectButtonOption.tsx:73` from `Icon name="Check 2"` to `Icon name="Checks"` (same
`size={12}`, same `icon-inverse` recolor — recoloring a bare glyph is normal, it's recoloring a
ringed glyph to *hide* the ring that P3-R10 bans). Removed the old recolor-rationale comment and
rewrote `select-button/rules.md`'s "决策：选中态的对勾图标" section: it now documents the
`Checks` fix instead of defending the `Check 2` ring, citing `选择按钮.tsx:46` per the ruling.
The icon-size deviation (12px vs ddds's non-square ~10×14 bbox) is unrelated to the ring and is
kept as-is, still noted in Concerns below.

## Item 2 (P3-R11) — `motion.duration.*` changed to DTCG `duration` type, TDD

**Root cause confirmed**: `motion.json` had `$type: "number"`, `$value: 200` (bare number) for
`fast`/`normal`/`slow`. `cssValue()` in `build.ts` had no special case for `number`, so
`tokens.css` emitted `--motion-duration-normal: 200;` — no unit. `Switch.tsx` built
`` `...${vars.motion.duration.normal}ms...` ``, which resolves to
`background-color var(--motion-duration-normal)ms ...` — concatenating text directly after a
`var()` reference is not valid CSS, so the whole `transition` declaration was dropped, and
`getComputedStyle(thumb).transitionDuration` was always `"0s"`.

**RED (written first, run against the pre-fix tree)**:
```
$ npx vitest run test/build.test.ts -t "duration"       (packages/tokens)
 FAIL  build（真实源目录 → 临时输出目录） > fix round 1（P3-R11）：motion.duration.* 是 duration 类型…
   expected css to contain '--motion-duration-fast: 100ms;' — actual: '--motion-duration-fast: 100;'
 FAIL  build：$type "duration" > tokens.css 里两种 $value 写法都输出带单位的合法 <time>…
   --duration-object-form: [object Object];   (string form already passed via the generic fallback;
                                                object form is the genuinely new cssValue branch)
 Tests  2 failed | 1 passed

$ npx vitest run --project browser test/browser/components.test.tsx -t "滑块过渡使用真实的设计变量"   (packages/ui)
 FAIL  Switch 交互 > 滑块过渡使用真实的设计变量…
   expected '0s' not to be '0s'
```
One dead end while writing the RED fixture: the object-form test's own `$description` first
contained a literal `"{ value, unit }"` — Style Dictionary's DTCG alias resolver scans
`$description` (not just `$value`) for `{...}` patterns and tried to resolve it as a token
reference, throwing "not defined" (the exact `$description`-curly-brace trap Task 5's report
already flagged, now hit for real in a test fixture, not just component code). Fixed by rewording
the description to avoid literal braces.

**Fix**: `motion.json`'s three duration tokens changed to `$type: "duration"`,
`$value: "100ms"`/`"200ms"`/`"250ms"` (unit baked into the string, same convention `dimension`
already uses for `"4px"`). `build.ts`:
- `cssValue()` gained a `duration` branch supporting both the string form (returned as-is) and the
  DTCG structured object form (`{ value, unit }` → `` `${value}${unit}` ``), so either authoring
  style produces a valid CSS `<time>`.
- `buildFigmaWriteback()` gained `msFromDuration()`: since Figma variables have no duration type,
  duration entries are written to `dist/figma/*.json` with `$type` downgraded to `"number"` and
  `$value` converted back to a bare millisecond number, throwing a clear error for any
  unrecognized form rather than silently emitting garbage.
- `Switch.tsx`: removed the manual `ms` suffix — `vars.motion.duration.normal` now expands to
  `var(--motion-duration-normal)`, and that custom property's own value already carries the unit.
- `apps/docs/src/data/tokens.ts`'s `formatTokenValue`: removed the `motion.duration.` special
  case that appended `ms` (would now double up to `"200msms"`); `duration` joins the plain
  `String(token.value)` group instead.
- `apps/docs/src/pages/tokens/MotionScale.tsx`: the duration `<option>` label now calls
  `formatTokenValue(t)` instead of `` `${String(t.value)}ms` `` (same double-unit bug); the demo's
  `transitionDuration` now reads `` `var(${duration.cssVar})` `` directly instead of
  `` `calc(var(${duration.cssVar}) * 1ms)` `` (the old calc trick multiplied a unitless number by
  `1ms`; with the variable now already carrying `ms`, that calc would multiply two dimensioned
  values, which is invalid).

**GREEN**:
```
$ npx vitest run test/build.test.ts -t "duration"        → 3 passed (packages/tokens)
$ npx vitest run --project browser test/browser/components.test.tsx -t "滑块过渡使用真实的设计变量"
                                                          → 1 passed (packages/ui)
```

**Grep for other consumers** (`motion\.duration|motionDuration|duration\.cssVar|vars\.motion|values\.motion`
across `packages/*/src` and `apps/*/src`): only the four sites above (`Switch.tsx`, `tokens.ts`,
`MotionScale.tsx` ×2 lines) — all fixed, no others found. `tools/figma/src/coverage.ts`'s
`tokenNumberValue`/number-matcher paths only ever look at `topSegment === 'opacity'` or
component-tier `number` tokens, never `motion.*`, so they were unaffected before and after.
`tools/figma/src/compare-figma.ts`'s existing number/unit normalization (`parseNumericToken`,
already handling bare numbers vs `"9px"`/`"200ms"` strings) needed no change — it worked directly
off whatever raw value appears in `dist/figma/*.json`, which stays a bare number.

**Proof `dist/figma` is numerically unchanged** (`git diff` on `packages/tokens/dist/figma/semantic.json`
before committing): the diff for all three `motion.duration.*` entries touches only `$description`
text; `$type` stays `"number"` and `$value` stays `100`/`200`/`250` — byte-identical to pre-fix
except for the added explanatory sentence. Also checked `dist/index.js`'s `values.motion.duration`:
went from `{fast:100,normal:200,slow:250}` to `{fast:"100ms",normal:"200ms",slow:"250ms"}` (the
raw JS values, expected to change — nothing reads them expecting a bare number, per the grep
above); `vars.motion.duration` (the `var(--...)` reference strings) is byte-identical.
`dist/figma/{primitive,component,composite}.json` and `composite-checklist.md` have zero diff.

Added a small accuracy note to `packages/tokens/README.md`'s Figma-writeback section: the type
list that can become native Figma variables now mentions `duration` is included but downgraded to
`number` on export.

## Item 3 (Minor) — two `rules.md` additions

Both added to `select-button/rules.md` (the file that documents both `SelectButtonOption` and
`SelectButton`):
- Under "变体选择": the two 16×16px `选择按钮` instances in Figma (`fig.xml:9668-9669`) are inside
  「我的页 福利积分」's progress-bar "节点" frame — a progress-node reuse of the component's
  graphic, not a `SelectButton` size variant (ddds's shipped `选择按钮.tsx` hardcodes 24×24, no
  size prop).
- Under the "组 API 决策" atom bullet: `Cell`'s "单选按钮" trailing type (`cell/rules.md:32-34`,
  which explicitly defers that type pending this component) is `SelectButtonOption`'s intended
  first consumer.

## Full verification (component-standard.md §9, run in full after all changes)

```
pnpm -r run typecheck   → 11/11 workspace projects: Done, 0 errors
pnpm -r run test        → all 11 projects green, 2412 tests total, 0 failed:
                            tokens 108 (+3), governance 70, token-lint 124, ui 550 (+1),
                            figma 373, biz 86, blocks 136, structure 455, page 236, export 48,
                            docs 226 — deltas vs Task 7 final are exactly the new tests added
                            in this round (3 duration build tests + 1 Switch transition test);
                            packages/page's own expected error-path print lines and apps/docs's
                            pre-existing "Cart"/"__demo_unknown__" missing-icon warnings are the
                            same pre-existing, unrelated ones Task 7 already noted
pnpm lint:tokens        → 检查了 228 个文件，没有发现写死的数值。
pnpm check:pages        → 检查了 1 个页面，没有发现问题。
pnpm manifest           → 550 个设计变量（unchanged — no tokens added/removed, only 3 existing
                            ones changed $type/$value）、22 个组件、10 个楼层/骨架、1 个页面
pnpm export product-detail → 706 KB / 2048 KB, 12 icons — unchanged (neither Checks nor the
                            motion fix touches product-detail's wired components)
pnpm docs:build         → built in ~465ms, exit 0 (pre-existing >500KB TokensPage chunk-size
                            warning, unrelated)
```

## Changed baselines — 6, all opened and visually inspected

Deleted the 6 SelectButton baselines whose demo renders a *selected* option (the only ones the
checkmark actually appears in) and let `toMatchScreenshot` recreate them; left
`select-button-unselected` and all 8 `switch-*` baselines untouched (verified via `git status` —
they never appear in the diff).

- `select-button-selected`, `select-button-disabled`, `select-button-group-disabled`,
  `select-button-with-subtitle`, `select-button-with-tag`: opened at normal resolution — clean
  solid green circle with a white check, no visible ring at any of the row layouts/contexts.
- `select-button-green-card`: opened at normal resolution, then cropped the gold mark and
  upscaled 10× (same technique Task 7's original self-review used, which is exactly the crop that
  had shown a faint inset ring before this fix) — confirmed no ring at 10×, clean gold circle with
  a bare white check.
- Also re-cropped `select-button-selected`'s green mark 10× the same way for a direct before/after
  comparison — same result, no ring.

`git diff --stat` on the 6 PNGs shows only pixel content changed (same file paths, no renames); no
other baseline anywhere in the repo changed (confirmed by every other package's screenshot tests
staying green, and by `git status` showing no other `.png` under version control touched).

## Self-review

- Re-checked `SelectButton.tsx` (the group): it renders selection via the shared
  `SelectButtonMark` from `SelectButtonOption.tsx`, so the `Checks` swap fixes both the standalone
  atom and the group's own rows with a single change — confirmed by the group's own baselines
  (`select-button-selected` etc.) being exactly the ones that changed.
- Verified `packages/blocks/src/service-bar/index.tsx:56`'s unrelated `<Chip icon="Check 2" />`
  was correctly left alone — the brief scoped the swap to `SelectButtonOption.tsx:73` only, and
  that usage has no ring-hiding recolor concern (it's a plain black-on-white filter chip icon).
- Verified the `cssValue()` `duration` branch and `msFromDuration()` are the only two new code
  paths in `build.ts`, and that neither changes behavior for any of the pre-existing `number`-type
  tokens (`opacity.*`, `z.*`, `radius.smoothing`, `coupon-card.stamp-rotation`,
  `review-area.star-empty-opacity`, `sheet.max-height`) — none of those are `type === 'duration'`,
  so they fall through to the untouched `number`/generic branches exactly as before.
- Verified `manifest.ts`'s `tokenEntrySchema.type` is `z.string()` (no enum), so adding a new
  `"duration"` value needed no schema change — checked this before writing any code, per the
  brief's own NEEDS_CONTEXT example about DTCG types conflicting with the build.
- Fixed a stale comment I introduced in my first pass: `msFromDuration()`'s doc comment initially
  claimed `motion.json`'s `$description` "explicitly says 单位毫秒", but I had just removed that
  exact phrase from the description text while rewriting it — caught on review and reworded to
  not depend on prose that could drift again.
- Deleted a stray Playwright failure-diagnostics screenshot that Vitest browser mode auto-saves
  under `__screenshots__/` on an assertion failure (sanitized-test-name filename) — created once
  during the intentional RED run of the new Switch test, removed before committing; also shortened
  that test's name afterward (moved the long explanation into a code comment) so a future failure
  doesn't dump another unwieldy-named file into the same directory as the real baselines.
- Confirmed no `.env.local`/token files were created, `git stash`/`timeout`/`playwright install`
  were never used, and `~/App/ddds` was only ever read.

## Concerns

1. Original Concern 1 (`Check 2`'s ring) is resolved by this round.
2. Original Concerns 2/3/4 are unchanged by this round (still open, not in this fix's scope):
   `SelectButtonOption` is still unwired pending a future `Cell` task (now with an explicit
   "intended first consumer" note per item 3); the group-disabled visual treatment is still a new
   judgment call; the Figma 16×16px instances are now explicitly documented as the progress-node
   reuse rather than a size variant (item 3), so that one is resolved as a documentation gap, not
   a code gap — no `size` prop was added, matching the ruling's scope.
3. `msFromDuration()` only recognizes `"ms"` as a unit (both in the string-suffix and the
   `{ value, unit }` object forms) — sufficient because every duration token in this repo is
   authored in milliseconds today; adding a `"s"`-authored token would need `msFromDuration()`
   extended (it fails loudly with a clear error rather than silently mis-converting, so this
   wouldn't be a silent bug, just a future extension point).
