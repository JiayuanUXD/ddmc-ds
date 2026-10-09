# 主会话裁定后的小修复（2026-10-09）

裁定：
1. `button.danger-gradient-bg` 恢复：普查渐变 `#FF3133→#EC1212@90` 不改靠「出处证据不足」例外覆盖（例外数回到 41），按「只为覆盖率保留」写进 Button 的 rules.md；
2. `product-card.image-tag-right-gap` 恢复：间距 69 不再巧合地归到语义无关的 `product-card.new-user-content-height`，写进 ProductCard 的 rules.md；
3. 根 README「896 个设计变量」改成按现状重新数的数字并写明数法。

做法与证据：
- 先 RED：`tools/figma/test/coverage.test.ts` 新增「真实仓库数据：最新代理普查里只靠组件值精确命中的两个取值仍归属原变量」两条（把 `2026-09-26-proxy-5` 的 values.json、
  sources.json 复制到临时目录，用真实 tokens.json/例外/componentMap 跑 `runCoverage`，不碰提交的 coverage.json）——`red-coverage-attribution.log`：渐变那条是 exception、例外 42，两条都失败。
- 恢复：`button.json` 直接取 `ba31ee2` 的版本（与删除前逐字相同）；`product-card.json` 取 `ba31ee2` 的版本再用 `../scripts/remove-component-tokens.mjs` 只删 `image-badge-text-dark`。
- `pnpm tokens:build`（`tokens-build.log`）、`pnpm tokens:coverage`（`tokens-coverage.log`，1810/1819；与基线比只有 #333333 的命中列表少了已删的一条：`coverage-diff-vs-baseline.txt`）、
  `pnpm manifest`（908 个设计变量）→ `green-coverage-attribution.log`（tools/figma 92 条全过）。
- 恢复后 `component-token-visibility.test.ts` 先失败（`red-visibility.log`：这两条在任何组件页上都看不到），在 Button、ProductCard 的 rules.md 补行后通过（`green-visibility.log`）。
- 治理只经 CLI：`pnpm governance check --phase 1` 报 tokens.provisional 漂移（`before-seed-check-p1.log`）→ `pnpm governance seed --phase 1`（`seed-p1.log`，暂定变量 818→820）→
  `check --phase 0..5` 无漂移、阶段 4、5 没有待确认项（`after-seed-check-p*.log`）。
- 根 README：设计变量 908 个，数法是 `packages/tokens/dist/tokens.json` 里 `tokens` 数组的条目总数（组件值 469、语义 215、原始 138、app 86）；`388aee8` 当时 896 个是同一数法。
- 复跑门禁：见 `gates/`（提交后在干净工作区跑）。
