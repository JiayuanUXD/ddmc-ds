# Task 11 report — 底部导航 TabBar、定位 LocationBar

## 1. What was implemented

Two new `packages/ui` components, both plain React (no antd-mobile, no portal):

- **`TabBar`** (`packages/ui/src/tab-bar/`) — application-shell bottom tab bar. `items`/`value`/
  `defaultValue` data props, `onChange({ key })` callback, `showHomeIndicator` (default `true`).
  `role="tablist"` + `role="tab"` with roving tabindex and **manual activation** (arrow keys/Home/End
  move focus only; Enter/Space/click activate). Badges render through the existing `<Badge>`
  component; the Home Indicator area reuses the existing `<HomeIndicator>` component instead of
  hand-drawing a pill.
- **`LocationBar`** (`packages/ui/src/location-bar/`) — home-screen top address bar, mapped to ddds
  `src/components/定位` (not the block `定位栏`). `address`/`site` data props (default to ddds's own
  example values), `onAddressClick`/`onMessageClick` callbacks. The address area (icon + address text
  + site pill + chevron) and the message icon each use `OptionalPressable`; the decorative "welfare
  center" graphic on the right has no callback in ddds and is rendered as an inert `aria-hidden` node.

Both ship with contract, demos, `rules.md`, `index.ts`, registered in `packages/ui/src/contracts.ts`
and `packages/ui/src/index.ts`.

2 commits, `git status` clean:
- `2a62a40` feat(tokens): 补充定位组件值（福利中心渐变、印章文字排版），移除 location-bar 组已落地字段的 plannedComponent
- `6d6b33b` feat(ui): 新增底部导航 TabBar、定位 LocationBar 两个组件

## 2. Decisions

### 2.1 No centre button (AI slot out of scope)

ddds's default 5-tab layout has a middle "AI 广告位" slot (`displayType: '全图片'`): a 38×38 gradient
circle + "Ai✦" text, no label. I checked whether this is the "special centre button" task-11-rulings.md
裁决 2 asks about ("implement it only if ddds 底部导航 has one, with its own callback"). It is **not** —
`底部导航.tsx:226-249` shows the 全图片 branch still calls the shared `onClick={() => onTabChange(tab)}`
(`底部导航.tsx:351`), the same callback every other tab uses. There is no separate callback, so the
ruling's condition for adding something like `onCenterPress` doesn't fire. Independently, the ruling's
literal `items` shape (`{ key, label, icon, selectedIcon?, badge? }`) has no field for "replace this
slot with a custom multi-color image, no label" — the AI circle is also a multi-color composite
(`底部导航.tsx:178-197`, `TabIconAI`) that `<Icon>` structurally cannot express (single-tone,
`currentColor`-only). I did not implement this variant. `TabBar` only covers the standard icon+label
tab.

**Fix round 1 correction (P3-R19):** the premise above didn't change — ddds still has no separate
callback for this slot, and `<Icon>` still can't express a multi-color composite — but "therefore
don't implement it" over-extended that premise. "`<Icon>` can't express it" only rules out the
icon-component path; it says nothing about porting `ai-circle.svg`/`ai-text.svg` as static assets and
layering them absolutely, the same technique P3-R19 uses for the other 6 tabs' asset-exact rendering.
The fix-round-1 controller ruling accepted Part B §6 on this basis: `items[].variant?: 'ai'` now
renders that exact composite, participates in the same `onChange`/`aria-selected`/roving-tabindex as
every other tab (no `onCenterPress` invented, matching the "shares the callback" evidence above), and
has no visible label (accessible name via `aria-label` instead). See §5's updated TabBar table and
`tab-bar/rules.md`'s "决策：AI 广告位改为 variant: 'ai'" for the full writeup.

### 2.2 Home Indicator / bottom safe area

ddds's own container is a fixed `height: 82` (44 tab row + 38 remainder) regardless of
`showHomeIndicator` — only the pill's visibility toggles, not the reserved space (`底部导航.tsx:333-370`).
That 82/38 was never a registered design value; it's "44 plus whatever total height the author picked."
Rather than inventing a `tab-bar.*` height token to reproduce 38px verbatim, I reused the already-shipped
`<HomeIndicator mode="light">` component (built in an earlier phase-3 task specifically for this "iOS
home-indicator pill in a mockup" role, `home-indicator/rules.md`): `showHomeIndicator` (default `true`,
matching ddds) renders it, `false` renders nothing extra (no reserved space). Evidence for "render nothing,
don't reserve space" over "always reserve, toggle only the pixel": ddds's own dev pages pass
`showHomeIndicator={false}` exactly where an outer mockup frame already supplies one elsewhere
(`~/App/ddds/src/dev/App.tsx:622`, `~/App/ddds/src/dev/component-docs/底部导航.tsx:47,58`) — the flag
exists to avoid double-rendering, not to preserve a blank gap. `<HomeIndicator>`'s own height is the
existing `layout.safe-area.bottom` (34px) — so total additional height is 34px, not ddds's 38px. This
34-vs-38 gap is accepted deliberately: 34 is the real semantic "bottom safe area" value already used
elsewhere in the system (`home-indicator.json`'s own description: "与 ddds 组件高度一致，语义上就是底部
安全区"); 38 was a byproduct of one component's literal pixel choice, not a value worth re-registering.
This mirrors Task 10's precedent of computing Menu's top offset from `layout.safe-area.top` +
`nav-bar.height` instead of a new standalone `menu.top` (task-10-report.md §7 fix-round-1 note).

### 2.3 Selected-state visual: colour only, not a second icon set

ddds gives every tab icon two entirely different SVG graphics for selected/unselected (e.g.
`TabIcon首页` layers a gradient shape under the outline when selected, `底部导航.tsx:64-77`). `<Icon>` is
a single-tone, `currentColor`-only library (`icon/rules.md`) with no equivalent "selected variant" concept
per glyph, and manufacturing a second glyph per icon for every possible tab would be exactly the kind of
per-icon gradient hack the icon system is designed to avoid. `TabBar` distinguishes selected/unselected
purely by colour: icon `icon-primary`→`icon-brand`, label `text-secondary`→`text-brand` (exact ddds
citations in §5). `selectedIcon` is an escape hatch (optional, per item) for the rare case a genuinely
different glyph is wanted; none of the demos use it except the dedicated unit test.

### 2.4 Icon size 24px, not ddds's 30px

ddds's tab icons are 30×30 (`底部导航.tsx:65` etc.). `<Icon>` only ships 12/16/24/32, and its own sizing
table (`icon/rules.md` "尺寸怎么选") explicitly assigns `24` to "导航栏、底部 Tab、主要操作图标" — this
is the icon system's own documented rule for this exact use case, not an estimate I invented for this task.

### 2.5 Token renames considered, none applied

Checked all 4 pre-registered `location-bar.*` keys against what the component actually needed:
`station-badge-bg`, `site-text`, `address-text` fit their final use exactly (site pill background, site
text, address text — see §5) — no rename triggered, same outcome as Task 9's finding for `notice-bar.text`.
`badge-text` (the "免费菜" stamp text colour) also still fits after simplifying the graphic (§2.6) — I
considered renaming it to something like `welfare-text` to avoid the word "badge" colliding with the
unrelated `<Badge>` UI component, but decided against manufacturing churn for a purely cosmetic worry:
the key is scoped under `location-bar.*` and never appears next to `<Badge>` usage in the same file in a
confusing way. All 4 keys kept `plannedComponent` removed (component-standard rule 4) in commit
`2a62a40`, no `deprecated` aliasing needed. Two **new** keys were added (not renames):
`location-bar.welfare-gradient`, `location-bar.welfare-stamp-text` (see §2.6, §5).

### 2.6 Welfare-center graphic simplified

ddds's decorative icon on the right of `LocationBar` is a 3-layer composite (outer gradient circle +
white clipping mask + a ~10-path multi-colour leaf/flower/ribbon illustration,
`~/App/ddds/src/components/定位/assets/welfare-{outer1,outer2,inner}.svg`). `packages/ui/src` has no
precedent for a component shipping its own bespoke multi-layer image assets (`FrenzyPriceTag`, the one
other gradient-heavy component, expresses its gradient purely via `$type: "gradient"` tokens + CSS, not
images). I kept only the outermost gradient (exact token match, see §5) and replaced the inner
illustration with `<Icon name="Gift" size={12} className="icon-brand">` — a reasoned substitution (not
traced to any ddds value), and kept the "免费菜" stamp text (a census token already existed for its
colour). Two ddds details were **not** reproduced: `letterSpacing: -0.5px` (no field for it in this
repo's `typography` token schema) and the stamp's serif font family (`"Source Han Serif CN", "Noto Serif
CJK SC", serif` — `定位.tsx:89` — used nowhere else in this design system, which has no registered serif
family; `welfare-stamp-text` uses `font.family.base`). Documented in `location-bar/rules.md` "决策：福利
中心图形简化" and flagged again in §8 concerns.

**Fix round 1 correction (P3-R19):** both claims above are false, and were made without checking for
prior art. `letterSpacing` has been a supported optional field on the `typography` composite since phase
2 task 5 (`packages/tokens/scripts/build.ts`'s `typographyLetterSpacing()`, already backing
`member-badge.number-text`/`unit-text`, `product-card.image-badge-text-style`,
`quality-traceability.title-text`). A literal, non-aliased decorative `fontFamily` string is also
already precedented (`dingdong-features.tile-label-text`, `dingdong-features.json:77`, the identical
`"Source Han Serif CN", "Noto Serif CJK SC", serif`) — "no registered serif family" was true but didn't
imply "can't use the literal," since `fontFamily` accepts any string. Separately, "no precedent for a
component shipping its own multi-layer image assets" (used earlier in this section to justify
simplifying the graphic at all) was also false by the time of this report: `packages/biz`'s `MindBelt`
and `CouponCard` already ship their own `assets/*.svg`. Fix round 1 drops the simplification entirely —
the real 3-layer ddds composite is ported byte-for-byte into `location-bar/assets/`, and
`welfare-stamp-text` now carries both the literal `fontFamily` and `letterSpacing: "-0.5px"` — see the
"Fix round 1" section below and `location-bar/rules.md`'s "决策：福利中心图形" / "决策：字间距与衬线
字体".

### 2.7 LocationBar address touch target — a real bug I caught and fixed during TDD

First implementation gave the address `OptionalPressable` both an explicit `height: vars.size['24']`
*and* the `touchTargetExpansion` padding in the same style object. Under this repo's global
`box-sizing: border-box` (Tailwind preflight), an explicit `height` makes padding eat into the content
box instead of growing the border box — the touch-target browser test caught this immediately
(`expected 24 to be greater than or equal to 44`, see §4). Fix: drop the explicit height entirely and
base the expansion on the row's actual natural content height (16px — the map-pin icon, the address
text's line-height, and the site pill's line-height+padding all independently land on 16px), matching
how `NoticeBar`'s existing `touchTargetExpansion` call sites never set an explicit height alongside the
padding either.

## 3. TDD evidence

Contract/catalog expectations and full interaction suites were written before any component code
existed. Captured red run (unit project, before `TabBar`/`LocationBar` existed):

```
FAIL  |unit| test/tab-bar.test.tsx        Cannot find module '../src/tab-bar/TabBar.js'
FAIL  |unit| test/location-bar.test.tsx   Cannot find module '../src/location-bar/LocationBar.js'
FAIL  |unit| test/contracts.test.ts       AssertionError: expected [...23 names] to equal [...25 names]
                                           - 'LocationBar', 'TabBar' missing from received array
Test Files  3 failed (3)
     Tests  1 failed | 1 passed (2)
```

Captured red run (browser project, same state):

```
[vite] Internal server error: Failed to resolve import "../../src/location-bar/LocationBar.js"
FAIL |browser (chromium)| test/browser/components.test.tsx [ test/browser/components.test.tsx ]
Error: Failed to import test file .../components.test.tsx
Caused by: TypeError: Failed to fetch dynamically imported module
Test Files  1 failed (1)
     Tests  no tests
```

After implementing `TabBar`, then `LocationBar`, then fixing the address-touch-target bug found along
the way (§2.7), the same file set is fully green (§4). The bug fix itself followed its own tiny
red→green cycle: the pre-existing "触控热区" test (written before the fix) failed with
`expected 24 to be greater than or equal to 44`, then passed after removing the explicit `height`.

Catalog/contract auto-checks (`test/catalog.test.ts`, `test/contracts.test.ts`) passed on the first run
against the finished contracts — every `variants[].name` has a matching demo, every declared callback
(`onChange`, `onAddressClick`, `onMessageClick`) is exercised by at least one demo, and every demo emits
its component's `data-ddmc-component`/`data-ddmc-version` marker.

## 4. Full-suite results

`component-standard.md` §9 checklist, run once against the final combined state:

| Check | Result |
|---|---|
| `pnpm -r run typecheck` | 11/11 packages, clean |
| `pnpm -r run test` | all packages green; **2870 tests total** (tokens 124, governance 70, token-lint 124, `packages/ui` **862** [33 test files, +2 files/+67 tests over Task 10's 795], figma-tools 373, biz 86, blocks 138, structure **540** [auto-discovered the 2 new component dirs' file sets], page 236, export 48, docs 269) |
| `pnpm lint:tokens` | 256 files scanned, 0 hard-coded values |
| `pnpm check:pages` | 1 page, 0 issues |
| `pnpm manifest` | **585** design variables (+2 over Task 10's 583), **31 components** (+2), 10 blocks/templates, 1 page |
| `pnpm export product-detail` | 715 KB / 2048 KB budget, 1333 KB margin (TabBar/LocationBar aren't referenced by this page, so this is unchanged from Task 10's 714 KB modulo noise) |
| `pnpm docs:build` | exit 0; same pre-existing "chunk larger than 500 kB" Rollup warning noted in Task 10's report, unrelated to this task |

`packages/ui` interaction-test summary — **TabBar**: click/Enter/Space activate (`onChange` with
`{key}` payload); roving tabindex initial placement (selected item, or index 0 when nothing selected);
ArrowLeft/ArrowRight move focus and wrap without calling `onChange`; Home/End jump to first/last without
calling `onChange`; Enter/Space after arrow-key focus movement activates the *focused*, not the
originally-selected, tab; roving tabindex follows the newly-activated tab; badge renders through
`<Badge>` (count and dot types verified by SSR unit tests). **LocationBar**: click/Enter activate
`onAddressClick`/`onMessageClick`; absent callback ⇒ no `<button>`, not focusable (mirrors
`NoticeBar`'s established `OptionalPressable` test pattern); welfare decoration is `aria-hidden` and not
focusable; both interactive elements measure ≥44×44 via `getBoundingClientRect()`; their hit-boxes don't
overlap (`getBoundingClientRect()` rectangle-intersection check).

**`apps/docs/test/build-lazy.test.ts`**: `ENTRY_BUDGET_BYTES` raised 723 000 → 728 000. TabBar's `items`
array (nested per-tab + per-badge fields, each needing a Chinese label/description) and LocationBar's 2
variants add their contract content to the docs entry bundle via `@ddmc-ds/ui`'s contract list; measured
entry grew 718 788 → 724 647 bytes (+5 859), the same class of "new real component content" growth
recorded for every prior task in this phase (Task 8 +19 015, Task 9 +6 415, Task 10 +4 465 then +1 869).
728 000 leaves ~3 350 bytes of headroom on the measured value, consistent with the ~3 500–4 200 byte
margins used in the three prior bumps. The file's own regression assertions (no `byType`/`generatedAt`/
`figmaPath`/`add-to-cart-bar.ai-badge-radius` leaking into the entry, antd-mobile split out of the entry)
all re-ran and passed, confirming this is not a manifest-leak regression.

## 5. ddds comparison tables

### TabBar — vs `~/App/ddds/src/components/底部导航/底部导航.tsx` (node `3908:19561`)

| Property | ddds value (file:line) | New token / reuse | Resolved value | Match |
|---|---|---|---|---|
| Container background | `#F7F7F7` — 底部导航.tsx:337 | `bg-page` (`color.bg.page`=`color.neutral.50`, reused) | `#F5F5F5` | ΔE2000=0.4086 (computed with `tools/figma/src/color.ts`'s `deltaEHex`, well under the project's ΔE2000<2 auto-merge threshold), snapped — no new token |
| Container border-top | `0.5px solid dark.black10` (`#E6E6E6`) — 底部导航.tsx:338 | `size['0-5']` + `color.border.default` (=`color.neutral.100`) | 0.5px `#E6E6E6` | exact |
| Tab row height | `44` — 底部导航.tsx:343 | `size['44']` (reuse) | 44px | exact |
| Tab item sizing | `flex:'1 0 0', minWidth:0, height:44` — 底部导航.tsx:258-260 (fix round 1 correction: was mis-cited as 259-261) | `flex-1 min-w-0` + `size['44']` | flex 1 1 0%, 44px | equivalent — Tailwind's `flex-1` has `flex-shrink:1` vs ddds's `0`; immaterial for 5 equal-width icon+label items that never need to shrink below content |
| Icon size | `30×30` — 底部导航.tsx:65 (and all `TabIcon*`) | `<Icon size={24}>` | 24px | intentional — `icon/rules.md`'s own "底部 Tab → 24" rule (§2.4) |
| Icon colour, unselected | `#1A1A1A` fill fallback — `assets/home-default.svg`, `assets/cate-default.svg` stroke | `icon-primary` (=`color.neutral.900`) | `#1A1A1A` | exact |
| Icon colour, selected | multi-layer gradient graphic — `TabIcon首页` etc., 底部导航.tsx:64-77 | `icon-brand` (=`color.brand.default`=`color.green.500`) | `#00B740` | simplified to colour-only (§2.3); green matches ddds's `accentGreen.primary` exactly |
| Label typography | 11px/14px/regular, PingFang SC — 底部导航.tsx:305-308 | `type-standard-11` (`text.standard.11`, reuse) | 11px/14px/regular | exact |
| Label colour, unselected | `dark.black70`=`#4D4D4D` — 底部导航.tsx:309 | `text-secondary` (=`color.neutral.700`) | `#4D4D4D` | exact |
| Label colour, selected | `accentGreen.primary`=`#00B740` — 底部导航.tsx:309 | `text-brand` (=`color.brand.default`) | `#00B740` | exact |
| Badge position | `top:-3, right:-3` — 底部导航.tsx:279-280 | `-top-3 -right-3` (Tailwind negative utility, `size['3']`) | -3px / -3px | exact |
| Badge shape (count, small) | `minWidth:12,height:12,padding:'0 3px',radius:8,fontSize:10,lineHeight:12,weight:500` — 底部导航.tsx:281-292 | `<Badge size="small" type="count">` (reuse — `badge.dot-size-small`/`label-text-small`/`count-padding-x-small`/`rounded-8`) | 12px/12px, ~3.5px padding, 10px/12px/500, radius 8 | near-exact — Badge's own `count-padding-x-small` is 3.5px vs ddds's 3px, a pre-existing Badge decision from an earlier task, not something this task introduced |
| Badge background | `accentRed.primary`=`#FF3133` — 底部导航.tsx:284 | `bg-status-error` (Badge-internal, =`color.red.500`) | `#FF3133` | exact |
| Badge text colour | `#FFFFFF` — 底部导航.tsx:293 | `text-inverse` (Badge-internal) | `#FFFFFF` | exact |
| Home Indicator pill | `bottom:8,width:134,height:5,bg dark.black` — 底部导航.tsx:356-370; container total height `82` (44+38) — 底部导航.tsx:336,343 | reused `<HomeIndicator mode="light">` (`home-indicator.bar-width`=134px, `dimension.5`, `layout.safe-area.bottom`=34px) | 134×5 bar; +34px reserved area | intentional — 34 vs ddds's 38, see §2.2 |
| "AI 广告位" (全图片) tab | 38×38 gradient circle + text, shares `onTabChange` — 底部导航.tsx:174-197, 226-249 | fix round 1: `variant:'ai'`, ported `ai-circle.svg`+`ai-text.svg` (`tab-bar.ai-circle-size`=38px, text inset converted from px, see Fix round 1 section) | 38×38 composite, pixel-exact | superseded — implemented in fix round 1, see §2.1 correction and the table below |

### LocationBar — vs `~/App/ddds/src/components/定位/定位.tsx` (node `22716:7743`)

| Property | ddds value (file:line) | New token / reuse | Resolved value | Match |
|---|---|---|---|---|
| Container height | `24` — 定位.tsx:27 | `size['24']` (reuse) | 24px | exact |
| Container padding (x) | `0 9px` — 定位.tsx:26 | `px-9` (`space['9']`, reuse) | 9px | exact |
| Address/site/arrow gap | `gap:3` — 定位.tsx:33 | `gap-3` (`space['3']`, reuse) | 3px | exact |
| Map-pin icon size | `15×15` — 定位.tsx:37, `assets/icon-map-pin.svg` | `<Icon name="Location" size={16}>` | 16px | intentional — `<Icon>`'s 4-step scale has no 15; 16 is the closest |
| Map-pin icon colour | white fill fallback (rendered via `<img>`) — `assets/icon-map-pin.svg` | `icon-inverse` (=`color.white.1000`) | `#FFFFFF` | exact |
| Address text style | 15px/16px/weight 500 — 定位.tsx:39 | `location-bar.address-text` (pre-registered, reuse) | 15px/16px/medium | exact |
| Address text colour | `#fff` — 定位.tsx:39-40 | `color.text.inverse` (reuse) | `#FFFFFF` | exact |
| Site pill background | `rgba(255,255,255,0.3)` — 定位.tsx:45 | `location-bar.station-badge-bg` (pre-registered, reuse) | `rgba(255,255,255,0.3)` | exact |
| Site pill padding | `1px 3px` — 定位.tsx:46 | `py-1 px-3` (`size['1']`/`space['3']`, reuse) | 1px / 3px | exact |
| Site pill radius | `3` — 定位.tsx:45 | `rounded-3` (`radius['3']`, reuse) | 3px | exact |
| Site text style | 13px/14px/regular — 定位.tsx:51 | `location-bar.site-text` (pre-registered, reuse) | 13px/14px/regular | exact |
| Site text colour | `#fff` — 定位.tsx:51-52 | `color.text.inverse` (reuse) | `#FFFFFF` | exact |
| Down arrow | 7×4px custom `<path>` — 定位.tsx:58-60 | `<Icon name="Down 2" size={12}>` | 12×12 bounding box | intentional — reused an existing bare chevron instead of a bespoke 7×4 asset; `Down 2`'s 12px SVG is a bare stroked path (`packages/ui/src/icon/svg/Down 2/12.svg`), no ring/fill to fight |
| Down arrow colour | white stroke — 定位.tsx:59 | `icon-inverse` | `#FFFFFF` | exact |
| Welfare graphic, outer gradient | linear, top→bottom, `#FFF5F5`→`#FFD6D6` — `assets/welfare-outer1.svg` (`x1=12,y1=0` to `x2=12,y2=24`, stops `#FFF5F5`/`#FFD6D6`) | fix round 1: ported `welfare-outer1.svg` verbatim (inset `0% 0% 6% 0%`, converted from `定位.tsx:71`); `location-bar.welfare-gradient` (registered in this task) is no longer consumed by the component but is left registered as an accurate record of the same value | same asset, byte-for-byte | exact — no longer "outer layer only" now that outer2/inner are ported too, see the Fix round 1 section |
| Welfare graphic, inner content | multi-colour leaf/flower/ribbon illustration — `assets/welfare-inner.svg` (~10 paths, 6+ colours) | fix round 1: ported `welfare-inner.svg` verbatim (inset `12% 7.875% 8.3333% 12.5%`, converted from `定位.tsx:81`) | same illustration, byte-for-byte | superseded — see §2.6 correction and the Fix round 1 section (was: reasoned substitution `<Icon name="Gift">`, not ddds-traced) |
| Welfare stamp text size/weight | `fontSize:6.5, fontWeight:700` — 定位.tsx:88,90 | `location-bar.welfare-stamp-text` (new) | 6.5px/6.5px/bold | near-exact — no ddds `lineHeight` (browser default); took `lineHeight = fontSize` per this repo's existing "tight" precedent (`text.standard.12-tight`), not an estimate of a different ddds value |
| Welfare stamp text colour | `#3F292A` — 定位.tsx:88 | `location-bar.badge-text` (pre-registered, reuse) | `#3F292A` | exact |
| Welfare stamp `letterSpacing` | `-0.5px` — 定位.tsx:90 | fix round 1: `location-bar.welfare-stamp-text.letterSpacing` (new field on the existing token) | `-0.5px` | superseded — exact (§2.6 correction: the schema always supported this field, see `member-badge.*` precedent) |
| Welfare stamp font family | `"Source Han Serif CN", "Noto Serif CJK SC", serif` — 定位.tsx:89 | fix round 1: literal `fontFamily` on `location-bar.welfare-stamp-text` (precedent: `dingdong-features.tile-label-text`) | same serif stack, verbatim | superseded — exact (§2.6 correction: a literal, non-aliased `fontFamily` never required a registered family) |
| Message icon size | `24×24` — 定位.tsx:101, `assets/icon-message.svg` | `<Icon name="Bell" size={24}>` | 24px | exact size |
| Message icon shape/colour | dome + base-flange + separate clapper bar, white fill fallback — `assets/icon-message.svg` (single `<path>`, even-odd fill) | `<Icon name="Bell">` + `icon-inverse` | white bell | icon choice reasoned from the SVG geometry, not the ddds filename — the path is a bell silhouette (dome, flared base rim, separate clapper-bar rectangle beneath), not a chat-bubble shape a literal "message" icon would suggest |
| Right-cluster gap | `gap:12` — 定位.tsx:64 | `gap-12` (`space['12']`, reuse) | 12px | exact |
| Touch targets | n/a (ddds's whole bar is 24px tall, no touch-target treatment) | `touchTargetExpansion(16)` (address, content height) / `touchTargetExpansion(24)` (message icon) | both ≥44×44 | industry-standard addition, not a ddds value; see §2.7 for a bug found and fixed while measuring this |

## 6. New baselines

7 new PNGs under `packages/ui/test/browser/__screenshots__/components.test.tsx/`, all opened and
visually checked (375×812 viewport):

- `tab-bar-default-chromium-darwin.png` — 5 tabs (首页/分类/吃什么/购物车/我的), 首页 selected (green
  icon+label), others `#1A1A1A`/`#4D4D4D` gray, home-indicator pill visible at the bottom, thin top
  border.
- `tab-bar-with-badge-chromium-darwin.png` — same, plus a red "3" count badge on the cart icon's
  top-right corner (zoomed crop confirmed: clean red circle, white numeral, no clipping).
- `tab-bar-no-home-indicator-chromium-darwin.png` — same tab row, no pill at the bottom, tighter crop.
- `tab-bar-selected-mine-chromium-darwin.png` — "我的" green/selected, "首页" back to gray/unselected.
- `location-bar-default-chromium-darwin.png` — green background, white pin icon + "张建创业工坊" +
  translucent "唐镇站" pill + down-chevron on the left, pink-gradient welfare badge (gift icon + tiny
  "免费菜" stamp, zoomed crop confirmed legible) + white bell icon on the right.
- `location-bar-long-address-chromium-darwin.png` — same layout, address text truncates with an
  ellipsis ("上海市浦东新区世纪大道10…") before the site pill, confirming `min-w-0`+`text-ellipsis`
  actually engages under real layout.
- `location-bar-interactive-chromium-darwin.png` — pixel-equivalent to `default` (callbacks don't
  change the DOM structure's visual output), confirming the `OptionalPressable` present/absent branches
  render identically.

No existing baseline changed: `git status --porcelain` before staging showed only `??` (new) screenshot
paths, zero `M` lines against any existing PNG. One stray failure screenshot
(`LocationBar------------------------------44-44-1.png`, auto-captured by the test runner during the
touch-target red run in §2.7/§3) was deleted before committing.

## 7. Files changed

Commit `2a62a40` (tokens, 9 files):
- Modified: `packages/tokens/src/component/location-bar.json` (2 new keys, `plannedComponent` removed
  from the 4 pre-registered keys), `packages/tokens/dist/{figma/component.json,figma/composite-checklist.md,figma/composite.json,index.d.ts,index.js,tokens-lite.json,tokens.css,tokens.json}`.

Commit `6d6b33b` (ui, 24 files):
- New: `packages/ui/src/tab-bar/{TabBar.tsx,tab-bar.contract.ts,tab-bar.demos.tsx,rules.md,index.ts}`,
  `packages/ui/src/location-bar/{LocationBar.tsx,location-bar.contract.ts,location-bar.demos.tsx,rules.md,index.ts}`,
  `packages/ui/test/{tab-bar.test.tsx,location-bar.test.tsx}`, 7 screenshot PNGs (§6).
- Modified: `packages/ui/src/{contracts.ts,index.ts}`, `packages/ui/test/{contracts.test.ts,browser/components.test.tsx}`, `apps/docs/test/build-lazy.test.ts`.

`git status` is clean at HEAD; `~/App/ddds` was never written to (confirmed via `git status --porcelain`
in that repo before and after — only the 2 pre-existing untracked files from before this task started,
unrelated to it).

## 8. Self-review

- Re-read both commits' diffs in full (`git show`). No stray `console.*`/`debugger`/`TODO`, no unused
  imports (checked by hand since this repo's `tsc` config doesn't set `noUnusedLocals`/`noUnusedParameters`
  — typechecking alone wouldn't have caught one).
- Found and fixed one **import-order inconsistency** before committing: my first edit to
  `packages/ui/src/contracts.ts` inserted the `locationBarContract` import next to `squircleContract`/
  `statusBarContract` (alphabetically wrong — the file's imports are otherwise strictly path-alphabetical
  throughout) while the corresponding `export { ... }` block was already correctly placed next to
  `iconContract`/`menuContract`. Moved the import to match. No functional effect (import order doesn't
  matter to the bundler), pure consistency with the rest of the file. Re-ran `tsc --noEmit` after the
  move to confirm no regression.
- Verified `vars.color.border.default` and `vars.locationBar.*`/`vars.tabBar` accessor names by grepping
  the actual built `packages/tokens/dist/index.js`/`theme.css`, not by assuming the kebab→camelCase
  convention held — every accessor used in the two components was confirmed to exist in the build output
  before being relied on in a test assertion.
- The one real bug this task's own tests caught (§2.7, LocationBar's address touch target reading 24
  instead of 44 because of `box-sizing:border-box` + an explicit `height` alongside padding) was found by
  a browser test I wrote *before* implementing the fix, not by manual inspection — recorded here as TDD
  evidence, not just a "found and fixed" footnote.
- Confirmed `TabBar` needed **zero new component-value tokens**: every colour/typography/spacing value
  traces to an already-registered semantic or primitive token (§5's "reuse" column, with one ΔE-computed
  snap for the background). Only `LocationBar` needed 2 new keys (§2.5/§2.6), both computed from ddds
  citations, not estimates.
- Confirmed the wrapIndex-name collision between `menu/index.ts` and my new `tab-bar/index.ts` at
  typecheck time (`TS2308`), not by inspection — fixed by not re-exporting `wrapIndex` from
  `tab-bar/index.ts`'s public barrel (kept the export on `TabBar.tsx` itself, for the unit test's direct
  deep import, matching how `select-button/SelectButton.tsx`'s `nextEnabledIndex` is consumed).
- Zoomed into the two most novel visual elements (cart badge overlay, welfare-graphic simplification) at
  5–6× via a scratch-space PIL crop rather than trusting the 375px-wide thumbnail — both render cleanly,
  no overlap/clipping/garbling.

## 9. Concerns

- **Welfare-graphic simplification (§2.6)** is the largest fidelity gap in this task: ddds's 3-layer,
  6+-colour illustration is reduced to a flat gradient circle + a generic `Gift` icon + a stamp missing
  its serif font and letter-spacing. The icon choice ("Gift" for "福利中心") is my judgment call, not
  traced to any ddds value — flagging for design-owner sign-off specifically on that substitution.
  **Resolved in fix round 1** (see the "Fix round 1" section below): the real 3-layer ddds asset is
  ported byte-for-byte, the `Gift` substitution is gone, and the stamp's serif font family and
  letter-spacing are both reproduced — the two "schema can't do this" claims behind the missing details
  were false (§2.6 correction).
- **`selectedIcon` is unused by every demo except its own unit test.** The escape hatch exists per the
  contract shape (task-11-rulings.md 裁决 2), but no real page/block consumes it yet; if it turns out
  nobody ever needs a genuinely different selected-state glyph, it's dead API surface worth revisiting
  at a later cleanup pass.
- **TabBar's `flex-shrink` differs from ddds** (Tailwind's `flex-1` is `shrink:1`, ddds's inline
  `flex:'1 0 0'` is `shrink:0`) — immaterial at the standard 5-tab, short-label content ddds and this
  task's demos use, but would matter if a future caller passed enough tabs/longer labels to force
  shrinking below content size in a narrow viewport. Not tested against that scenario.
- **`docs:build`'s pre-existing chunk-size warning** (`ComponentPage`/`TokensPage` >500kB) is unchanged
  from Task 10 and unrelated to this task's components; not investigated further, per the established
  precedent in task-10-report.md §13.

## Review Part B (reference) — asset-port plan from the Task 11 reviewer (controller-copied; controller adjustments live in task-11-fix1-brief.md and take precedence)

All ddds citations: `~/App/ddds/src/components/底部导航/底部导航.tsx`, `~/App/ddds/src/components/定位/定位.tsx`. No transitions exist in either file.

### TabBar (`底部导航/assets/`)
Each standard tab: a 30×30 container; one persistent outline SVG used in both states (首页/分类/我的 selected outlines are byte-identical to their defaults); selected-only gradient layers (`#7AEE92→#33BA5D`) rendered underneath.

| Tab | Container | Unselected | Selected (back→front) | ddds lines |
|---|---|---|---|---|
| 首页 home | 30×30 overflow:hidden | home-default.svg inset `15.74% 15.83% 14.17% 15.83%` | home-sel-bg.svg inset `23.33% 19.17% 15.5% 28.33%` → home-sel-icon.svg inset `15.74% 15.83% 14.17% 15.83%` | container 65; default 74; sel-bg 69; sel-icon 71 |
| 分类 category | 30×30 overflow:hidden | cate-default.svg inset `16.07% 13.85% 12.36% 14.47%` | cate-sel-bg.svg inset `30% 16.67% 15% 28.33%` → cate-sel-icon.svg inset `16.07% 13.85% 12.36% 14.47%` | 83; 92; 87; 89 |
| 吃什么 eat | 30×30, NO overflow:hidden (deliberate) | eat-default.svg inset `12.92% 9.58%` | eat-sel-1.svg inset `53.33% 13.33% 16.67% 26.67%` → eat-sel-2.svg inset `23.33% 16.67% 51.67% 33.33%` → eat-sel-union.svg inset `13.33% 10%` | 101; 113; 105; 107; 109 |
| 榜单 rank (single flattened file per state, absolute px) | 30×30 overflow:hidden | rank-default.svg | rank-selected.svg | 122; both at `top:5.09, left:2.95, width:24.1, height:21.8` (128-129) |
| 购物车 cart | 30×30 overflow:hidden | cart-default.svg inset `16.67% 11.36% 15.33% 10%` | cart-sel-sub.svg inset `36.67% 13.33% 26.67% 29.16%` → cart-sel-body.svg inset `16.67% 11.37% 15.33% 10%` | 140; 149; 144; 146 |
| 我的 mine | 30×30 overflow:hidden | mine-default.svg inset `15% 21.67% 15.54% 21.67%` | mine-sel-inter.svg inset `58.53% 23.37% 16.67% 31.67%` → mine-sel-group.svg inset `16.67% 31.12% 46.12% 31.67%` → mine-sel-union.svg inset `15% 21.67% 15.54% 21.67%` | 158; 169; 162; 164; 166 |
| AI 广告位 (displayType '全图片') | 38×38, no overflow:hidden, vertically centred, NO label, same graphic regardless of selection | — | ai-circle.svg fills 100% → ai-text.svg absolute `top:8.99, left:8.24, width:20.994, height:17.012` | 179; 181; 183-194; wiring 226-249; shared callback 351 (same onTabChange as other tabs) |

Dead in ddds (not rendered): `ai-accent.svg` (empty groups), `welfare-inner-icon.svg`.

### LocationBar (`定位/assets/`)
| Asset | Depicts | Position/size | ddds lines |
|---|---|---|---|
| icon-map-pin.svg (viewBox 11.25×13.6696) | map-pin silhouette, fill var(--fill-0,white) | rendered 15×15 before address | import 8; usage 37 |
| icon-message.svg (viewBox 24×24) | bell silhouette, fill var(--fill-0,white) | 24×24 message button | import 9; usage 101 |
| welfare-outer1.svg (24×22.5625) | layer 1: gradient `#FFF5F5→#FFD6D6` | absolute top:0,left:0,width:24,height:22.56 in a 24×24 relative container | 10; container 66; usage 71 |
| welfare-outer2.svg (24×21.0908) | layer 2: opaque white shape | absolute top:0,left:0,width:24,height:21.09 | 11; 77 |
| welfare-inner.svg (19.1077×19.1236) | multi-colour leaf/chili illustration | absolute top:2.88,left:3,width:19.11,height:19.12 | 12; 81; 83 |
| "免费菜" stamp text (a span) | serif caption | absolute left:50% translateX(-50%), top:14.5; fontSize 6.5; color #3F292A; fontFamily `"Source Han Serif CN","Noto Serif CJK SC",serif`; fontWeight 700; letterSpacing -0.5 | 86-93 (family 89, weight+spacing 90) |
Order back→front: outer1 → outer2 → inner → stamp text. The down-arrow is an inline literal in ddds (58-60), not an asset: keep `<Icon name="Down 2">`.

### Toolchain (verified)
Bare default `.svg` imports work across Vite/docs, tsc (`vite/client` declares `*.svg`), Vitest node SSR (packages/biz MindBelt test) and browser tests, and apps/export (the sharp plugin only touches png/jpg; vite-plugin-singlefile inlines SVG). `tools/structure` allows extra files and `assets/` subdirs. token-lint ignores `.svg`.

### Sizes
TabBar assets ~69 KiB raw (eat-default.svg alone is 20.5 KB), LocationBar ~10.9 KiB; export impact about 110 KiB only on pages that use them (product-detail does not).

## Fix round 1

Implements `task-11-fix1-brief.md` items 1-4 against Part B's asset-port plan, with the controller's
P3-R20 adjustment (layer geometry is asset-internal proportion, expressed as percentage literals in a
colocated `assets/layers.ts` module, not design tokens). 3 commits, `git status` clean:

- `ea332ac` — TabBar: ported assets, `iconAsset`, `variant:'ai'`, new demos/variants, DOM wrap test.
- `2041f73` — LocationBar: ported welfare assets, accessible-name fix, letterSpacing/font-family correction.
- `a002eb4` — docs: both components' `rules.md`.

### 1. Assets copied (P3-R19), byte-for-byte

Copied with `cp -p` from the read-only `~/App/ddds` and verified identical with `diff -q` against the
source after copying; `~/App/ddds`'s own `git status --porcelain` was unchanged before/after (only the
2 pre-existing untracked files noted at task start).

**TabBar** (`~/App/ddds/src/components/底部导航/assets/` → `packages/ui/src/tab-bar/assets/`, 21 files,
70,638 bytes / 69.0 KiB total):

| File | Bytes | File | Bytes | File | Bytes |
|---|---|---|---|---|---|
| ai-circle.svg | 5,633 | cate-sel-icon.svg | 1,222 | mine-sel-group.svg | 1,117 |
| ai-text.svg | 2,018 | eat-default.svg | 20,550 | mine-sel-inter.svg | 759 |
| cart-default.svg | 6,524 | eat-sel-1.svg | 832 | mine-sel-union.svg | 5,874 |
| cart-sel-body.svg | 6,451 | eat-sel-2.svg | 875 | rank-default.svg | 1,937 |
| cart-sel-sub.svg | 844 | eat-sel-union.svg | 2,969 | rank-selected.svg | 2,411 |
| cate-default.svg | 1,222 | home-default.svg | 989 | | |
| cate-sel-bg.svg | 675 | home-sel-bg.svg | 873 | | |
| | | home-sel-icon.svg | 989 | mine-default.svg | 5,874 |

Not copied (dead in ddds, never rendered — Part B confirmed): `ai-accent.svg` (259 bytes, empty groups).

**LocationBar** (`~/App/ddds/src/components/定位/assets/` → `packages/ui/src/location-bar/assets/`,
3 files, 5,330 bytes / 5.2 KiB total): `welfare-outer1.svg` 562, `welfare-outer2.svg` 377,
`welfare-inner.svg` 4,391.

Not copied: `welfare-inner-icon.svg` (4,416 bytes, dead — Part B confirmed) and `icon-map-pin.svg`/
`icon-message.svg` (616/756 bytes) — the brief scoped LocationBar's asset port to "the welfare layers"
only; the map-pin/message glyphs are handled by the `<Icon>` comparison in §6 below, not ported.

### 2. px→% conversions, with sources

All conversions use `top/30`, `left/30`, `(30-left-width)/30`, `(30-top-height)/30` (or the 38/24
container equivalents) × 100, rounded to 4 decimal places. Rendered inline as CSS `inset` shorthand
(`top right bottom left`), replicating ddds's `LayerImg` (`底部导航.tsx:51-55`). Where ddds already used
percent insets, they were copied verbatim (not re-derived) — those rows are omitted here; only the ones
the controller flagged as needing conversion are listed:

| Layer | ddds source (file:line) | ddds px (container) | Formula → result |
|---|---|---|---|
| 榜单 rank, default/selected (same box, only the image differs) | `底部导航.tsx:124-131` | `top:5.09,left:2.95,width:24.1,height:21.8` (30×30) | top `5.09/30`=16.9667%; left/right `2.95/30`=9.8333% (symmetric, `30-2.95-24.1=2.95`); bottom `3.11/30`=10.3667% → `16.9667% 9.8333% 10.3667% 9.8333%` |
| AI 文字 (`ai-text.svg`) | `底部导航.tsx:183-194` | `top:8.99,left:8.24,width:20.994,height:17.012` (38×38) | top `8.99/38`=23.6579%; left `8.24/38`=21.6842%; right `(38-8.24-20.994)/38`=23.0684%; bottom `(38-8.99-17.012)/38`=31.5737% → `23.6579% 23.0684% 31.5737% 21.6842%` |
| 福利中心 outer1 | `定位.tsx:71` | `top:0,left:0,width:24,height:22.56` (24×24) | bottom `(24-22.56)/24`=6% → `0% 0% 6% 0%` |
| 福利中心 outer2 | `定位.tsx:77` | `top:0,left:0,width:24,height:21.09` (24×24) | bottom `(24-21.09)/24`=12.125% → `0% 0% 12.125% 0%` |
| 福利中心 inner | `定位.tsx:81` | `top:2.88,left:3,width:19.11,height:19.12` (24×24) | top `2.88/24`=12%; left `3/24`=12.5%; right `(24-3-19.11)/24`=7.875%; bottom `(24-2.88-19.12)/24`=8.3333% → `12% 7.875% 8.3333% 12.5%` |
| 福利中心 stamp text vertical position | `定位.tsx:87-88` | `top:14.5` (24 container; horizontal stays `left:50%`+`translateX(-50%)`, not an inset, not converted) | `14.5/24`=60.4167% |

All conversions live in `packages/ui/src/tab-bar/assets/layers.ts` and
`packages/ui/src/location-bar/assets/layers.ts`, each value re-derivable from the comment beside it.
`pnpm lint:tokens` (258 files, was 256) confirms these percentage literals need no token registration
(`allowPercentages: true` in `tools/token-lint/exemptions.json`, matching global-constraints.md's "百分
比放行"), and no `$type:string` per-layer token was registered — the controller's P3-R20 override of the
reviewer's original plan.

Container sizes: 30×30 (tab icon) and 24×24 (welfare box) reused existing `size['30']`/`size['24']`; 38×38
(AI circle) had no existing step between `dimension.36`/`dimension.42`, so it's a new component value,
`tab-bar.ai-circle-size` = `38px` (`packages/tokens/src/component/tab-bar.json`, cites
`底部导航.tsx:179`), `provisional: true`, no `plannedComponent` (never pre-registered, same pattern as
`location-bar.welfare-gradient`/`welfare-stamp-text` in Task 11).

### 3. TabBar API additions

- `items[].iconAsset?: 'home'|'category'|'eat'|'rank'|'cart'|'mine'` — when present, ignores
  `icon`/`selectedIcon` and renders the exact ddds layered composite (30×30, `overflow:hidden` except
  `eat`, which ddds deliberately leaves unclipped). `icon` was relaxed to optional on `TabBarItemData`
  (documented as required in practice unless `iconAsset` or `variant:'ai'` is set — flat optional fields,
  matching this codebase's existing item-shape convention, e.g. `menu/Menu.tsx`'s `menuItemSchema`, rather
  than introducing this repo's first discriminated union for a single field).
- `items[].variant?: 'ai'` — the AI slot: `ai-circle.svg` (38×38, fills its container directly like ddds,
  not via `LayerImg`) + `ai-text.svg` (`LayerImg`, inset from §2). No label/badge. Participates in the
  same `commit(index)`/`onChange({key})`/`aria-selected`/roving-tabindex as every other item — no special
  callback, matching ddds's shared `onTabChange` (裁决 2). Accessible name via `aria-label={item.label}`
  (label stays required in the data, just not rendered visibly).
- New demos + matching contract variants: `ddds-six-tab` (all 6 standard tabs via `iconAsset`,
  `defaultValue="eat"` to exercise the 3-layer eat selected composite and the unclipped container) and
  `ddds-with-ai-slot` (home/category/[AI]/cart/mine, `defaultValue="cart"` to exercise the AI slot
  alongside a 2-layer selected composite + badge in the same screenshot).
- New tests (TDD, red confirmed before implementation — see `packages/ui/test/tab-bar.test.tsx`'s new
  `describe` blocks): iconAsset renders the correct default/selected layer `src`s (escaped for HTML
  attribute serialization of the small, data-URI-inlined SVGs — see the `htmlAttrEscape` helper) in the
  right order, not `<Icon>`; `eat`'s container has no `overflow:hidden` while others do; `variant:'ai'`
  renders both ai assets, no `<Icon>`, no visible label text, `aria-label` present, participates in
  `aria-selected`/roving tabindex like any tab. Plus the requested DOM-level right-boundary wrap test in
  `test/browser/components.test.tsx` (focus the last tab, `ArrowRight`, expect focus on the first tab, no
  `onChange`) — symmetric to the pre-existing left-boundary case.

### 4. LocationBar changes

- Welfare graphic: the 3 ported assets replace the "gradient circle + `<Icon name="Gift">`" placeholder,
  rendered `outer1→outer2→inner` back-to-front exactly like ddds, stamp text repositioned absolutely
  (`left:50%`+`translateX(-50%)`, `top:60.4167%`) instead of flex-centering, needed because the real
  illustration occupies the upper part of the 24×24 box and the text has to sit at the bottom to land
  where ddds puts it.
- `location-bar.welfare-stamp-text` gained `letterSpacing: "-0.5px"` and its `fontFamily` changed from
  `{font.family.base}` to the literal `"\"Source Han Serif CN\", \"Noto Serif CJK SC\", serif"` (定位.tsx
  第 89-90 行). Read via `font: vars.locationBar.welfareStampText` +
  `letterSpacing: vars.locationBar.welfareStampTextLetterSpacing` (confirmed present in the built
  `tokens.css`/`index.js` before relying on it in code).
- `location-bar.welfare-gradient` is no longer consumed by the component (the outer gradient is now part
  of the ported `welfare-outer1.svg` itself) but was left registered — it's still an accurate record of
  ddds's value, and component-standard's deprecation flow is for renames, not for "no longer the
  implementation technique"; noted as a judgment call in §8 below.
- Accessible name (item 3, Important): removed the static `aria-label="查看收货地址"` that overrode the
  visible address/site text (WCAG 2.5.3). Added a visually-hidden `<span className="sr-only">收货地址：
  </span>` as the first child so the accessible name now comes from content:
  "收货地址："+address+site, per the brief. Tests updated to match by a regex on the address
  (`/张建创业工坊/`) instead of the old fixed string, and to assert the `aria-label` attribute is gone
  (`getAttribute('aria-label')` is `null`).

### 5. Correcting the false "schema can't do this" claims (item 2, Important)

Both claims were false and are corrected everywhere they appeared:

- **"`typography` has no `letterSpacing` field"** — false. It's been an optional field since phase 2 task
  5 (`packages/tokens/scripts/build.ts`'s `typographyLetterSpacing()`), already backing
  `member-badge.number-text`/`unit-text`, `product-card.image-badge-text-style`,
  `quality-traceability.title-text`.
- **"can't use a literal, non-aliased `fontFamily`"** — false. `dingdong-features.tile-label-text`
  (`dingdong-features.json:77`) already uses the identical literal
  `"\"Source Han Serif CN\", \"Noto Serif CJK SC\", serif"`. "No registered serif family" (true in
  isolation) doesn't imply "can't use the literal" — `fontFamily` accepts any string.

Corrected in: `location-bar/rules.md` ("决策：福利中心图形"/"决策：字间距与衬线字体——更正此前的错误
结论"), `location-bar.json`'s `welfare-stamp-text.$description`, and this report (§2.6's paragraph, the
LocationBar comparison table's 3 affected rows, and §9's welfare-graphic concern) — each correction left
the original text in place with an explicit "fix round 1 correction" note, following this phase's
established pattern (see task-10-report.md's menu/dialog corrections) rather than silently rewriting
history. A structurally identical false claim was found in `packages/tokens/src/component/status-bar.json`
(a different, out-of-scope component) and flagged separately rather than fixed here.

### 6. Glyph comparison verdicts (map-pin/message vs `Location`/`Bell`)

Rendered both ddds assets and the current library icons side by side at large scale (a scratch HTML page,
white-on-brand-green, matching how they actually appear in `LocationBar`) and visually compared, then
checked the underlying geometry:

- **Map pin**: ddds `icon-map-pin.svg` is a solid-filled teardrop with a punched-out circular hole
  (`fill-rule="evenodd"`), `viewBox="0 0 11.25 13.6696"` (aspect ratio 0.823). Library `Location` is a
  stroked teardrop outline + a stroked ring, `viewBox="0 0 16 16"`, path bounding box ≈10.1×12 (aspect
  ratio ≈0.84) — within 2% of ddds's ratio. Same silhouette family (rounded top, pointed bottom, circular
  window near the top) and closely matching proportions. **Verdict: match — keep `Location`.**
- **Message/bell**: ddds `icon-message.svg` is a solid-filled dome + flared base rim + separate clapper-
  bar rectangle beneath (bounding box ≈16.5×16.25). Library `Bell` is the same 3-part composition (dome,
  base line, short clapper bar beneath) as a stroked outline (bounding box ≈16×18). Same parts, same
  relative layout and proportions. **Verdict: match — keep `Bell`.**
- The only real difference in both cases is solid-fill vs. stroke rendering — a system-wide characteristic
  of adopting this Icon library (confirmed by inspecting `Home`/`Category`/`Cart`/`User`/`Gift`/`Down 2`:
  all stroke-based, `icon/rules.md`'s documented single-tone `currentColor` design), not a per-icon
  proportion mismatch specific to these two. No bare-glyph icon family was added.
- Map-pin size: ddds renders 15×15 (`定位.tsx:37`); `<Icon>`'s 12/16/24/32 ladder has no 15, so `size={16}`
  is used — **1px larger than ddds, i.e. the deviation rounds up, not down** (16 vs 15, +6.7%).

### 7. Changed baselines

Per the brief, only TabBar/LocationBar baselines were allowed to change; confirmed no others did
(`pnpm -r run test`'s `packages/ui` run covers all 33 test files including every other component's
screenshots, all passed unchanged).

- **New** (TabBar, first-run creation, opened and visually reviewed at 5-6× via `sips` upscaling):
  - `tab-bar-ddds-six-tab-chromium-darwin.png` — 6 tabs (首页/分类/吃什么/榜单/购物车/我的), "吃什么"
    selected showing the 3-layer green-gradient composite (pot/cup + straw) over its outline, correctly
    unclipped; other 5 render their default outline correctly, including 榜单's single flattened
    trophy/cup glyph.
  - `tab-bar-ddds-with-ai-slot-chromium-darwin.png` — home/category/[AI]/cart/mine, AI slot renders the
    blue→purple→pink gradient circle with crisp white "Ai✦" text, "购物车" selected (green gradient body)
    with a red "3" badge correctly positioned, no clipping or overlap.
- **Changed** (LocationBar, 4 existing TabBar baselines — default/with-badge/no-home-indicator/
  selected-mine — confirmed byte-identical/untouched by design, since the generic `icon`/no-`iconAsset`
  render path was not touched):
  - `location-bar-default-chromium-darwin.png` (6,474→6,332 bytes) and
    `location-bar-interactive-chromium-darwin.png` (identical to `default`, confirmed pixel-equal via a
    PIL diff, matching Task 11's own documented behaviour) — welfare graphic is now the real 3-layer
    illustration (basket/produce shape in a pink-white rounded backdrop) with the "免费菜" stamp legible
    across it, replacing the flat pink circle + green gift glyph.
  - `location-bar-long-address-chromium-darwin.png` (9,139→9,000 bytes) — same welfare-graphic change;
    ellipsis truncation still engages correctly alongside it.

### 8. Export and docs sizes

- `pnpm export product-detail`: **715 KB / 2048 KB budget, 1333 KB margin** — unchanged from Task 11
  (product-detail doesn't reference TabBar or LocationBar).
- `pnpm docs:build`: exit 0; same pre-existing "chunk larger than 500 kB" warning
  (`ComponentPage`/`TokensPage`), unrelated to this task (Task 10's report §13 precedent).
- `apps/docs/test/build-lazy.test.ts`'s `ENTRY_BUDGET_BYTES` (728,000) needed **no change** — the fix
  round's contract additions (`iconAsset`/`variant` fields, 2 new variants) fit inside Task 11's existing
  headroom; the test passed unmodified in both the focused run and the full `pnpm -r run test` pass.

### 9. Full-suite results (component-standard.md §9, run on the final committed state)

| Check | Result |
|---|---|
| `pnpm -r run typecheck` | 11/11 packages, clean |
| `pnpm -r run test` | all packages green; **2896 tests total** (tokens 124, token-lint 124, governance 70, `packages/ui` **882** [same 33 files as Task 11, +20 tests — the per-demo screenshot loop picking up the 2 new TabBar variants plus the new TDD suites, no new test files], figma-tools 373, biz 86, blocks 138, structure **544** [+4], page 236, export 48, docs **271** [+2]) |
| `pnpm lint:tokens` | **258** files scanned (+2, the two new `assets/layers.ts`), 0 hard-coded values |
| `pnpm check:pages` | 1 page, 0 issues (unchanged) |
| `pnpm manifest` | **586** design variables (+1: `tab-bar.ai-circle-size`), 31 components (unchanged — no new component), 10 blocks/templates, 1 page |
| `pnpm export product-detail` | 715 KB / 2048 KB (unchanged, see §8) |
| `pnpm docs:build` | exit 0 (see §8) |

Re-verified the entire suite (typecheck + full `pnpm -r run test` + the browser project standalone) a
second time on the final, fully-committed `git status`-clean state (not just on the pre-commit working
tree) to rule out anything lost or altered during the 3-commit staging process (which required
temporarily reverting and restaging several shared files — `LocationBar.tsx`, both `rules.md`, both test
files, `location-bar.json`, screenshots — to keep each commit's tree independently type-checking and
test-passing; see §10).

### 10. Self-review

- Every one of the 3 commits was constructed so that checking it out alone leaves the repo typechecking
  and `pnpm -r run test`-passing (not just the final HEAD) — building `packages/tokens/dist` incrementally
  (tab-bar's `ai-circle-size` alone for commit 1, then re-adding `location-bar`'s letterSpacing/fontFamily
  for commit 2) rather than committing one combined dist rebuild split arbitrarily across commits.
  Verified by re-running `tsc`/`vitest` against each intermediate tree before committing it, not just
  assuming the split was safe.
- The `htmlAttrEscape` test helper (`tab-bar.test.tsx`, `location-bar.test.tsx`) exists because some
  copied SVGs land under Vite's `assetsInlineLimit` (4 KB) and get inlined as `data:image/svg+xml,...`
  URIs containing raw `'`/`&`; `renderToStaticMarkup` HTML-escapes those into the DOM string, so a test
  asserting `html.toContain(rawImportedSrc)` silently fails for the small assets while passing for the
  large ones (`eat-default.svg`, `ai-circle.svg`) that are served as plain URLs instead — found via an
  actual red run (`toContain` failing on the *smaller* assets, not the larger ones), not by inspection.
  A related but separate gotcha: assets large enough to stay as URLs get an extra SSR `<link
  rel="preload">` prepended to the document, so a same-string can appear twice — ordering assertions use
  `lastIndexOf`, not `indexOf`, to land on the real `<img>` occurrence, not the preload hint (also found
  via a red run: `expected 2981 to be less than 37`).
- Re-read both `TabBar.tsx` diffs against Task 11's original: the non-`iconAsset`/non-`variant:'ai'`
  render branch is untouched line-for-line (confirmed by the 4 pre-existing TabBar baselines coming back
  byte-identical on first run, no `-u` needed).
- Added `TabBarIconAssetKey` to `tab-bar/index.ts`'s public barrel for symmetry with the already-exported
  `TabBarBadgeData` (`location-bar/index.ts` needed no equivalent change — `WELFARE_LAYERS`/
  `LocationBarAssetLayer` stay internal, not part of the public API); `packages/ui/src/index.ts`'s
  `export *` picks the new type up automatically, no edit needed there; re-ran `tsc` after to confirm no
  `TS2308` collision (the same class of bug Task 11's own self-review caught for `wrapIndex`).
- Deleted the stray `.vitest-attachments/` screenshot-diff artifacts (git-ignored, so invisible to `git
  status`, but cleaned up anyway) after every browser test run that touched them, before each commit.
- No stray `console.*`/`debugger`/`TODO`; no unused imports (`Icon` in `LocationBar.tsx` remains used for
  `Location`/`Down 2`/`Bell`, no longer for `Gift`).

### 11. Concerns

- **`location-bar.welfare-gradient` is now an orphaned token** (registered, accurate, but no longer
  consumed by the component now that the real asset supplies the same gradient) — left in place rather
  than deprecated, since component-standard's deprecation flow is for renames/replacements, not "the
  implementation technique changed"; flagging in case a future census pass wants a cleaner rule for this
  case.
- **`iconAsset`/`variant:'ai'` add a second, parallel rendering path to `TabBar`** alongside the
  colour-only generic path from Task 11 — intentional per the brief ("keep today's icon/selectedIcon
  colour-only fallback, and document it as the generic path"), but it does mean the component now has two
  ways to render a "标准" tab, worth keeping in mind if a future task considers consolidating them.
- The same false "typography can't do X" pattern exists in `status-bar.json` (out of scope here, flagged
  as a separate follow-up task rather than fixed in this round).

## Controller note after fix round 1
The claim above, in this report, that `location-bar.welfare-gradient` "was left registered / 本轮未删除" is superseded. The controller deleted the token in commit 711f6c8: it was added in this task, never released, and has no consumers. `location-bar/rules.md` has been corrected to match.
