# Task 8 — fix round 2 brief (controller)

Fix round 1 (35dbc32..cb06c6a) moved token-path existence and `$type` validation out of the runtime. The only remaining check is `isTokenOfKind` in `packages/ui/test/tag.test.tsx`, which covers only Tag's own variants and demos. The gap: `TagTone.bg/border/text` and `gradient` are plain `string` (`packages/ui/src/tag/Tag.tsx:14-18`). So a mistyped or wrong-type token path in block code (e.g. PromoBar's Tag calls) or any future TSX usage compiles, passes the tests, and silently renders `var(--typo)`, which shows nothing. Page JSON never reaches Tag directly, because blocks own the Tag usage. That makes compile-time typing the right net: zero runtime cost, and it covers every real call site.

**Ruling P3-R17: typed token paths.**
1. The tokens build (`packages/tokens/scripts/build.ts`) emits string-literal union types of token paths by `$type`. At least:
   - `ColorTokenPath`: every `$type: "color"` path;
   - `GradientTokenPath`: every `$type: "gradient"` path.

   A generic `TokenPathOf<'color' | 'gradient' | ...>` is fine if it stays simple. Emit them into `dist/index.d.ts`, or a dedicated d.ts re-exported from the package's main types, and export them from `@ddmc-ds/tokens`. Deprecated paths stay in the unions: they remain valid during the transition, and TL_DEPRECATED warns about them. The dist freshness test must cover the new output.
2. Type `TagTone.bg/border/text` as `ColorTokenPath` and `gradient` as `GradientTokenPath`, both in `Tag.tsx` and in whatever `resolveTokenVar` exposes, if it is typed per kind. All existing call sites must type-check: PromoBar, the Tag demos, and anything else (grep `tone=`, `gradient=`).
3. Add a type-level test that runs under `pnpm -r run typecheck`. Put it in a file inside the package's tsconfig `include`. Use `// @ts-expect-error` for:
   - a bogus path in `tone.bg`;
   - a gradient path in `tone.text`;
   - a color path in `gradient`.
4. The contract (zod) stays syntactic for JSON, as ruled in P3-R16. Say this in `tag/rules.md`: typing guards TSX call sites, and the node-side `isTokenOfKind` guards demos and variants.

**Constraints.**
- `global-constraints.md` applies.
- Use TDD: write the type test first and watch `pnpm typecheck` fail, then implement.
- Before committing, run `pnpm -r run typecheck`, `pnpm -r run test`, `pnpm lint:tokens`, `pnpm tokens:build` (dist fresh), `pnpm docs:build`, and `pnpm export product-detail` (size unchanged; types are erased).
- Commits: Chinese messages, no trailers, `git add` of specific paths only.
- Append a "Fix round 2" section to `task-8-report.md`.
