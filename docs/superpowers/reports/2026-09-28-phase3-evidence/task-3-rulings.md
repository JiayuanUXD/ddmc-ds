# Task 3 — controller rulings carried in the dispatch (binding additions to task-3-brief.md)

1. "Generates styles" is judged via Tailwind's design system loaded with the theme entry `@ddmc-ds/ui/styles.css` (lead: `@tailwindcss/node` `__unstable__loadDesignSystem(css,{base})` + `candidatesToCss` → null means none; fallback `compile(...).build([c])`). Add the package as a token-lint devDependency at the repo's tailwindcss major/minor. Load once per lint run.
2. Known non-Tailwind classes: class selectors defined in the project's own CSS (`packages/*/src/**/*.css`, `apps/*/src/**/*.css`); third-party prefixes only when genuinely used (e.g. antd `adm-`), each listed in token-lint config with a Chinese reason. No other blanket exemptions, no per-file ignores.
3. Static string literals and the static parts of template literals: check only tokens fully bounded by whitespace or string edges; tokens touching `${}` are skipped. Variants, `!` and `/` modifiers are passed whole to Tailwind.
4. Real typos are fixed. A changed baseline is regenerated alone, inspected, and listed with its reason. Unclear cases are reported as concerns.
5. The message is Chinese, TL_-style, with file, line and class name; close-match suggestions are optional.
Plus the Context section: one component-name derivation from contract `source`, importable by manifest and export without breaking the dependency direction; the three regex/directory indexes are removed.
