# Task 10 — controller rulings (binding additions to task-10-brief.md and component-standard.md)

1. **Dialog is declarative.** Use `visible` + `onClose` so the page engine's overlay model can drive it, the same way Sheet works in this repo (`packages/ui/src/sheet/`).
   - Props:
     - title and content text are data props;
     - actions are data (`[{ key, text, tone }]`, with tone per ddds, e.g. primary/secondary/danger);
     - one callback `onAction({ key })` with a Chinese description.
   - A custom `children` content slot is allowed for the input structure.
   - Don't expose antd's imperative `Dialog.show/confirm` as the primary API.
   - Mount into the device container (`useDeviceContainer`/`getDeviceContainer`), like Sheet and Toast.
2. **The input structure.** The ui `Input` component arrives in Task 13. For now the input-type Dialog demo composes a native `<input>` styled only with tokens and labelled (visible label or `aria-label`). Task 13 will switch it to `Input`. Leave a `// Task 13` note and add a line to the report so the controller carries it forward.
3. **Accessibility and behaviour.** Add whatever antd lacks in the wrapper:
   - `role="dialog"` + `aria-modal="true"` + `aria-labelledby` (the title) / `aria-describedby` (the content);
   - on open, focus moves into the dialog (the primary action, or the dialog itself with `tabIndex={-1}`);
   - focus stays inside while open, with Tab/Shift+Tab cycling;
   - on close, focus returns to the element that was focused before opening;
   - Escape calls `onClose`;
   - mask click follows ddds 弹窗 rules (confirm-type dialogs often don't close on mask). Document the choice.
   - Browser tests cover open, action callbacks, mask behaviour, Escape, focus-in, focus trap and focus restore.
4. **antd override discipline** (overall design §5.3):
   - Map tokens to antd CSS variables first.
   - Structural overrides go only in `dialog.css` with compound selectors inside the wrapper scope, like `sheet.css`/`toast.css`.
   - If matching ddds requires overriding most of antd's internal structure, switch to a self-built implementation behind the same API, and explain why in the report. That's the §5.3 exit condition.
   - Use the pre-registered `dialog.*` group: check names, rename through the deprecation flow if needed, and remove `plannedComponent`.
5. **Menu.**
   - Declarative `visible` + `onClose`.
   - `items: [{ key, label, icon? }]` as data (the icon name typed as `IconName` in TS and as a string in the zod contract with a Chinese description), and `onSelect({ key })`.
   - Positioned top-right under the nav bar per ddds. Dark translucent background from tokens. No mask.
   - Mounted into the device container.
   - The triangle arrow is expressed with tokens (e.g. a rotated square sized by a component token, or `clip-path` with token-driven sizes). No hard-coded CSS border-triangle numbers.
   - Semantics: `role="menu"` / `role="menuitem"`. On open, focus the first item. ArrowUp/ArrowDown move between items and wrap. Home/End jump to the ends. Enter/Space select. Escape and outside click close, and focus returns to the trigger.
   - Browser tests cover all of this.
6. **Screenshots.** Overlays render their open state in demos inside the device frame, following how `overlays.test.tsx` handles Sheet and Toast. Baselines must be stable: no animation mid-frame; use the settled state.
