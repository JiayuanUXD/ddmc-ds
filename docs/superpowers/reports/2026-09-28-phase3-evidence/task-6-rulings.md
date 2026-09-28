# Task 6 — controller rulings (binding additions to task-6-brief.md and component-standard.md)

1. **Keyboard model.** Follow the WAI-ARIA pattern that fits the ddds structure.
   - If the value is an editable number input (ddds Stepper may allow typing), the value element is `role="spinbutton"` with `aria-valuenow/min/max` and Up/Down arrows change it. The +/- controls are `Pressable` buttons with Chinese accessible names ("减少"/"增加", or "删除" when minus turns into delete).
   - If the value is display-only text, the +/- buttons are the focus targets (Enter/Space), and the value is announced via `aria-live="polite"` or included in the buttons' accessible description.
   - Pick one per component, justify it in `rules.md`, and test it in the browser: click, keyboard, and boundaries never exceeded.
2. **QuantityControl at the lower bound.** Follow ddds exactly: minus either becomes delete, firing a separate callback such as `onDelete` with a Chinese label/description, or it becomes disabled. If ddds supports both via a prop, expose that prop. Never fire `onChange` with a value below `min`.
3. **Value semantics.**
   - Both components support controlled `value` + `onChange(value)` and uncontrolled `defaultValue`.
   - `min`/`max`/`step` are clamped.
   - `onChange` fires only on a real change: not at a boundary, and not when disabled.
   - If Stepper allows typing, the typed value is committed on blur or Enter and clamped, and non-numeric input is rejected. Follow ddds if it specifies otherwise.
4. **States as demos.** Stepper states 默认 / 无法减少 / 无法增加 / 禁用 map to `default` / `min-reached` / `max-reached` / `disabled`, each with a demo in both sizes if ddds shows both (at least one demo per state). QuantityControl states follow ddds the same way.
5. **No long-press auto-repeat** unless ddds implements it (YAGNI).
