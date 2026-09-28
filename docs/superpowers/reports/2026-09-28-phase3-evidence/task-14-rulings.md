# Task 14 — controller rulings (binding additions to task-14-brief.md and component-standard.md)

1. **Cell interaction structure (P1-R11).** The current `trailing="button"` design uses an outer `<div onClick>` for the row with a nested `<Button>` inside. That's a mouse-only row plus a keyboard-reachable button. Rework it so that exactly one element is interactive:
   - If the row has `onPress`, the row is the single interactive element: a `Pressable` with `w-full`. A trailing "button" then renders as a visual-only, non-focusable label, and never as a nested `<button>`.
   - If only the trailing button has a callback, e.g. `onTrailingPress` (follow ddds naming if it has one), only that button is interactive and the row is plain.
   - With no callbacks, nothing is focusable.
   - Don't wrap content in meaningless `div`s inside a button.
   - Browser tests cover each combination: focusability, click, Enter/Space, no nested interactive elements (query `button button` / `button [tabindex]`), and targets of at least 44px.
   - Cell baselines should stay pixel-identical. If any change, list each one with a zoomed before/after crop.
2. **Cell trailing types that phase 1 deferred.** `cell/rules.md` "决策：本阶段不提供「开关」「单选按钮」两种右侧类型" deferred them only because `Switch` and `SelectButton` hadn't been migrated yet. Both exist now (Task 7).
   - Add the ddds `GroupedRow` trailing types 「开关」 (using `<Switch>`) and 「单选按钮」 (using `SelectButtonOption`, the atom reserved for exactly this; see `select-button/rules.md`).
   - Follow the ddds Cell visuals and semantics, citing lines. The switch or radio is the row's interactive element, with an accessible name taken from the row title.
   - Update `cell/rules.md`. 「活动条」 stays out of scope.
   - Add a demo for each new type, so new baselines appear.
3. **Sheet close button.** Expand its touch target to `size.touch.min` using padding plus negative margin (the token helpers `touchTargetExpansion` / `spaceToPx`, as in NoticeBar), with no visual change. Sheet baselines must be byte-identical. Add a browser test measuring the real close button at ≥44×44.
4. **The 7 pre-registered groups.** Verify each against its final contract: `cart-button`, `dialog`, `frenzy-price-tag`, `location-bar`, `notice-bar`, `product-image-tag-single` → `product-image-tag`, and `tab` → `tabs`.
   - Group name = component kebab name, or deprecated in favour of it.
   - No `plannedComponent` left on any landed component's group.
   - Deprecated aliases carry `replacedBy`, and each alias value equals its replacement.
   - Add a test that encodes this invariant going forward: every group with `plannedComponent` must correspond to a component that doesn't exist yet, and every ui/biz component with its own token group must use a group named after its kebab directory.
   - Fix any violation through the deprecation flow.
5. **Status pass.** For every **ui-layer** contract, set `stable` only if all three hold:
   - (a) The visual has been compared with ddds. Evidence is the comparison table in `task-5-report.md` … `task-13b-report.md`, or phase-1 evidence for the older components. Find it in `docs/superpowers/reports/2026-09-25-phase1-acceptance.md` and the phase-1 plan or reports. Absence of evidence means `draft`.
   - (b) The demos cover every variant and state. The catalog test enforces this.
   - (c) Interactive components have click and keyboard tests.

   Also keep `draft` for any component whose visuals still contain an unverified inference, e.g. the Swiper indicator geometry (inferred from ddds analogs). Intentional, recorded rulings do **not** block `stable`: P3-R8, P3-R13, P3-R18, and the documented Icon-size deviations.

   Every `draft` component gets a `rules.md` line saying why, and what would make it stable. biz and blocks contracts stay `draft`; they're phase 4. Produce a status table (component → status → evidence or reason) in the report.
6. **Carry-overs.**
   - Tests measure the real element.
   - A `<button>` shrink-wraps.
   - antd wrapper tests go in their own files (component-standard rule 11).
   - Delete stray failure PNGs.
   - No task chips.
   - Don't start dev servers.
