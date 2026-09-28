# Task 11 — controller rulings (binding additions to task-11-brief.md and component-standard.md)

1. **TabBar semantics** (brief: `tablist`/`tab`). This matches the mobile platform convention: iOS VoiceOver announces a tab bar's items as "tab, N of M".
   - Use `role="tablist"` with an accessible name (e.g. "主导航"), and `role="tab"` + `aria-selected` on each item.
   - Roving tabindex: only the selected tab is tabbable.
   - **Manual activation.** ArrowLeft/ArrowRight move focus with wrap, and Home/End jump to the ends. Enter/Space select. Tabs are app-level navigation, so focus movement must not trigger navigation.
   - Browser tests cover all of the above.
   - There are no tab panels. Don't emit `aria-controls` pointing at nothing.
2. **TabBar data.**
   - `items: [{ key, label, icon, selectedIcon?, badge? }]`, with icon names typed `IconName` in TS and strings with a Chinese description in zod.
   - `badge` follows the Badge component's data shape: count, dot or text. Render it with `<Badge>`. Never re-implement a badge.
   - `value`/`defaultValue` + `onChange({ key })`.
   - A special centre button: implement it only if ddds 底部导航 has one, with its own callback (e.g. `onCenterPress`) and a Chinese name.
   - Bottom safe area: follow ddds, using `layout.safe-area.bottom` if ddds reserves space for the home indicator.
3. **LocationBar** is ddds `src/components/定位`, not the block 定位栏.
   - Use the pre-registered `location-bar.*` group. Check names against the contract, rename via deprecation if needed, and remove `plannedComponent`.
   - Interactive parts (e.g. the address area, and a station/site badge if ddds makes it tappable) use `OptionalPressable` with callbacks and Chinese accessible names. Without a callback they're non-interactive.
   - Truncate long addresses per ddds.
   - Touch targets are ≥44px via token helpers (`touchTargetExpansion`/`spaceToPx`), and adjacent targets must not overlap (Task 9 lesson).
4. **Carry-overs:**
   - Icons: all 4 sizes; bare glyphs derived from ddds geometry.
   - A `<button>` shrink-wraps, so use `w-full` when filling.
   - Tests measure the real interactive element.
   - Delete stray failure PNGs.
   - Comparison tables carry exact file:line citations.
   - No estimated or uncited values: every value traces to ddds/Figma or is derived from tokens (Task 10 lesson; see the ledger).
