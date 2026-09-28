# Phase 3 fix wave — tracks A–F (controller plan; binding)

Source: `final-review.md` (the opus final review, condensed). The tracks run **sequentially** in the order A → B → C → D → E → F, one implementer each. A single unified re-review follows at the end.

Every track follows `global-constraints.md` and `component-standard.md`:
- TDD.
- Run the full §9 command list before each commit.
- Chinese commit messages, no trailers, specific paths only.
- No dev servers.
- No task chips.
- Delete any stray failure PNGs.
- Baselines stay unchanged unless the track says otherwise. Explain every change with a zoomed crop.
- Concurrency: other user sessions may commit to main. Never stage changes you didn't make, and leave `packages/page/test/node-safe-core.test.ts` alone.

Each track appends to `fix-wave-report.md` under a `## Track X` heading. Cover what changed, the TDD evidence, the command output, baselines, and concerns.

## Ruling P3-R25: definition of `stable`
`stable` means:
- (a) the API conforms to `packages/ui/CONVENTIONS.md` (written in Track A);
- (b) the visuals were verified against ddds, with evidence;
- (c) demos cover every variant and state;
- (d) there are click and keyboard tests.

A token's `provisional` flag is orthogonal. It's governed separately and does not affect component status.

Track A rewrites the APIs before phase 3 closes, so no stable component gets a breaking change after being declared stable. Track A re-checks that every currently stable component conforms after its changes.

## Track A — API conventions (I1, I6, naming drift, accessible names, focus at limits)
1. **Write `packages/ui/CONVENTIONS.md`** (Chinese). It's the cross-component API conventions, and it carries forward into phase 4. It must cover:
   - Callback payloads: either no payload, or exactly one plain object (`{ value }`, `{ checked }`, `{ index }`, `{ key }`, `{ key, order }`, …). Never positional arguments.
   - Names:
     - `onPress` for press actions;
     - `onXxxPress` for secondary press targets;
     - `onChange` for value changes;
     - `onClose` for dismissal;
     - `onSelect` for picking one of several items;
     - one consistent convention for "an action chosen from a set" vs "a single CTA". Resolve the NoticeBar `onAction` (no payload) vs Dialog `onAction({key})` clash this way.
   - All callbacks are optional. Uncontrolled components work without `onChange`.
   - Value controls without a callback (and not `readOnly`) follow OptionalPressable semantics: not interactive, or `aria-disabled`. No focusable no-ops.
   - Accessible names: overridable props with context-aware defaults, not hard-coded strings.
   - Boolean flags (`disabled`, …) vs visual state enums: pick one pattern.
   - Badge count props are named `badge` and take Badge's data shape.
   - Touch targets: leave a section heading for Track B to fill.
   - The `stable` definition from P3-R25.
2. **Apply it across ui, and propagate to biz, blocks, page JSON and mocks:**
   - The 10 callbacks that pass undeclared arguments.
   - Stepper/QuantityControl `onChange` becomes `{ value }`.
   - `onChange` becomes optional in Tabs, TabBar, SegmentedFilter, Input and TextArea.
   - Cell switch/radio and SelectButtonOption follow P1-R11 and rename `onClick` to `onPress`.
   - LocationBar: `onAddressClick`/`onMessageClick` become `…Press`.
   - Unify badge props across CartButton, NavBar, AddToCartBar and TabBar items. `AddToCartBar` is biz; update the blocks and `content/pages/**` that use it, and regenerate the manifest.
   - CartButton's `state="disabled"` vs a `disabled` boolean: follow the conventions.
   - Hard-coded accessible names become props with defaults: TabBar "主导航", Menu "更多操作", and Stepper/QuantityControl −/+. Stepper and QuantityControl get an optional item-context label, e.g. `itemLabel` → "减少{itemLabel}数量".
   - Stepper/QuantityControl at their limits use `aria-disabled` instead of native `disabled`, so focus doesn't drop to body. Keep the visual.
3. **Add a type-level test.** For every ui and biz contract, each callback's `Props[name]` parameter type must equal `z.infer<payload>`, or take no parameter when the payload is absent. Run it under `pnpm -r run typecheck`, in a file included in the tsconfig. Add a runtime catalog check that no contract declares a positional payload.
4. **Update the docs tables and each component's `rules.md`** for every API change.
5. Baselines should not change. Any change must be explained.

## Track B — Touch-target policy (I5, PARK-4)
1. **One token-driven hit-area mechanism, in pure CSS if possible.** For example, a Tailwind `@utility` in `packages/ui/src/styles.css`: a centred pseudo-element sized `max(100%, var(--size-touch-min))`, with directional variants for edge- or neighbour-constrained cases like NoticeBar's CTA+close. If pure CSS can't express a case, use one shared helper. No JS literals that mirror rendered sizes.
2. **Fill in the "触控热区" section of `packages/ui/CONVENTIONS.md`:**
   - when a target must be ≥ `size.touch.min`;
   - how neighbouring targets avoid overlap;
   - how clipping (`overflow-hidden` ancestors) is handled.
3. **Migrate the ~9 existing JS slop implementations to it**, removing `ACTION_HEIGHT_PX`-style literals: NoticeBar, Notification, Sheet, Tabs, SegmentedFilter, Input, TextArea, LocationBar, ImageViewer. Apply it to CartButton, Stepper, QuantityControl, Switch and SelectButtonOption.
4. **Cell switch/radio rows (PARK-4):** wrap the row in a `<label>`. The whole row becomes the click target, the control stays the single focusable element, and its accessible name comes from the row text.
5. **Tests:** replace or augment the `getBoundingClientRect` checks with `document.elementFromPoint` probes. Probe points near the 44×44 box edges must hit the intended control. Probes on a neighbour must not hit it. Probes under a clipping ancestor must still hit, or clipping must be documented and justified.
6. Baselines must be unchanged: the hit area is invisible.

## Track C — Shared behaviour hooks and overlays (minors that matter for phase 4)
1. **Shared hooks in `packages/ui/src/behavior/`** (or a similar name):
   - `useRovingFocus`, used by Tabs, TabBar, SelectButton and Menu, with a single `wrapIndex`;
   - `useOverlayFocus` (focus in, trap, restore), used by Dialog, Menu, ImageViewer and Sheet;
   - a stacked `useEscape`, so Escape closes only the topmost overlay.

   Unit and browser tests for the hooks. The existing component tests must stay green.
2. **ImageViewer:** `role="dialog"` + `aria-modal`, and a focus trap through the hook. Avoid editing antd's DOM if possible; if unavoidable, isolate it and document it.
3. **Sheet:** Escape to close, plus focus in and restore, through the hooks.
4. **Dialog scroll lock:** also lock the device frame's scroll container (the templates' content scroller), not just `document.body`.
5. **Menu:** close on outside `pointerdown`, not `mousedown`.
6. **Remove mock defaults that hide missing data:** the LocationBar default address/station, and the Badge `text` default "标签". Make them required or empty per the conventions, and fix the demos.
7. **One shared layered-image primitive** for TabBar and LocationBar, with the asset keys single-sourced (`ICON_ASSET_KEYS` vs `layers.ts`).

## Track D — Tokens and validation (I4, `componentMap` guard, token minors, manifest hygiene)
1. **Token-path fields:**
   - Mark them with `.meta({ tokenKind: 'color' | 'gradient' })`, e.g. Tag tone/gradient and anything else.
   - The page validator walks block props (through the contracts) and checks every tokenKind field with `isTokenOfKind` against the node-side manifest. Use a new error code `E_TOKEN_PATH` with a Chinese message and add it to the README table.
   - The manifest emits an `enum` of valid paths for tokenKind fields.
   - Make every comment that claims "`check:pages` validates token paths" true.
2. **`componentMap` on main:** 选项卡 → `tabs`, 商品图标签-单 → `product-image-tag`. Add a guard test: every `componentMap` target must be an existing, non-deprecated component group. A peer branch has a similar fix; do it on main anyway, and note the overlap in the report.
3. **Token literals:** make `badge.label-text-small` an alias of `{text.header.10}` if the values are identical, and `keyboard.key-text` (#000000) an alias of the identical color token. Run `pnpm tokens:build`.
4. **Manifest hygiene:** remove process notes ("fix round…", "P3-R…", "Task N", "阶段 3 任务…") from contract labels and descriptions that feed `components.json`. Rationale belongs in `rules.md`. Add a test asserting that manifest descriptions contain no process-note patterns.
5. Pin the tailwind node package used by TL_UNKNOWN (`__unstable__loadDesignSystem`) to an exact version, and comment why.

## Track E — Test infrastructure (I7, I8, PARK-2, icon sizes)
1. **`packages/ui/src/styles.css`:** set the DS body typography (font family, size, colour, line height from tokens) with specificity higher than antd's global `body` rule, e.g. `:root body { … }`. Render screenshot demos inside a container whose layout doesn't depend on inherited body line-height (flex).
   - Expect some baseline changes. Justify each one; they should converge ui, biz and blocks on one environment.
   - Retire component-standard rule 11: update the `packages/ui/README.md` note to say separate files are no longer required. Keep the existing files.
2. **Screenshot completeness:** derive the demo screenshot loops from the contracts (ui, biz, blocks), or add a guard test that every contract demo has a baseline PNG. Fix the wrong comment at `components.test.tsx:1209`.
3. **PARK-2:** add a SegmentedFilter state and demo for "selected + sortable + default order" (e.g. value `{ key:'price', order:'default' }`). The catalog requires the demo, and the loop creates the baseline.
4. **Icons:** a direct test that every icon directory has 12/16/24/32 SVGs.

## Track F — Bundles (I2 = PARK-1, I3, icon gallery chunks)
1. **Docs:**
   - The shell uses a generated navigation index (name, label, layer, status, summary) instead of importing contracts.
   - ComponentPage and the preview lazy-load each component's contract, demos and `rules.md` through non-eager globs keyed by `source`. Remove the regex mapping in `data/rules.ts`.
   - Replace the byte budget with a structural check: the entry contains no `defineContract` or zod code. Reset the byte budget to the real shell size with a small margin.
   - The Icon gallery uses one lazy chunk, not 680.
   - Trim the history header in `build-lazy.test.ts`.
2. **Runtime:**
   - Add a per-component `*.meta.ts` (name, version) that components import for `componentMarkers`, instead of the full contract.
   - Make contract `jsonSchema` a lazy getter.
   - The tokens build emits a small numeric module (space, radius, touch-min, whatever `token-values.ts` needs) to replace the monolithic `values` import.
   - The structure test's file-set rule must accept or require `*.meta.ts`. Decide which and update `component-standard.md` §1.
3. **Report before/after sizes:** the export (`product-detail`, target back towards ~700 KB), the docs entry, and the ComponentPage/preview chunks.
