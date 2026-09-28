# Task 4 — fix round 1 brief (controller)

Task 4 (commits 777fb96..f1e72f3) passed review. Its full report is `task-4-report.md` and its rulings are in `task-4-rulings.md`. Three follow-ups remain.

## 1. Icon gallery (ruling P3-R7): docs-only
Spec §4 says "Icon 组件页按需加载全部图标". Task 4 built the lazy full-set infrastructure:
- `@ddmc-ds/ui/icon-registry` with `registerIconSvgs`;
- `@ddmc-ds/ui/icon-registry-all` with `all-svgs-lazy.ts`;
- `useLoadFullIconSetForIconPreview` in `apps/docs/src/preview/PreviewComponent.tsx`.

Nothing displays the full set yet. Add a gallery of all icons to the Icon component page. The requirements:
- **Docs-only.** It is not a ui demo, so it adds no ui screenshot baseline, and it lives under `apps/docs/src`.
- **Placement.** Choose the main component page (`ComponentPage.tsx`, which is wider) or the preview iframe, and say why. Only the Icon page may request the full-set chunks. Other pages must keep downloading only the subset; verify this with the `pnpm docs:build` output and by reasoning about the dynamic import boundary.
- **Content.**
  - Every icon name, each rendered at every size it exists in (12/16/24/32), with the name as a label.
  - A search input that filters by name, with a Chinese placeholder and an empty-state text when nothing matches.
  - A count ("共 N 个图标").
  - A loading state until the full set is registered.
- **Layout and styling.** Use existing Tailwind utilities and tokens only; `pnpm lint:tokens` (including TL_UNKNOWN) must pass. The layout must work at the docs site's normal widths.
- **Rendering.** Icon's synchronous render stays untouched. The gallery awaits registration and then renders.
- **Test.** Add one: a docs node or browser test in the same style as the existing `apps/docs/test` suites.
  - It must show that the gallery renders all `ICON_NAMES` once the full set is registered.
  - It must show that the filter narrows the list.
  - PreviewComponent.tsx's header describes a `@vitest/mocker` + React.lazy navigation issue. If that bites, test the gallery component directly with the full set registered, rather than through page navigation.

## 2. Docs zero-missing-icon safety net (review Important #1)
`apps/export` asserts zero `[data-ddmc-icon-missing]` across rendered states (`apps/export/test/export.test.ts`). Docs has no equivalent. The docs subset scanner (`apps/docs/scripts/icon-subset.ts`, `collectDocsIconNames`) is static, so a dynamically built icon name would silently render the missing placeholder. Add a test that:
- renders every demo the docs site shows (all ui, biz and blocks demos, and templates; use the same aggregation the docs uses, e.g. `apps/docs/src/data/demos.ts`) plus any page previews the docs renders from `content/`;
- does this with the real docs icon subset in effect: either the `docsIconSubsetPlugin` active in that test's Vite pipeline, or a registry restricted to exactly `collectDocsIconNames()`;
- asserts zero `data-ddmc-icon-missing` in the output.

It must not be vacuous. Include a counter-proof, such as rendering with one known-used icon removed from the subset and expecting the marker to appear.

## 3. Out-of-range rgb regression test (review Minor #1)
`compare-figma.ts`'s `parseColor` rejects out-of-range channels on top of `parseColorToken`, but no test covers `rgb(300,0,0)`. Add that case, and one for a negative or over-1 alpha if the parser handles alpha range, to the relevant test file.

## Constraints
- Everything in `global-constraints.md` applies.
- TDD: tests first, then run them red, then implement.
- Before committing, run the full set: `pnpm -r run typecheck`, `pnpm -r run test`, `pnpm lint:tokens`, `pnpm docs:build` (report the Icon-page chunk versus the shared chunk sizes), and `pnpm export product-detail` (must be unchanged: 12 icons, 696 KB).
- Commits: Chinese messages, no trailers, only `git add` specific paths. No stash and no `timeout`.
- Append a "Fix round 1" section to `task-4-report.md` covering what changed, the TDD evidence, the commands with their output, and the chunk sizes.
