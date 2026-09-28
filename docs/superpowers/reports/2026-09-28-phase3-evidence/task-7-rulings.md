# Task 7 — controller rulings (binding additions to task-7-brief.md and component-standard.md)

1. **SelectButton group semantics.** Mutually exclusive single choice needs a container: `role="radiogroup"` with an accessible name, and items with `role="radio"` + `aria-checked`, following the WAI-ARIA radio group pattern.
   - Roving tabindex: only the checked item is tabbable (the first enabled item if none is checked).
   - Arrow keys move focus and selection, wrap around, and skip disabled items.
   - Space selects the focused item.
   - Choose the API after reading ddds 选择按钮 and how pages use it (地址, 配送时段, 规格). Two options:
     - (a) a visual atom `SelectButton` plus a `SelectButtonGroup` container in the same directory;
     - (b) a single group-level component taking `options` data (each option: value, label, optional subtitle/tag/disabled — whatever ddds shows).
   - Check `tools/structure` and the catalog tests for what one directory may export and contract. Pick the option that satisfies them without special-casing, and justify it in `rules.md`.
   - Page JSON must be able to describe the whole choice, so options and value are data props with nested labels. Selection change is a callback with a `{ value }` payload and a description.
2. **Value semantics** follow component-standard §6: controlled `value` + `onChange`, uncontrolled `defaultValue`, no `onChange` when re-selecting the already checked item, none on disabled items, and none when the whole group is disabled.
3. **Switch.**
   - Three sizes per ddds.
   - `checked`/`defaultChecked` + `onChange(checked)`.
   - A native `button` with `role="switch"` and `aria-checked`; Space and Enter toggle.
   - Disabled means no toggle and is not focusable, or `aria-disabled` + focusable, matching how Button handles disabled in this repo (check `packages/ui/src/button`).
   - Accessible name: require either a visible label association or an accessible-name prop (Chinese), because a nameless switch is an a11y defect. The catalog demos must set one.
   - Transition/animation: if ddds animates the thumb, use motion tokens (`motion.duration.*`, `motion.easing.*`), no literal durations. Screenshots must be stable, so demos render the settled state.
4. **States as demos.**
   - SelectButton: selected / unselected / disabled, plus any ddds variants (e.g. with subtitle or tag).
   - Switch: on / off / disabled-on / disabled-off × sizes, at least one demo per state; all three sizes appear.
