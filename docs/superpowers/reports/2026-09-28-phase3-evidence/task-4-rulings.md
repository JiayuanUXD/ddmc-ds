# Task 4 — controller rulings (binding additions to task-4-brief.md)

1. Revoking exceptions is conditional on evidence. First recompute coverage with the widened attribution (spacing/radius/opacity/gradient + completed componentMap). Revoke `exception.component-scoped-values-outside-category-matching` / `exception.insufficient-attribution-evidence` only if the recomputed result shows no value still relying on it. Use `pnpm governance resolve <id> --status rejected --by 主会话（代为决定） --note "<中文依据：前后数字>"`, with `--phase` set to the phase whose file holds the decision (check `governance/decisions/`). If some values still rely on an exception, keep it, and in the report list the residual values and why attribution cannot cover them. Never edit governance JSON by hand; use the CLI. Report before/after coverage (overall, and per category and tier) in the report.
2. Census directory: coverage must be recomputed against the existing newest proxy census (`governance/census/2026-09-26-proxy-5`) unless the change requires re-running the census adapter. If you must re-run `pnpm census proxy`, a new `-proxy-N` directory is created. That is fine; keep earlier ones, because decisions reference them. Say which one you used and why.
3. plannedComponent: `$extensions["com.ddmc"].plannedComponent = { name, phase }`.
   - `name` is the English PascalCase component name the future contract will use (e.g. `CartButton`, `Tabs` for `tab.*` — check the phase 3 spec §2 table for the names).
   - `phase` is an integer.
   - Add it to every pre-registered (not-yet-implemented-component) token group: the seven phase-3 groups (`cart-button`, `dialog`, `frenzy-price-tag`, `location-bar`, `notice-bar`, `product-image-tag-single`, `tab`), plus any other pre-registered groups you find.
   - The tokens build validates the shape and fails with a Chinese error on a malformed value.
   - The tokens manifest exposes `plannedComponent`.
   - The docs 组件值 page reads the field. Delete the description-text parsing, but keep the Chinese description text itself (human-readable, just no longer machine-parsed).
   - `pnpm tokens:build`, then commit `dist/`. The dist freshness test must pass.
4. Browser-safe shared modules: the pure modules the docs site reuses from `tools/figma` (coverage types, census-directory selection, color parsing if the docs needs it) must not import `node:*` or fs/path, directly or transitively.
   - Expose them through an explicit package.json `exports` subpath.
   - Add a test that fails if that subpath's module graph pulls in `node:` or `fs`. A static import scan is fine.
   - Keep the dependency direction legal (`tools/structure` rules).
   - Delete the docs' copied types and selection logic.
5. Docs icon bundle:
   - The Icon component's public API and rendering stay synchronous. No flash, no async icon loading in components, and no screenshot baseline changes.
   - `apps/export`'s icon-subset plugin keeps working unchanged: `pnpm export product-detail` gives the same icon count and a size within ±1 KB.
   - The Icon docs page may load the full icon set as a separate lazy chunk (e.g. registering the full set into the Icon registry at runtime before rendering the gallery).
   - Other pages bundle only the icons their demos use.
   - Report before/after sizes of the entry chunk, the shared chunk(s) and the Icon page chunk from `pnpm docs:build` output.
   - If this needs a new Icon API (e.g. a registry extension), it must be internal or docs-only: documented in the Icon rules.md as not for page code, or kept out of the public index. Say which.
6. Merged color parsing (`tools/figma/src/color.ts`) must keep the census/coverage/compare-figma outputs identical. Prove it by re-running coverage before and after the merge step, or by unit-testing the merged parser against the previous three parsers' behaviour on shared cases, including edge cases each old parser handled.
