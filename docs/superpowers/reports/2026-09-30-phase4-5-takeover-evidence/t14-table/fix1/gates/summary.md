被验证的提交：`08b1544`

| 日志 | exit | 摘录 |
|---|---|---|
| g00-install.log | 0 |  |
| g01-tokens-build.log | 0 |  |
| g01b-tokens-build-diff.log | 0 | 只有时间戳变化：packages/tokens/dist/tokens-lite.json；只有时间戳变化：packages/tokens/dist/tokens.json |
| g02-typecheck.log | 0 |  |
| g02b-manifest-before-test.log | 0 | tokens.json（883 个设计变量）、components.json（49 个组件）、blocks.json（46 个楼层/骨架）、pages.json（7 个页面） |
| g03-test.log | 0 |  |
| g04-lint-tokens.log | 0 | 检查了 520 个文件，没有发现写死的数值。 |
| g05-check-pages.log | 0 | 检查了 7 个页面，没有发现问题。 |
| g06-manifest.log | 0 | tokens.json（883 个设计变量）、components.json（49 个组件）、blocks.json（46 个楼层/骨架）、pages.json（7 个页面） |
| g07-export-pd.log | 0 | product-detail.html 1106 KB（预算 2253 KB） |
| g08-export-all.log | 0 | cart.html 857 KB、category.html 1535 KB、checkout.html 611 KB、home.html 2210 KB、order-detail.html 896 KB、product-detail.html 1106 KB、profile.html 1044 KB（预算 2253 KB） |
| g09-docs-build.log | 0 | ✓ built in 2.33s |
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
| g13-verify-table.log | 0 |  |

各包测试数（g03-test.log，`pnpm -r --no-bail run test`）：

| 包 | 测试文件（通过 / 失败 / 合计） | 用例（通过 / 失败 / 跳过 / 合计） |
|---|---|---|
| packages/tokens | 5 / 0 / 5 | 241 / 0 / 0 / 241 |
| tools/governance | 7 / 0 / 7 | 99 / 0 / 0 / 99 |
| tools/token-lint | 6 / 0 / 6 | 124 / 0 / 0 / 124 |
| packages/ui | 47 / 0 / 47 | 1667 / 0 / 0 / 1667 |
| tools/figma | 23 / 0 / 23 | 401 / 0 / 0 / 401 |
| packages/biz | 16 / 0 / 16 | 372 / 0 / 0 / 372 |
| packages/blocks | 20 / 0 / 20 | 1110 / 0 / 0 / 1110 |
| tools/structure | 5 / 0 / 5 | 1342 / 0 / 0 / 1342 |
| packages/page | 28 / 0 / 28 | 423 / 0 / 0 / 423 |
| apps/export | 6 / 0 / 6 | 75 / 0 / 0 / 75 |
| apps/docs | 48 / 0 / 48 | 1094 / 0 / 0 / 1094 |
| **合计（11 个包）** | **211 / 0 / 211** | **6948 / 0 / 0 / 6948** |
