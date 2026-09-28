# Task 5 — controller rulings (binding additions to task-5-brief.md and component-standard.md)

1. **Adopting Badge in hosts.** NavBar (`packages/ui/src/nav-bar/`) and AddToCartBar (`packages/biz/src/add-to-cart-bar/`) each have their own badge markup and tokens. Replace both with `<Badge>` and delete their badge markup.
   - Aim for pixel-identical host baselines.
   - If the host's existing badge differs from ddds 徽标, check how ddds's own 标题栏 and 加购栏 draw their badge (read their imports and styles in `~/App/ddds/src/components/`):
     - If ddds hosts use the 徽标 component, Badge's look governs and a host baseline change is intended; list it.
     - If ddds hosts draw their own badge, use the Badge size/variant that reproduces it. If none does and ddds 徽标 has no such variant, keep the host look through Badge props that map to existing Badge variants, and report the residual deviation as a concern. Never silently change a visual.
2. **Host tokens that fall out of use.** Host-specific badge tokens (e.g. in `nav-bar.json`, `add-to-cart-bar.json`) that are no longer referenced once Badge takes over go through the deprecation flow; don't delete them.
   - Mark each deprecated with the replacing `badge.*` token.
   - Run `pnpm tokens:build` and commit `dist/`.
   - If a host token is still used elsewhere, keep it.
   - Report which tokens were deprecated and which new `badge.*` tokens were added.
3. **CartButton.**
   - Variants follow ddds 购物车按钮, including a night/"黑夜" variant if ddds has one; the pre-registered `cart-button.night-overlay` exists for it.
   - Remove `plannedComponent` from `cart-button.json` in the same commit. Don't add `plannedComponent` to the new `badge` group.
   - It's an icon-only button, so the accessible name is Chinese (e.g. "加入购物车"), overridable via a prop if ddds's rules imply different contexts.
4. **Badge semantics.**
   - A count badge's accessible name includes the number; "99+" gets a sensible Chinese reading.
   - The dot type needs an accessible name only when it conveys information; otherwise it is `aria-hidden`.
   - The badge doesn't steal focus: it isn't interactive.
   - `max` defaults to 99.
   - A count of 0 hides the badge unless a `showZero`-style prop exists in ddds (follow ddds).
