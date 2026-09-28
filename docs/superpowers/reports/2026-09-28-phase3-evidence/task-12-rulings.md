# Task 12 — controller rulings (binding additions to task-12-brief.md and component-standard.md)

1. **Token group naming** (Task 8 ruling 1 precedent).
   - `Tabs` lives in `packages/ui/src/tabs/`.
   - Rename the pre-registered group `tab.*` to `tabs.*` through the deprecation flow:
     - add the new tokens;
     - give each old token `deprecated: { replacedBy, since: "2026-09-27" }`, with an alias value equal to its replacement;
     - run `pnpm tokens:migrate`;
     - remove `plannedComponent`.
   - `SegmentedFilter` gets a new `segmented-filter` group as needed.
2. **Tabs semantics.**
   - The container has `role="tablist"` and an accessible name. Each item has `role="tab"` and `aria-selected`. Use roving tabindex.
   - Content tabs use **automatic activation**, as the brief says ("方向键移动选中"): arrow keys move focus and selection together, so `onChange` fires on arrow moves. Home/End jump to the ends, and movement wraps.
   - Horizontal tabs use ArrowLeft/ArrowRight. Vertical tabs (the category left rail) use ArrowUp/ArrowDown with `aria-orientation="vertical"`.
   - Tabs renders only the strip. Don't emit `aria-controls` unless the component itself renders the panels.
   - Data: `items: [{ key, label, badge? }]` (only if ddds shows badges; render them with `<Badge>`), `value`/`defaultValue` + `onChange({ key })`.
   - Horizontal tabs split into 2–4 equal columns per ddds. Selected-indicator geometry follows ddds. If ddds animates the indicator, use the motion tokens directly (`vars.motion.duration.*`). Demos render the settled state.
3. **SegmentedFilter semantics.** This is not a tablist.
   - Each item is a real button. The active item gets `aria-pressed="true"`.
   - For sortable items, the accessible name includes the current order, e.g. "价格，升序" / "价格，降序" / "价格". Update it as the order changes.
   - Enter/Space trigger an item, per the brief.
   - The sort cycle follows ddds exactly, e.g. default → ascending → descending → default. Cite the ddds line.
   - Data: `items: [{ key, label, sortable? }]`, `value`/`defaultValue` as `{ key, order }` + `onChange({ key, order })`.
   - Direction glyphs go through `<Icon>`. If no faithful library icon exists, derive a bare-glyph family from the ddds path geometry, with all 4 sizes (P3-R10/P3-R12 as corrected).
4. **Carry-overs.**
   - Every value traces to ddds/Figma or derives from tokens; no estimates.
   - Tests measure the real interactive element.
   - A `<button>` shrink-wraps, so use `w-full` where it must fill; equal columns need it.
   - Touch targets are ≥44px via token helpers, and adjacent targets must not overlap.
   - Delete stray failure PNGs.
   - Comparison tables carry exact file:line citations.
