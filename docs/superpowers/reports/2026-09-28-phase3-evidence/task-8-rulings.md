# Task 8 — controller rulings (binding additions to task-8-brief.md and component-standard.md)

1. **Token group naming.** Group names follow the component's kebab directory name.
   - `ProductImageTag` lives in `packages/ui/src/product-image-tag/`, but its pre-registered group is `product-image-tag-single`. Rename it to `product-image-tag.*` through the deprecation flow:
     - add new tokens under `product-image-tag`;
     - mark every old `product-image-tag-single.*` token `deprecated: { replacedBy, since: "2026-09-27" }`, with the alias value equal to its replacement, as the build requires;
     - run `pnpm tokens:migrate` for references;
     - never rename directly.
   - Apply the same check to `frenzy-price-tag` → `FrenzyPriceTag`; it already matches.
   - Remove `plannedComponent` from each group whose component lands. The deprecated aliases carry none.
2. **Tag extension API** (custom tone and gradient). Values must be token references, never raw colors, and they must be describable in page JSON: contract data props, nested labels.
   - Propose one API. The suggested shape is `tone?: { bg, border?, text }`, where each value is a color token path, plus `gradient?: <gradient token path>`.
   - Validate paths in the contract against the token manifest, restricted to tokens of the right `$type` (color or gradient). Don't accept arbitrary strings.
   - Resolve to CSS variables at render time.
   - Preset tones that already exist in Tag keep working unchanged, and existing Tag baselines must not change.
   - Justify the API in `tag/rules.md`, and explain when to use a preset tone versus a custom one.
3. **PromoBar adopts Tag.** Replace `packages/blocks/src/promo-bar/`'s hand-written tag markup with `<Tag>`.
   - PromoBar screenshots should stay pixel-identical.
   - If any differ, explain each one with a zoomed before/after crop in the report, and prefer adjusting the Tag call to reach identity over accepting a change.
   - PromoBar's own tag tokens that fall out of use go through the deprecation flow (point them at the tokens Tag now uses), exactly like Task 5's host badge tokens.
4. **The three new tags** follow their ddds components (`商品图标签-单`, `疯抢价标签`, `价格文字标签`).
   - They're display-only: no focusable elements, and an accessible name only if the text itself isn't enough.
   - They must not route glyphs around `<Icon>`. If a ddds tag draws an inline SVG glyph and no faithful library icon exists, follow P3-R10/P3-R12: derive a bare-glyph icon family from the ddds path geometry (not from another icon's inner glyph), with all 4 sizes (12px faithful, the others as proportional scalings), and document it.
