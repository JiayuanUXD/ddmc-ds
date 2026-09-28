# Task 11 — fix round 1 brief (controller)

The Task 11 review (2a62a40..6d6b33b) passed the parts covered by Part A: tablist, Badge, targets, tokens, contracts and tests. What remains is the binding asset-port ruling P3-R19, plus two Important issues and one Minor issue.

The reviewer's full inventory and plan are the "Part B — Asset-Port Plan" section of the review. The controller copied it into `task-11-report.md` as "## Review Part B (reference)". Read it first. It gives every ddds asset, its layering and inset, and its ddds file:line. The controller's adjustments to that plan below are binding.

## 1. Port the ddds assets (P3-R19)

**Where the files go**
- TabBar: copy the ddds SVGs that ddds actually renders into `packages/ui/src/tab-bar/assets/`, byte-for-byte. Source is `~/App/ddds/src/components/底部导航/assets/`.
- LocationBar: same, into `packages/ui/src/location-bar/assets/` (the welfare layers), from `定位/assets/`.
- Import them with bare `.svg` default imports. `packages/biz` already does this: `MindBelt.tsx:5-6`, `CouponCard.tsx:6-7`. No toolchain changes are needed.

**What not to copy**
- Don't copy `ai-accent.svg` or `welfare-inner-icon.svg`. ddds never renders them.
- Don't optimise or edit any asset. Byte-for-byte fidelity matters more than size.

**Layer composition**
- Replicate ddds's `LayerImg` exactly (`底部导航.tsx:51-55`): an absolutely positioned wrapper `<div style={{position:'absolute', inset}}>` containing `<img alt="" aria-hidden style={{display:'block', width:'100%', height:'100%'}}>`.
- Use the per-state layer order from Part B. There are no transitions.

**Controller adjustment (P3-R20): layer geometry is asset-internal proportion, not design tokens**
- Keep each layer's placement as percentages of its asset container, in a typed layer-spec module colocated with the assets, e.g. `tab-bar/assets/layers.ts` exporting `{ src, inset }` specs per tab per state.
- Where ddds already uses percent insets, copy them verbatim.
- Where ddds uses px (the 榜单 images at `底部导航.tsx:128-129`, the AI text at `:183-194`, the welfare layers at `定位.tsx:71,77,81`), convert exactly to percentages of the container (30×30, 38×38 or 24×24) and cite the source px in a comment. Percentages are allowed literals in this repo's lint ("百分比放行").
- Don't register a `$type:string` token per layer. That's what the reviewer's plan proposed; the controller overrides it.
- Container sizes (the 30×30 tab icon box, 38×38 AI circle and 24×24 welfare box) are design dimensions. Use existing size tokens where they match; otherwise register component tokens with ddds citations.

**TabBar API** (per Part B §6, accepted)
- Add `iconAsset?: 'home'|'category'|'eat'|'rank'|'cart'|'mine'`. When it's present, render the exact ddds layered composite for both states. When it's absent, keep today's `icon`/`selectedIcon` colour-only fallback, and document it as the generic path.
- The AI slot is an item with `variant: 'ai'`. Render `ai-circle.svg` (38×38) plus `ai-text.svg`, with no label or badge.
  - It participates as a normal tab: `onChange({ key })`, `aria-selected`, roving tabindex. That matches ddds `底部导航.tsx:344-353`, which has no separate callback.
  - Its accessible name comes from the item's `label`, which is still required in the data even though it's not shown. Use `aria-label` on the tab from `label`.
- Demos: the ddds default 6-tab bar and a bar with the AI slot, in selected states that show several tabs' selected graphics. The TabBar demo baselines will change as intended; open each one.

**LocationBar welfare decoration**
- Replace the gradient circle and generic Gift icon with the ddds three-layer composite: `welfare-outer1` → `welfare-outer2` → `welfare-inner` → stamp text.
- Stamp text: in `location-bar.json` `welfare-stamp-text`, add `"letterSpacing": "-0.5px"` and set `fontFamily` to the literal `"\"Source Han Serif CN\", \"Noto Serif CJK SC\", serif"`, citing `定位.tsx:89-90`. The precedent is `dingdong-features.json:77,92`.
- Run `pnpm tokens:build`.
- Read the letter-spacing through `vars.locationBar.welfareStampTextLetterSpacing`.

**Map-pin and message glyphs** (`icon-map-pin.svg`, `icon-message.svg`)
- These are single-colour glyphs. Their fill is `var(--fill-0,white)`, so they're meant to be recoloured. Glyphs go through `<Icon>`.
- Compare each one side by side at 4× with the library icon now used (`Location`, `Bell`).
  - If the silhouettes match, keep the library icon and document the comparison.
  - If they differ, add a bare-glyph icon family derived from the ddds geometry. Use all 4 sizes: the rendered size is faithful and the others are proportional (P3-R10/P3-R12 as corrected). English names, e.g. `Map pin` / `Bell solid`; check `names.ts` for collisions. Regenerate `names.ts`.
- Map pin renders at 15px in ddds. Use size 16 and document the deviation and its direction.

## 2. (Important) Correct the false "schema can't do this" claims
Correct them everywhere they appear: `location-bar/rules.md`, the `location-bar.json` descriptions and the report. `letterSpacing` in typography tokens and literal decorative font families are both supported (see above).

## 3. (Important) LocationBar accessible name
`LocationBar.tsx:64`'s static `aria-label="查看收货地址"` overrides the visible address, so screen readers never hear it.
- Drop the static label, so the accessible name comes from the visible address and site text (WCAG 2.5.3 label-in-name).
- If context is needed, prepend a visually hidden "收货地址：" span inside the button.
- Update the tests to assert that the name contains the address.

## 4. (Minor)
- Fix the off-by-one citation: "Tab item sizing" is at `底部导航.tsx:258-260`.
- Add a DOM-level right-boundary wrap test for TabBar.

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- Use TDD for the API, a11y and wrap changes.
- Before committing, run the full list in `component-standard.md` §9. Report the `pnpm export product-detail` size, which should be unchanged because that page has no TabBar or LocationBar, and the docs budget.
- Only the TabBar and LocationBar baselines may change. List each one and open it.
- Commits: Chinese messages, no trailers, `git add` specific paths only. Delete stray failure PNGs.
- Append a "Fix round 1" section to `task-11-report.md`.
