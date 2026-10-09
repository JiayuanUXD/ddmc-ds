# 门禁汇总（提交 6e36eb3，2026-10-09 11:14–11:17）

执行：`bash docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/p1-gates.sh <工作树> <日志目录>`（g00–g12b），之后补跑 g13–g15。
环境见 `arch.txt`（arm64 原生 shell，node v24.14.0，pnpm 11.7.0）；不用 timeout 包装，不运行 playwright install，依次执行。

| 门禁 | 命令 | 结果 |
|---|---|---|
| g00 | `pnpm install --frozen-lockfile` | exit 0 |
| g01 / g01b | `pnpm tokens:build`；产物与提交的 dist 只差 `generatedAt` | exit 0 / exit 0 |
| g02 | `pnpm -r run typecheck` | exit 0 |
| g02b | `pnpm manifest`（测试前） | exit 0 |
| g03 | `pnpm -r --no-bail run test` | exit 0；223 个测试文件、7,294 条用例全部通过（docs 54/1231、page 30/462、ui 48/1677、blocks 21/1167、biz 16/373、structure 5/1360、figma 23/401、tokens 6/317、token-lint 6/125、governance 7/100、export 7/81） |
| g04 | `pnpm lint:tokens` | exit 0；532 个文件没有写死的数值 |
| g05 | `pnpm check:pages` | exit 0；7 个页面没有问题 |
| g06 | `pnpm manifest` | exit 0；906 个设计变量、49 个组件、46 个楼层/骨架、7 个页面 |
| g07 / g08 | `pnpm export product-detail`；`pnpm export` | exit 0；7 页全部 ≤ 2253 KB（最大 home 2213 KB） |
| g09 | `pnpm docs:build` | exit 0；首屏入口 307,653 字节（`g14-first-screen.txt`），删页前 307,694（`../first-screen/`），预算 `ENTRY_BUDGET_BYTES` 600,000 未改 |
| g10 | `pnpm governance check --phase 0..5` | 阶段 0–3 有待确认项（exit 1，正常）；阶段 4、5 没有待确认项（exit 0）；6 份日志都没有「漂移」「尚未写入」 |
| g11 / g11b | `pnpm tokens:coverage`；普查目录的 coverage.json/md 与提交的只差时间戳 | 99.5%（1810/1819）/ exit 0 |
| g12 / g12b | 还原只差时间戳的文件后 `git status --short` 为空；没有失败截图 | exit 0 / exit 0 |
| g13 | `node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs` | exit 0；422 行：PASS 404、MANUAL 18、FAIL 0（与基线相同，删掉的变量对照表都没有引用） |
| g15 | `tools/governance/test/repo-drift.test.ts` | 7 条通过（g03 里也跑过） |

`run-993a3fa/run.out`：把跳转挪进 TokensPage 之前（提交 993a3fa）跑过的同一套 g00–g12b，结果同样全部合格；那次发现首屏入口比删页前多 74 字节，才有提交 6e36eb3。
