# Task 5 report — 徽标 Badge、购物车按钮 CartButton

Base: `475ba10`. Final: `0380443`（4 commits）。`git status` clean at the end.

## What was implemented

1. **`Badge`** (`packages/ui/src/badge/`) — new ui component. `type`: `count`/`dot`/`text` (`text` = ddds's "左下直角"); `size`: `large`/`small`; `bordered` for the 1px white outline; `count`+`max`(default 99)+`showZero` for the number pill, overflow renders `"<max>+"`; `text`+ default `"标签"` for the text-label variant.
2. **`CartButton`** (`packages/ui/src/cart-button/`) — new ui component. `size`: `large`/`medium`/`small` (ddds 26/22/18px); `state`: `default`/`out-of-stock`/`disabled`; `badge` (renders via `Badge`); `night` (new — see Concerns); accessible name defaults per `state`, overridable.
3. **Host migration** — `NavBar` and `AddToCartBar` now render their cart-count badge via `<Badge>` instead of their own inline `CartBadge` function; the badge-specific component tokens they used are deprecated in favor of `badge.label-text-small`.

## TDD evidence

**RED — Badge unit tests** (module doesn't exist yet):

```
$ npx vitest run test/badge.test.tsx test/contracts.test.ts
 FAIL  |unit| test/badge.test.tsx [ test/badge.test.tsx ]
Error: Cannot find module '../src/badge/Badge.js' imported from .../test/badge.test.tsx
 FAIL  |unit| test/contracts.test.ts > ... > 包含全部组件的契约，包括 Sheet 与 Toast
AssertionError: expected [ 'Button', 'Cell', …(10) ] to deeply equal [ 'Badge', 'Button', …(12) ]
 Test Files  2 failed (2)
      Tests  1 failed | 1 passed (2)
```

**RED — CartButton browser tests** (module doesn't exist yet):

```
$ npx vitest run --project browser test/browser/components.test.tsx -t "CartButton"
Error: Failed to resolve import "../../src/badge/index.js" from "test/browser/components.test.tsx"
 FAIL  |browser (chromium)| test/browser/components.test.tsx [ ... ]
Error: Failed to import test file .../test/browser/components.test.tsx
 Test Files  1 failed (1)
```

**GREEN — Badge unit tests**, after implementing `Badge.tsx`/`badge.contract.ts`/registration:

```
$ npx vitest run test/badge.test.tsx
 Test Files  1 passed (1)
      Tests  13 passed (13)
```

Covers: count digit rendering (no extra `aria-label`), `99+` overflow with `aria-label="超过 99"`, custom `max`, `count=0` hidden by default / shown with `showZero`, `count` undefined → hidden, `dot` default `aria-hidden`/no label vs. `aria-label` override, `text` default text/custom text, `bordered` on/off, and component markers on all three types.

**GREEN — CartButton browser tests**, after implementing `CartButton.tsx`/`cart-button.contract.ts`/registration:

```
$ npx vitest run  (packages/ui, full suite incl. browser project)
 Test Files  19 passed (19)
      Tests  366 passed (366)
```

CartButton-specific cases in `packages/ui/test/browser/components.test.tsx` → `describe('CartButton 交互')`: click, Enter, Space all call `onPress`; `state="disabled"` force-click does not call `onPress`; `state="out-of-stock"` still fires `onPress` (not disabled, accessible name becomes "到货提醒"); `aria-label` override works.

## Full-suite results (final state, `pnpm -r run typecheck` / `pnpm -r run test` / `pnpm lint:tokens` / `pnpm check:pages` / `pnpm manifest` / `pnpm export product-detail` / `pnpm docs:build`, all green)

```
pnpm -r run typecheck   → all 11 workspace projects: Done, 0 errors
pnpm -r run test:
  packages/tokens   105 passed
  tools/governance   70 passed
  tools/token-lint  124 passed
  packages/ui       366 passed  (19 files)
  tools/figma       373 passed
  packages/biz       86 passed
  packages/blocks   136 passed
  tools/structure   417 passed
  packages/page     236 passed
  apps/export        48 passed
  apps/docs         201 passed
  → 2162 tests, 0 failed
pnpm lint:tokens     → 检查了 215 个文件，没有发现写死的数值
pnpm check:pages     → 检查了 1 个页面，没有发现问题
pnpm manifest        → 18 个组件（14 ui + 4 biz，此前 12 ui + 4 biz）、10 个楼层/骨架、1 个页面、534 个设计变量
pnpm export product-detail → 703 KB / 2048 KB，12 个图标（unchanged from before this task — CartButton/Badge aren't wired into any page/block yet）
pnpm docs:build      → exit 0, no errors (pre-existing >500KB chunk-size warning on TokensPage, unrelated)
```

This was run in full at least twice (once at the "everything done" point, once again after the self-review edit), plus targeted `typecheck`/`vitest run`/`lint:tokens` re-checks after every fix along the way.

## ddds comparison table

### Badge (source: `~/App/ddds/src/components/徽标/徽标.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| dot size · large | `徽标.tsx:46` (`isLarge?8:6`) | `badge.dot-size-large` | 8px | ✅ |
| dot size · small | `徽标.tsx:46` | `badge.dot-size-small` | 6px | ✅ |
| dot color | `徽标.tsx:17` `accentRed.primary` | `bg-status-error` (existing) | #FF3133 | ✅ |
| count height · large | `徽标.tsx:56` (`isLarge?16:12`) | Tailwind `h-16` (dimension ladder, existing) | 16px | ✅ |
| count height · small | `徽标.tsx:56` | `h-12` (existing) | 12px | ✅ |
| count/text font size · large | `徽标.tsx:57` (`isLarge?11:10`) | `badge.label-text-large` | 11px | ✅ |
| count/text font size · small | `徽标.tsx:57` | `badge.label-text-small` | 10px | ✅ |
| count/text line-height · large | `徽标.tsx:58` | `badge.label-text-large` | 14px | ✅ |
| count/text line-height · small | `徽标.tsx:58` | `badge.label-text-small` | 12px | ✅ |
| count/text font weight | `徽标.tsx:144` (500) | `badge.label-text-{large,small}` | 500 (medium) | ✅ |
| count padding-x · large | `徽标.tsx:59` (`isLarge?5.5:3.5`) | `badge.count-padding-x-large` | 5.5px | ✅ |
| count padding-x · small | `徽标.tsx:59` | `badge.count-padding-x-small` | 3.5px | ✅ |
| count radius (all corners) | `徽标.tsx:139` (8) | Tailwind `rounded-8` (existing) | 8px | ✅ |
| count bg / text color | `徽标.tsx:137,146` | `bg-status-error` / `text-inverse` (existing) | #FF3133 / #FFFFFF | ✅ |
| count overflow display (>99) | `徽标.tsx:109-125` → `···` ellipsis ("更多" type) | n/a | `"<max>+"` text | ❌ intentional — brief requires "99+"; `NavBar`/`AddToCartBar` already shipped "99+" before this task; Badge follows the established host convention, not ddds's own ellipsis (documented in `badge/rules.md` "决策") |
| text(左下直角) height · large | `徽标.tsx:80` (`isLarge?16:14`) | `h-16` (existing) | 16px | ✅ |
| text height · small | `徽标.tsx:80` | `h-14` (existing) | 14px | ✅ |
| text padding-left · large | `徽标.tsx:81` (`isLarge?3.5:2.5`) | `badge.text-padding-left-large` | 3.5px | ✅ |
| text padding-left · small | `徽标.tsx:81` | `badge.text-padding-left-small` | 2.5px | ✅ |
| text padding-right · large | `徽标.tsx:82` (`isLarge?5.5:4`) | `badge.text-padding-right-large` | 5.5px | ✅ |
| text padding-right · small | `徽标.tsx:82` | `badge.text-padding-right-small` (alias `{dimension.4}`) | 4px | ✅ |
| text radius (tl/tr/br 8, bl 0) | `徽标.tsx:92` | Tailwind `rounded-8 rounded-bl-0` (existing) | 8/8/8/0 | ✅ |
| border (描边) width/color | `徽标.tsx:42` (`1px solid white`) | `vars.size['1']` / `vars.color.text.inverse` (existing) | 1px #FFFFFF | ✅ |
| accessible name (count, plain) | n/a (ddds is visual-only) | — | text content itself | new, ruling 4 |
| accessible name (count overflow) | n/a | — | `aria-label="超过 <max>"` | new, ruling 4 — "sensible Chinese reading" instead of literal "99+" |
| accessible name (dot) | n/a | — | `aria-hidden` by default; `aria-label` opt-in | new, ruling 4 |
| `showZero`/`max` | ddds always shows the number incl. "0", no cap concept | — | default hides on 0, caps at 99 | new, ruling 4 (deliberate deviation from ddds; `showZero` restores ddds-like "always show") |

### CartButton (source: `~/App/ddds/src/components/购物车按钮/购物车按钮.tsx`)

| Property | ddds value (file:line) | New token | Resolved value | Match |
|---|---|---|---|---|
| diameter · large | `购物车按钮.tsx:23` (26) | `cart-button.size-large` | 26px | ✅ |
| diameter · medium | `购物车按钮.tsx:24` (22) | `cart-button.size-medium` | 22px | ✅ |
| diameter · small | `购物车按钮.tsx:25` (18) | `cart-button.size-small` | 18px | ✅ |
| icon size · large | `购物车按钮.tsx:23` (iconPx 16) | `Icon size={16}` | 16px | ✅ |
| icon size · medium | `购物车按钮.tsx:24` (iconPx 14) | `Icon size={12}` | 12px | ❌ `Icon` only supports 12/16/24/32; 14 doesn't exist, nearest is 12 (documented in `cart-button/rules.md`); ratio 0.636→0.545, reads about 14% smaller |
| icon size · small | `购物车按钮.tsx:25` (iconPx 11) | `Icon size={12}` | 12px | ❌ same reason, nearest to 11; ratio 0.611→0.667, reads about 9% larger — note this is the opposite direction from the `medium` approximation, not a uniform "shrink both" |
| default fill | `购物车按钮.tsx:84` `accentGreen.primary` | `bg-brand` (existing) | #00B740 | ✅ |
| default icon color | `购物车按钮.tsx:91` `light.white` | `icon-inverse` (existing) | #FFFFFF | ✅ |
| disabled fill | `购物车按钮.tsx:84` `dark.black20` | `cart-button.disabled-fill` (alias `{color.neutral.200}`) | #CCCCCC | ✅ |
| disabled icon color | `购物车按钮.tsx:92` `light.white` | `icon-inverse` (existing) | #FFFFFF | ✅ |
| out-of-stock inner fill | `购物车按钮.tsx:73` `light.white` | `bg-card` (existing) | #FFFFFF | ✅ |
| out-of-stock stroke color | `购物车按钮.tsx:19,73` `#DCDCDC` (local const, Figma-exclusive) | `cart-button.oos-stroke` | #DCDCDC | ✅ |
| out-of-stock stroke width | `购物车按钮.tsx:73` (0.5) | `vars.size['0-5']` (existing, used as the inset between two concentric `Squircle`s) | 0.5px | ✅ value; ⚠ technique differs — ddds uses one SVG path with an inset stroke, this uses two nested `Squircle`s (component doesn't expose `border`/`stroke`); verified visually via screenshot |
| out-of-stock icon color | `购物车按钮.tsx:92` `dark.black70` | `icon-secondary` (existing) | #4D4D4D | ✅ |
| shape | precomputed squircle SVG paths (radius/smoothing baked in, not exposed as numbers) | `Squircle radius="full"` | perfect circle (radius clamps to `min(w,h)/2`, smoothing degenerates to 0 — see `squircle/rules.md`) | ✅ visually — both are effectively full circles at this size |
| corner badge | `购物车按钮.tsx:124-149`, own inline badge = 徽标 数字·小, no border | `<Badge type="count" size="small" count={badge} />` | identical to Badge's own ddds fidelity above | ✅ |
| badge offset | `购物车按钮.tsx:129-130` (`top:-3,right:-3`) | Tailwind `-top-3 -right-3` (existing) | -3px/-3px | ✅ |
| badge overflow (>99) | `购物车按钮.tsx:147` already `"99+"` (not ellipsis) | — | `"99+"` | ✅ (ddds's own CartButton already used 99+, no deviation here) |
| `size` prop values | ddds Figma variant literally `'26px'`/`'22px'`/`'18px'` | — | `'large'`/`'medium'`/`'small'` | naming only — see Concerns/self-review; physical sizes unchanged |
| accessible name defaults | n/a (ddds visual-only); ddds rules.md implies out-of-stock = "订阅到货提醒" semantics | — | `加入购物车` / `到货提醒` / `加入购物车` per state | new, ruling 3.3 |

## New and changed baselines

**New (16, all reviewed by opening the PNG):**
- `badge-count-large`, `badge-count-small`, `badge-count-overflow`, `badge-dot-large`, `badge-dot-small`, `badge-text-large` (confirmed bottom-left square corner under 8x zoom), `badge-text-small`, `badge-bordered` (confirmed visible white ring under 8x zoom)
- `cart-button-default`, `cart-button-default-medium`, `cart-button-default-small`, `cart-button-with-badge`, `cart-button-badge-overflow`, `cart-button-out-of-stock` (confirmed visible thin gray ring under 10x zoom), `cart-button-disabled`, `cart-button-night` (confirmed visible lighter halo behind icon under 10x zoom)

**Changed (5, all intentional, reason given per ruling 1):**
- `nav-bar-standard`, `nav-bar-immersive` — NavBar's own hand-drawn cart badge (14px diameter, 9px/semibold/10px line-height, always-bordered) doesn't match any Badge variant (large=16px/11px, small=12px/10px). Per ruling 1's fallback, approximated with `Badge size="small" bordered`, the closest existing variant by font metrics. Diameter 14→12px, weight semibold→medium, font-size 9→10px, line-height 10→12px. Verified visually (zoomed crop) — still a clean red circle with white bordered "N", just marginally smaller/different weight.
- `template-secondary-default/immersive/standard` (in `packages/blocks`) — cascaded from the same NavBar change (the `secondary` template's demos pass `cartBadge: 2` through to `NavBar`). Verified visually; rest of the page unaffected.

**Unchanged (verified byte-identical, not just visually similar):** `add-to-cart-bar-default`, `add-to-cart-bar-empty-cart`, `add-to-cart-bar-out-of-stock`, `add-to-cart-bar-favorited` — AddToCartBar's badge already called ddds's 徽标 directly, so switching to `<Badge>` is pixel-identical, matching ruling 1's first bullet exactly. (This took one extra fix: initially wrapped `<Badge>` in a positioning `<span>`, which shifted the box by a sub-pixel amount due to inline-formatting-context differences; fixed by passing the position classes straight into `Badge`'s own `className` instead of an extra wrapper, matching the original single-span structure.)

## Deprecated and added tokens

**Deprecated** (kept, not deleted, per ruling 2):
- `nav-bar.badge-text` → replaced by `badge.label-text-small` (value rewritten to match the replacement exactly, per the token-build's consistency check)
- `add-to-cart-bar.badge-text` → replaced by `badge.label-text-small`

**Added — `badge.*`** (10, all `provisional: true`): `dot-size-large`, `dot-size-small`, `label-text-large`, `label-text-small`, `count-padding-x-large`, `count-padding-x-small`, `text-padding-left-large`, `text-padding-left-small`, `text-padding-right-large`, `text-padding-right-small`. Per ruling 3, `plannedComponent` was never added to this new group.

**Added — `cart-button.*`** (5 new): `size-large`, `size-medium`, `size-small`, `disabled-fill`, `oos-stroke`. **Modified**: `night-overlay` — `plannedComponent` removed (component now landed), value unchanged (`rgba(255,255,255,0.5)`).

## Files changed

Non-screenshot:
- `packages/ui/src/badge/{Badge.tsx,badge.contract.ts,badge.demos.tsx,index.ts,rules.md}` (new)
- `packages/ui/test/badge.test.tsx` (new)
- `packages/ui/src/cart-button/{CartButton.tsx,cart-button.contract.ts,cart-button.demos.tsx,index.ts,rules.md}` (new)
- `packages/tokens/src/component/badge.json` (new), `cart-button.json`, `nav-bar.json`, `add-to-cart-bar.json` (modified)
- `packages/tokens/dist/**` (rebuilt)
- `packages/ui/src/{contracts.ts,index.ts}` (registration)
- `packages/ui/test/{contracts.test.ts,browser/components.test.tsx}` (contract-name list, CartButton interaction tests, demoSets)
- `packages/ui/src/nav-bar/{NavBar.tsx,rules.md}`, `packages/biz/src/add-to-cart-bar/{AddToCartBar.tsx,rules.md}` (migration)

Screenshots: 16 new (`packages/ui/test/browser/__screenshots__/components.test.tsx/{badge,cart-button}-*.png`), 5 changed (`nav-bar-{standard,immersive}` + `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/template-secondary-{default,immersive,standard}`).

## Commits

1. `ba22273` feat(ui): 新增徽标 Badge 组件
2. `04bdc95` feat(ui): 新增购物车按钮 CartButton 组件
3. `98239ec` refactor(ui,biz): NavBar/AddToCartBar 购物车角标改用 Badge
4. `0380443` refactor(ui): 自我审查修正（合并重复叠层组件、去掉多余返回类型标注）

Each of commits 1–3 was independently verified (typecheck + full `packages/ui` vitest run + `pnpm lint:tokens`) before moving to the next, using `git checkout HEAD -- <path>` + scratchpad backups to temporarily hold back not-yet-committed source (never `git stash`), then restoring it for the next stage. `packages/tokens/dist/` was rebuilt once per commit so each commit's build output matches its own source.

## Self-review

- Found and fixed: `AddToCartBar`/`NavBar`/`CartButton` originally wrapped `<Badge>` in an extra positioning `<span>`; this shifted `AddToCartBar`'s screenshot by ~1% of pixels due to inline-formatting-context differences (the wrapper's own box wasn't the same height as Badge's). Fixed by passing the position classes directly into `Badge`'s `className`, matching the original single-element structure — now byte-identical to the pre-migration `AddToCartBar` baselines.
- Found and fixed: `CartButtonSize` originally used ddds's literal `'26px'/'22px'/'18px'` values, which `pnpm lint:tokens`'s `TL_LENGTH` rule flags as a hardcoded length (the check doesn't distinguish "a string that happens to look like a CSS length" from "an actual style value"). Renamed to `large`/`medium`/`small`, matching `Button`'s existing convention of using abstract size names instead of ddds's literal Figma labels.
- Found and fixed (final pass): `NightOverlay` and `ColorFill` were two near-identical components (both "a same-color layer filling the parent"); merged into one `ColorFill({ color })`. Also removed an explicit `: ReactNode` return-type annotation on `CartButton` that wasn't consistent with the rest of the codebase's un-annotated style (`Button`, `NavBar`, etc.).
- Verified: `TL_PRIMITIVE` (no component code reaches into `color.neutral.*` directly — the two new colors go through `cart-button.disabled-fill`/`oos-stroke` component tokens instead); every new component token's `$description` avoids literal `{}` (the token build treats any `{...}` in *any* string field, including `$description`, as an alias reference — first build attempt failed with 4 "reference not found" errors from JS-snippet braces quoted in my own descriptions; rewrote them without literal braces).
- Verified: every new demo produces a non-null element with the component's own `data-ddmc-component` marker (a `Badge` demo with `count=0` and no `showZero` would render `null` and fail the catalog test — none of the 8 Badge demos hit that combination).

## Concerns

1. **`CartButton`'s `night` prop is a best-effort reconstruction, not a Figma-verified visual.** Ruling 3.1 asks for a night/黑夜 variant "if ddds has one," backed by the pre-registered `cart-button.night-overlay` token — but ddds's shipped `购物车按钮.tsx` doesn't implement this variant at all; it only exists in the phase-2 proxy census's Figma evidence (node `22765:49778`). The Figma MCP connector was unavailable this session (`Server Figma unavailable` on `get_screenshot`), so I could not inspect the real layer composition. I implemented the most conservative reading of the token's own description ("adjust icon visibility in dark scenes"): an additive semi-transparent white layer behind the icon, inside the same `Squircle` clip as the state's own fill, for every `state`. This should be re-verified against Figma when reachable; if the real design differs (e.g. it replaces rather than adds to the base fill, or only applies to one `state`), only `CartButtonBackground`'s `night` branches need to change — the token value itself is untouched.
2. **`medium`/`small` `CartButton` icon size is a forced approximation** (12px standing in for ddds's 14px/11px) because `Icon`'s size enum is a hard `12|16|24|32` with no arbitrary sizing escape hatch, and adding one was out of scope here. Documented in `cart-button/rules.md` and the comparison table above.
3. **`NavBar`'s badge is intentionally not pixel-identical to ddds** (diameter 14→12px, weight semibold→medium) because ddds's own `标题栏` hand-draws a badge that doesn't match any `Badge`/徽标 variant; ruling 1 explicitly sanctions this fallback and asks for the residual deviation to be reported (done here, in `nav-bar/rules.md`, and above).
4. **The out-of-stock ring is two concentric `Squircle`s, not a single stroked shape**, because the `Squircle` component's public API (`radius`/`smoothing`/`className`/`children`) has no `border`/`stroke`. This reproduces the visual (confirmed in the screenshot) without changing `Squircle`'s API, which felt like the right scope boundary for this task, but it's a different technique from ddds's single inset-path-with-stroke SVG.
5. Commit sequencing required a small amount of manual "temporarily revert unrelated source, rebuild tokens, commit, restore" bookkeeping (via `git checkout HEAD -- <path>` and file copies to the scratchpad, never `git stash`) so that each of the three main commits' `packages/tokens/dist/` matches only that commit's own token-source changes. This is more process overhead than a single combined commit would need; flagging it in case a lighter-weight convention is preferred for future multi-commit component tasks.

## Fix round 1 (ruling P3-R9)

Review of `ba22273..0380443` found Concern 1 above wasn't just unverified — it was misattributed. `cart-button.night-overlay` traced (via `governance/census/2026-09-26-proxy/coverage.json`) to Figma node `22765:49778`, which is the product card's 「缺货公告」 out-of-stock announcement overlay, not the cart button. The cart button's actual `property2="黑夜"` prop only toggles an unrelated promo pill's visibility and has no overlay effect. ddds's shipped code has no night variant either. Made the three changes the ruling asked for:

**1. Removed the `night` variant from `CartButton` entirely.**
- `CartButton.tsx`: dropped the `night?: boolean` prop, the `night` param from `CartButtonBackground`, both `{night && <ColorFill .../>}` branches (one inside the out-of-stock inner `Squircle`, one in the default/disabled `Squircle`), and the `night = false` default/pass-through in `CartButton` itself. Reworded `ColorFill`'s JSDoc, which used to mention it was shared between the disabled/oos fills and the night overlay — now it only describes the two remaining uses.
- `cart-button.contract.ts`: removed the `night` field from `props` and the `{ name: 'night', ... }` entry from `variants` (there was no `states` entry for it).
- `cart-button.demos.tsx`: removed the `night` demo.
- `git rm packages/ui/test/browser/__screenshots__/components.test.tsx/cart-button-night-chromium-darwin.png`.
- `rules.md`: removed the `night` bullet under "关键 Props", the whole "决策：黑夜模式的图层组合是保守推断，非 Figma 核实结果" section, and the `night` line from the "示例" code block.
- Report: removed the `night` (黑夜) overlay row from the CartButton comparison table above (kept everything else in this report, including Concern 1, as the historical record of what Task 5 shipped and why this fix round exists).

**2. Deleted the token.** Removed the `night-overlay` key from `packages/tokens/src/component/cart-button.json` (the other five `cart-button.*` tokens stay, so the file wasn't deleted). Ran `pnpm tokens:build` and committed `dist/`; the only content diff across `tokens.css`/`tokens.json`/`index.js`/`index.d.ts`/`figma/component.json` is the `night-overlay` entry disappearing (plus `tokens.json`'s `generatedAt` timestamp, which the freshness test ignores). Did not touch `governance/pending/phase-1.json` (still lists `cart-button.night-overlay` in its provisional-token snapshot — refreshed at phase close per the brief) or `governance/census/2026-09-26-proxy/coverage.json` (phase-2 evidence trace, historical). The value itself isn't lost: it remains tracked as a residual of `exception.insufficient-attribution-evidence` (`governance/decisions/phase-2.json`, `governance/evidence/phase-2-exceptions.md#insufficient-attribution-evidence`), which is the 「缺货公告」 overlay phase 4's ProductCard will own.

**3. Documented the icon-size asymmetry.** Added a paragraph + table to `rules.md`'s "决策：medium/small 两档的图标尺寸近似" section: `medium` (22px button) goes 14→12px, ratio 0.636→0.545, reads about 14% smaller; `small` (18px button) goes 11→12px, ratio 0.611→0.667, reads about 9% larger — opposite directions, not a uniform shrink. Added the same ratio/percentage note inline to the two `icon size · medium`/`icon size · small` rows in the comparison table above.

### Commands run (full list, `component-standard.md` §9)

All green, no unrelated failures:

```
pnpm tokens:build                    → 设计变量构建完成：packages/tokens/dist/
pnpm --filter @ddmc-ds/tokens test   → 4 files, 105 tests passed (includes the dist/ freshness test)
pnpm -r run typecheck                → 11/11 workspace projects, all "Done", no errors
pnpm -r run test                     → all 11 projects passed:
                                        tokens 105, governance 70, token-lint 124, ui 363,
                                        figma 373, biz 86, blocks 136, structure 417, page 236,
                                        export 48, docs 200 — all "X passed (X)"
                                        (packages/page prints expected "找不到设计变量清单" /
                                        "共 N 个错误" lines from its own error-path tests; those
                                        tests still show as passed)
pnpm lint:tokens                     → 检查了 215 个文件，没有发现写死的数值。
pnpm check:pages                     → 检查了 1 个页面，没有发现问题。
pnpm manifest                        → 18 个组件、10 个楼层/骨架、1 个页面（unchanged counts)
pnpm export product-detail           → 703 KB / 2048 KB，12 个图标（unchanged — CartButton/Badge
                                        still aren't wired into product-detail）
pnpm docs:build                      → built in 462ms, no errors (pre-existing >500KB chunk-size
                                        warning on TokensPage, unrelated to this change)
```

Focused runs while iterating, before the full list:
```
pnpm --filter @ddmc-ds/ui run typecheck                                               → clean
pnpm --filter @ddmc-ds/ui exec vitest run --project unit test/contracts.test.ts test/catalog.test.ts
                                                                                        → 158 passed
pnpm --filter @ddmc-ds/ui exec vitest run --project browser test/browser/components.test.tsx -t "CartButton"
                                                                                        → 6 passed (interaction tests)
pnpm --filter @ddmc-ds/ui exec vitest run --project browser test/browser/components.test.tsx -t "cart-button"
                                                                                        → 7 passed (screenshot baselines — 7 remaining demos, no orphaned/missing baseline, no new file created for "night")
pnpm --filter @ddmc-ds/ui exec vitest run --project browser test/browser/catalog.test.tsx
                                                                                        → 3 passed
```

### No other baseline changed

```
$ git diff --stat 0380443 HEAD -- '*.png'
 .../cart-button-night-chromium-darwin.png | Bin 1154 -> 0 bytes
 1 file changed, 0 insertions(+), 0 deletions(-)
```

Exactly one PNG in the range, and it's a deletion (the removed `night` baseline) — no other baseline was touched.

### Commit

`d4dcf30` fix(ui): 移除 CartButton 黑夜模式——出处证据错误归因 — all 10 source paths (`CartButton.tsx`, `cart-button.contract.ts`, `cart-button.demos.tsx`, `rules.md`, `cart-button.json`, the 5 `packages/tokens/dist/*` files) plus the `git rm`'d baseline, staged by explicit path. `git status` clean after.
