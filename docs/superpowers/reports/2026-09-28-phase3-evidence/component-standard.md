# Component task standard — binding for every component task (Tasks 5–13)

This file supplements each task brief. Where a brief is silent, this applies; where it conflicts with the brief, report the conflict.

1. **Files.** Each component (ui or biz) is `packages/ui/src/<kebab>/` (or `packages/biz/src/<kebab>/`) containing `<Name>.tsx`, `<kebab>.contract.ts`, `<kebab>.meta.ts`, `<kebab>.demos.tsx`, `rules.md` and `index.ts`. Add `<kebab>.css` only for antd wrappers, with compound selectors inside the wrapper scope (see `sheet.css`, `toast.css`). Register each component in `packages/ui/src/contracts.ts` (the node-safe entry) and `src/index.ts`. The structure test enforces the file set.
   - **`<kebab>.meta.ts` (Track F, `final-review.md` I3, required — not merely accepted).** Exports one small `const <name>Meta = { name: 'PascalName', version: 'x.y.z' } as const`, zero other imports beyond nothing (no zod, no `defineContract`). `<kebab>.contract.ts` imports it and spreads `...xxxMeta` as the first properties of its `defineContract({...})` call, so the two files can never drift. `<Name>.tsx` imports `xxxMeta` (not the contract) for `componentMarkers(xxxMeta)` — the component's own render path must never import its sibling `<kebab>.contract.ts`, because that file's `z.object({...})` props schema (labels, descriptions, variants, states, callbacks, `jsonSchema`) is authoring data that only the docs site and manifest tooling need, and must not ride along in every runtime bundle that renders the component. `tools/structure/src/file-set.ts`'s `checkFileSet('component', …)` requires the file; `checkNoContractImportInComponent` fails if `<Name>.tsx` imports `<kebab>.contract.js`. Blocks (`packages/blocks`) are exempt — their `index.tsx` legitimately needs the full `defineBlock`/`defineTemplate` definition (render, checks) and never calls `componentMarkers`.
2. **Contract v2** (B2 in shared-interfaces.md):
   - `source: 'packages/ui/src/<kebab>'` and `status: 'draft'`. Task 14 does the stable/draft pass using the evidence from rule 5.
   - `props` holds data props only, each with `.meta({ label })`, nested included.
   - `callbacks[].name` is the real TS prop name. `label` is a short Chinese display name; `description` explains when the callback fires and what the payload means.
   - `states` are objects, and each state needs a demo with the same name (catalog test).
   - Variants follow ddds.
   - `figma` is optional; set it only when the ddds source names the node.
3. **Visual source.** Use ddds `~/App/ddds/src/components/<中文名>/`, which is read-only; its tsx and rules.md are 1:1 with Figma design context. Rewrite the component in the new conventions (English identifiers, tokens, contract); don't copy Chinese identifiers. Write `rules.md` in the format of `packages/ui/src/button/rules.md`, using ddds's rules.md as material: English API names, Chinese prose.
4. **Values and tokens.**
   - Zero hard-coded values.
   - A value that's missing becomes a component token in `packages/tokens/src/component/<kebab>.json`, with a Chinese label and description and `provisional: true`. Then run `pnpm tokens:build` and commit `dist/`.
   - Pre-registered groups (`cart-button`, `dialog`, `frenzy-price-tag`, `location-bar`, `notice-bar`, `product-image-tag-single`, `tab`) are used as they are. If a name doesn't fit the final contract, rename it through the deprecation flow (mark it deprecated, then `pnpm tokens:migrate`), never directly.
   - When the component lands, remove `$extensions["com.ddmc"].plannedComponent` from its group in the same commit, because the group is no longer planned. `provisional` stays.
5. **ddds comparison evidence**, which Task 14 needs. In the task report, give a table per component with the columns: property (size, padding, radius, font size/weight/line-height, colors, per variant/state) → ddds value (file:line) → new token → resolved value → match. Explain every deviation.
6. **Interaction.**
   - Use ui's `Pressable`/`OptionalPressable` or a semantically correct native element. No fake buttons (P1-R11).
   - Every interactive component gets browser tests in `packages/ui/test/browser/` covering: pointer click; keyboard (Enter/Space for press targets, arrow keys where the pattern calls for it, such as tabs or a segmented filter); disabled means no callback.
   - Value-holding components (Switch, Stepper, QuantityControl, SelectButton, Tabs, SegmentedFilter, Input, TextArea) support controlled `value` + `onChange` and uncontrolled `defaultValue`.
   - Use ARIA roles and states per the WAI-ARIA pattern: `role="switch"` + `aria-checked`, `tablist`/`tab` + `aria-selected`, `radiogroup`/`radio` for SelectButton groups, and a count in the Badge accessible name. Accessible names are Chinese.
7. **Screenshots.**
   - Every demo gets a 1:1 baseline automatically (375×812). Open each new baseline PNG and check it.
   - Existing baselines don't change unless the change is intended. List every changed baseline with the reason; for example, a component adopting Badge should be pixel-identical, and if it isn't, explain why.
8. **Docs.** Component pages come from contracts and demos. Verify `pnpm docs:build` and that the new pages render.
9. **Before commit**, run:
   - `pnpm -r run typecheck`
   - `pnpm -r run test`
   - `pnpm lint:tokens`, which includes TL_UNKNOWN: only real Tailwind or project classes
   - `pnpm check:pages`
   - `pnpm manifest`
   - `pnpm export product-detail`
   - `pnpm docs:build`
10. **Commits.**
    - Chinese messages with no attribution or trailer lines.
    - `git add` specific paths only.
    - No `git stash`, no `timeout` wrapper, no `playwright install`.
    - `~/App/ddds` is read-only.
    - `git status` must be clean at the end.
11. **antd wrapper test isolation — retired (Track E, phase-3 fix wave).** Originally: browser tests for antd-mobile wrappers go in their own test files, never in `packages/ui/test/browser/components.test.tsx`, because antd's ESM entry injects global body CSS that makes unrelated screenshots in the same file flaky (Task 13b finding).
    Track E (`final-review.md` I7) closed the root cause: `packages/ui/src/styles.css` now declares `:root body { font: var(--text-standard-14); color: var(--color-text-primary) }`, a higher-specificity rule than antd's bare `body {...}`, so the rendered body typography converges to the same DS token values whether or not antd's global CSS has loaded in that page context. A new antd-mobile wrapper component is **no longer required** to live in a separate test file — separate files are allowed but not mandated; choose based on readability/separation of concerns. The existing separate files (`swiper.test.tsx`, `infinite-scroll.test.tsx`, `overlays.test.tsx`, covering Swiper/InfiniteScroll/Sheet/Toast/Dialog/Menu/ImageViewer) are kept as-is — migrating them back into `components.test.tsx` is out of Track E's scope. See `packages/ui/README.md` section 「浏览器测试约定」.
