被验证的提交：`f3a1d66`

| 日志 | exit | 摘录 |
|---|---|---|
| g00-install.log | 0 |  |
| g01-tokens-build.log | 0 |  |
| g01b-tokens-build-diff.log | 0 | 只有时间戳变化：packages/tokens/dist/tokens-lite.json；只有时间戳变化：packages/tokens/dist/tokens.json |
| g02-typecheck.log | 0 |  |
| g02b-manifest-before-test.log | 0 | tokens.json（822 个设计变量）、components.json（49 个组件）、blocks.json（37 个楼层/骨架）、pages.json（7 个页面） |
| g03-test.log | 0 |  |
| g04-lint-tokens.log | 0 | 检查了 496 个文件，没有发现写死的数值。 |
| g05-check-pages.log | 0 | 检查了 7 个页面，没有发现问题。 |
| g06-manifest.log | 0 | tokens.json（822 个设计变量）、components.json（49 个组件）、blocks.json（37 个楼层/骨架）、pages.json（7 个页面） |
| g07-export-pd.log | 0 | product-detail.html 969 KB（预算 2253 KB） |
| g08-export-all.log | 0 | cart.html 840 KB、category.html 1526 KB、checkout.html 792 KB、home.html 2131 KB、order-detail.html 804 KB、product-detail.html 969 KB、profile.html 669 KB（预算 2253 KB） |
| g09-docs-build.log | 0 | ✓ built in 2.40s |
| g10-governance-check-p0.log | 1 | 1 条待确认；2 条代为决定待追认 |
| g10-governance-check-p1.log | 1 | 3 条待确认 |
| g10-governance-check-p2.log | 1 | 5 条待确认；19 条代为决定待追认 |
| g10-governance-check-p3.log | 1 | 6 条待确认 |
| g10-governance-check-p4.log | 0 | 没有待确认项 |
| g10-governance-check-p5.log | 0 | 没有待确认项 |
| g11-tokens-coverage.log | 0 | 总体覆盖率 99.5%（1810/1819 次） |
| g11b-coverage-diff.log | 0 | 只有时间戳变化：governance/census/2026-09-26-proxy-5/coverage.json；只有时间戳变化：governance/census/2026-09-26-proxy-5/coverage.md；只有时间戳变化：packages/tokens/dist/tokens-lite.json；只有时间戳变化：packages/tokens/dist/tokens.json |
| g12-git-status.log | 0 | git status --short 为空 |
| g12b-failure-screenshots.log | 0 | 没有失败截图 |

各包测试数（g03-test.log，`pnpm -r --no-bail run test`）：

| 包 | 测试文件（通过 / 失败 / 合计） | 用例（通过 / 失败 / 跳过 / 合计） |
|---|---|---|
| packages/tokens | 4 / 0 / 4 | 133 / 0 / 0 / 133 |
| tools/governance | 7 / 0 / 7 | 95 / 0 / 0 / 95 |
| tools/token-lint | 6 / 0 / 6 | 124 / 0 / 0 / 124 |
| packages/ui | 47 / 0 / 47 | 1639 / 0 / 0 / 1639 |
| tools/figma | 22 / 0 / 22 | 379 / 0 / 0 / 379 |
| packages/biz | 16 / 0 / 16 | 372 / 0 / 0 / 372 |
| packages/blocks | 14 / 0 / 14 | 853 / 0 / 0 / 853 |
| tools/structure | 5 / 0 / 5 | 1260 / 0 / 0 / 1260 |
| packages/page | 19 / 0 / 19 | 350 / 0 / 0 / 350 |
| apps/export | 6 / 0 / 6 | 75 / 0 / 0 / 75 |
| apps/docs | 48 / 0 / 48 | 1074 / 0 / 0 / 1074 |
| **合计（11 个包）** | **194 / 0 / 194** | **6354 / 0 / 0 / 6354** |
