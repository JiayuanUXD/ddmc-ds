# Phase 3 final review (opus a0d44f2a30777f349), condensed by controller. Verdict: close with fixes; no Critical.

## Important
I1. Callback contracts wrong or ambiguous for 12/35 ui callbacks.
- `define-contract.ts:55` says an omitted payload means no params. Yet these callbacks take arguments without declaring a payload:
  - Tabs `Tabs.tsx:28`, TabBar `:50`, Menu onSelect `Menu.tsx:33` and Dialog onAction `Dialog.tsx:60` all take `{key}`;
  - Switch and Cell.onSwitchChange take `checked`;
  - Input and TextArea take `value`;
  - Swiper and ImageViewer take `index`.
- `stepper.contract.ts:6` and `quantity-control.contract.ts:4` declare `z.object({value})`, the same as `select-button.contract.ts:14`. But Stepper and QuantityControl call `onChange(3)` positionally, while SelectButton calls `onChange({value})`.
- NoticeBar `onAction` takes no payload (`NoticeBar.tsx:24`), while Dialog `onAction` takes `{key}`.
- Blocks emit object payloads and `lookupEvent` (`page/src/refs.ts:97`) walks objects only, so positional callbacks can't be forwarded.
- Fix:
  - use object payloads everywhere;
  - make `onChange` uniformly optional (today it's required in Tabs, TabBar, SegmentedFilter, Input and TextArea);
  - add a type-level test that `Parameters<Props[cb.name]>` equals `z.infer<cb.payload>` for every contract.

I2. Docs entry budget has ~10 KB of headroom (737,963 B vs 748,000 B, `build-lazy.test.ts:114`). P3-PARK-1 was misdiagnosed.
- The chunk contains every contract object (zod, `defineContract` strings, ~37 KB of Chinese, icon names), imported by `App.tsx:14`, `TopNav.tsx:6` and `Sidebar.tsx:14` through `data/contracts.ts` just for navigation.
- ComponentPage (510 KB) and the preview eagerly include all demos (`data/demos.ts`).
- `data/rules.ts` eagerly bundles 41 `rules.md` files plus 39 raw contract sources, with regex name mapping.

I3. Authoring data ships in every runtime bundle.
- 36 components import their full contract only for `componentMarkers(name, version)`. This pulls in labels, variants and an eager `z.toJSONSchema`.
- `token-values.ts:1` imports the monolithic `values` (~70 KB minified together with `vars`). The export contains unused groups, e.g. `location-bar.welfareStampText`.
- Export grew 696→721 KB with no new page content.
- Fix: per-component `*.meta.ts` for markers, a lazy `jsonSchema`, and a small numeric token module.

I4. Node-side token-path validation is documented but not wired in.
- P3-R16 and the comments in `token-ref.ts:40,54`, `tokens/src/manifest.ts` and `Tag.tsx:18` claim `check:pages` checks paths, but `packages/page` never calls `isTokenOfKind`.
- The manifest has a regex with no enum.
- Fix: `.meta({tokenKind})` on token-path fields, validator walks block props, manifest emits an enum.

I5. No touch-target policy.
- 9 components expand to 44 (NoticeBar, Notification, Sheet, Tabs, SegmentedFilter, Input, TextArea, LocationBar, ImageViewer).
- CartButton (26/22/18 — the primary action on product cards), Stepper, QuantityControl, Switch and SelectButtonOption don't.
- The slop math is copy-pasted about 9×, with JS literals mirroring rendered sizes (`NoticeBar.tsx:78` `ACTION_HEIGHT_PX=28`, `LocationBar.tsx:28`, `Tabs.tsx:48` `spaceToPx('16')` standing in for a line-height). These slip past the zero-hardcode rule.
- Tests use `getBoundingClientRect`, which is blind to clipping and overlap.
- Fix: one token-driven CSS hit-area utility (or one helper with overlap caps), a written policy, and `elementFromPoint` probes.

I6. P1-R11 is violated by value controls.
- `Cell.tsx:82`: the switch is always controlled (`switchChecked=false`).
- `Cell.tsx:118` and `SelectButtonOption`: the radio always renders `<button role=radio>` and uses `onClick`, not `onPress`.
- So with no callback there are focusable no-op controls, and `ctx.handler()` returns undefined when an event is unbound.
- Fix: OptionalPressable semantics (non-interactive or `aria-disabled` without a callback) and rename to `onPress`.

I7. Test environments differ because of antd's global CSS.
- `DeviceProvider.tsx:3` imports the antd ESM entry, which sets `body{color;font-size:13px;font-family}`. docs, export and biz/blocks/page browser tests run with it; the ui shared file runs without it.
- The "Button flake" was the screenshot container's line-height, not the component.
- Fix: `styles.css` sets its own higher-specificity body typography from DS tokens (`:root body{…}`), and screenshot demos render in a flex container. Then retire component-standard rule 11.

I8. Screenshot lists are hand-maintained.
- `components.test.tsx:1177`, biz `demoSets` and blocks `blockDemoSets`.
- The comment at `components.test.tsx:1209` claims new contracts are auto-included; they aren't.
- Nothing asserts that every demo has a baseline.
- Fix: derive the list from contracts, or add a guard test.

## Minor (selected)
- Duplicated behaviour code:
  - 4 roving-tabindex implementations;
  - 3 copies of `wrapIndex` (`Tabs.tsx:40`, `TabBar.tsx:63`, `Menu.tsx:50`);
  - 3 focus-return-via-setTimeout copies (Dialog, Menu, ImageViewer);
  - 3 document-level Escape listeners with no overlay stack.

  Proposed shared hooks: `useRovingFocus`, `useOverlayFocus` and a stacked `useEscape`.
- Overlay accessibility:
  - ImageViewer has no focus trap or dialog role, and edits antd's DOM to remove `aria-hidden` (`ImageViewer.tsx:108`).
  - Sheet has no Escape or focus handling.
  - `Dialog.tsx:148-155` locks `document.body`, but the device frame scrolls in the template container (`templates/secondary/index.tsx:38`).
  - `Menu.tsx:174` uses mousedown only; pointerdown is better.
- Naming drift:
  - `onAddressClick`/`onMessageClick` should be `…Press`.
  - The badge count is called `CartButton.badge`, `NavBar.cartBadge` and `AddToCartBar.cartCount`, and is an object in TabBar items.
  - `CartButton state="disabled"` vs a `disabled` boolean elsewhere.
  - Hard-coded accessible names: "主导航" (TabBar), "更多操作" (Menu), and "减少/增加" with no item context (Stepper, QuantityControl).
- Stepper and QuantityControl use native `disabled` at their limits, so focus drops to body.
- Mock defaults hide missing data: `LocationBar.tsx:58` has a default address and station; Badge `text` defaults to "标签".
- On main, `componentMap` still maps 选项卡→`tab` and 商品图标签-单→`product-image-tag-single` (deprecated alias groups). The only fix and guard are on an unmerged peer branch.
- `badge.label-text-small` is a literal equal to `text.header.10`. `keyboard.key-text` is a literal `#000000`.
- Only 2 of 35 states carry props, and state props are never validated.
- The Icon gallery produces 680 lazy chunks; one would do.
- `build-lazy.test.ts` has a ~70-line header of budget-bump history.
- 11 process notes leak into `components.json` descriptions (e.g. "fix round 1（P3-R19）").
- No direct test that every icon has 4 sizes.
- TL_UNKNOWN relies on the unstable `__unstable__loadDesignSystem` with a caret range.
- `styles.css:25-27` doesn't scan `content/pages/*/drafts/**`.
- Swiper has no keyboard support or gesture test.
- The layered-image helper is duplicated in TabBar and LocationBar. `ICON_ASSET_KEYS` (`tab-bar.contract.ts:6`) duplicates `layers.ts`.

## Plan-level
- "Stable" mixes visual fidelity with API stability while all tokens are still provisional.
- The component standard had no cross-component API conventions.
- Bumping the budget per task normalised growth.

## Parked-item recommendations
- PARK-1: Solve it as part of I2 and I3:
  - a generated nav index;
  - per-component lazy globs keyed by `source`;
  - a structural check that the entry contains no `defineContract` or zod;
  - `*.meta.ts`.
- PARK-2: Add a SegmentedFilter state and demo for selected-sortable-default, e.g. `{key:'price', order:'default'}`.
- PARK-4: Resolve through the I5 policy. For Cell, wrap switch/radio rows in a `<label>`: the row is the click target, the control stays the only focusable element, and its name comes from the row text.

## Phase 4 readiness (prioritized)
1. API conventions (I1, I6, naming drift).
2. Docs and runtime weight (I2, I3).
3. Touch-target policy (I5), CartButton first.
4. Token-path validation and enums (I4).
5. Test infrastructure (I7, I8, `elementFromPoint`).
6. Shared roving-focus and overlay hooks.
7. A shared layered-image primitive.
8. A `componentMap` guard.
9. Status semantics.
