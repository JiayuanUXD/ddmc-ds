被验证的提交：`171f5ad`

| 日志 | exit | 摘录 |
|---|---|---|
| g00-install.log | 0 |  |
| g01-tokens-build.log | 0 |  |
| g01b-tokens-build-diff.log | 0 | 只有时间戳变化：packages/tokens/dist/tokens-lite.json；只有时间戳变化：packages/tokens/dist/tokens.json |
| g02-typecheck.log | 0 |  |
| g02b-manifest-before-test.log | 0 | tokens.json（853 个设计变量）、components.json（49 个组件）、blocks.json（39 个楼层/骨架）、pages.json（7 个页面） |
| g03-test.log | 0 |  |
| g04-lint-tokens.log | 0 | 检查了 503 个文件，没有发现写死的数值。 |
| g05-check-pages.log | 0 | 检查了 7 个页面，没有发现问题。 |
| g06-manifest.log | 0 | tokens.json（853 个设计变量）、components.json（49 个组件）、blocks.json（39 个楼层/骨架）、pages.json（7 个页面） |
| g07-export-pd.log | 0 | product-detail.html 1096 KB（预算 2253 KB） |
| g08-export-all.log | 0 | cart.html 853 KB、category.html 1532 KB、checkout.html 795 KB、home.html 2206 KB、order-detail.html 807 KB、product-detail.html 1096 KB、profile.html 1040 KB（预算 2253 KB） |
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
| packages/tokens | 5 / 0 / 5 | 173 / 0 / 0 / 173 |
| tools/governance | 7 / 0 / 7 | 95 / 0 / 0 / 95 |
| tools/token-lint | 6 / 0 / 6 | 124 / 0 / 0 / 124 |
| packages/ui | 47 / 0 / 47 | 1642 / 0 / 0 / 1642 |
| tools/figma | 23 / 0 / 23 | 401 / 0 / 0 / 401 |
| packages/biz | 16 / 0 / 16 | 372 / 0 / 0 / 372 |
| packages/blocks | 17 / 0 / 17 | 930 / 0 / 0 / 930 |
| tools/structure | 5 / 0 / 5 | 1280 / 0 / 0 / 1280 |
| packages/page | 26 / 0 / 26 | 397 / 0 / 0 / 397 |
| apps/export | 6 / 0 / 6 | 75 / 0 / 0 / 75 |
| apps/docs | 48 / 0 / 48 | 1078 / 0 / 0 / 1078 |
| **合计（11 个包）** | **206 / 0 / 206** | **6567 / 0 / 0 / 6567** |
