# 评审后修复（2026-10-09，评审结论 Needs fixes，主会话裁定）

1. **Important 1**：按主会话对 `button.danger-gradient-bg`、`product-card.image-tag-right-gap` 的同一裁定，恢复 `product-card.image-badge-text-dark`。
   它是「商品图-三」图片角标两段文字的颜色；删掉后覆盖率不变，但 #333333 的主归属会变成语义无关的缺货胶囊底色 `product-card.out-of-stock-dark-bg`。
   初版证据与验收记录说它「不影响归属」，这个说法不对，已改正（`../deletion/deleted-tokens.txt`、`../review/review-table.md` 第 14 行与合计、验收记录 §11）。
   - 先 RED：`tools/figma/test/coverage.test.ts` 加「#333333 主归属是 product-card.image-badge-text-dark」（`red-coverage-text-dark.log`，只有这一条失败）。
   - 恢复：`product-card.json` 取 `ba31ee2` 的版本（与删除前逐字相同）；`pnpm tokens:build`、`pnpm tokens:coverage`（1810/1819；与删页前**逐个取值完全相同**，`coverage-diff-vs-baseline.txt` 只有两行表头）、
     `pnpm manifest`（909 个设计变量）→ tools/figma 93 条全过（`green-coverage.log`）。
   - 恢复后 visibility 测试先失败（`red-visibility.log`），ProductCard 的 rules.md 表格补一行后通过（`green-visibility.log`）。
   - 治理只经 CLI：`check --phase 1` 报漂移 → `pnpm governance seed --phase 1`（暂定变量 820→821）→ `check --phase 0..5` 无漂移，阶段 4、5 无待确认项。
   - 根 README：909 个（组件值 470、语义 215、原始 138、app 86）。
2. **Minor 1**：tools/figma 第二条裁定用例去掉 1810/1819、41、29 的字面量，改成与提交的 `governance/census/2026-09-26-proxy-5/coverage.json` 比对（total、byCategory、byTier，以及每个取值的
   group/key/count/status/tokens）；第一条（两个取值的精确归属）保留，另加 #333333 的那条。
3. **Minor 2**：`apps/docs/src/data/token-categories.ts` 的过时注释（跳转在 App.tsx）改成在 `TokensPage.tsx` 的 `RETIRED_CATEGORY_REDIRECTS`。
4. **Minor 3**：`TokensPage.tsx` 的类别中文名表与跳转表改用 `Object.hasOwn` 查（`ownEntry`）；同类旧写法 `PreviewComponent.tsx` 的 `allDemos[name]`（查询参数）一并改。
   先 RED（`red-prototype-keys.log`）：`/tokens/constructor`、`/tokens/toString`、`/tokens/hasOwnProperty` 等不到「设计变量 · 未知类别」与未找到提示（15 秒超时）；
   预览 `name=constructor`、`name=toString` 抛错、没有「未找到示例。」。改后通过（`green-prototype-keys.log`，含原有「栏目入口地址」几条）。失败截图已删。
5. **Minor 5**：`apps/docs/README.md`、`packages/tokens/README.md` 补「间接使用的设计变量」一节的说明与两节表格的写法。
6. Minor 4、6 按裁定不做。

复跑门禁：`gates/`（提交后在干净工作区跑）。
