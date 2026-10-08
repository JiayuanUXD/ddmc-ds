# T12 P1 门禁汇总（干净检出）

被验证的提交：`5307ccd`（`commit.txt`；P2：本工作树 bundle → scratchpad 克隆，跑完已删除）。arm64 原生 shell。

| 门禁 | 结果 |
|---|---|
| g0 `pnpm install --frozen-lockfile` | exit 0 |
| g1 `pnpm tokens:build` | exit 0；`g1-git-status.log`：只有 `tokens.json`、`tokens-lite.json` 的 generatedAt 一行变化 |
| g2 `pnpm -r run typecheck` | exit 0 |
| g2b `pnpm manifest` | exit 0 |
| g3 `pnpm -r --no-bail run test` | exit 0；11 个包 209 个测试文件 6777 个用例全部通过（tokens 217、governance 97、token-lint 124、ui 1654、figma 401、biz 372、blocks 1036、structure 1310、page 407、export 75、docs 1084） |
| g4 `pnpm lint:tokens` | exit 0 |
| g5 `pnpm check:pages` | exit 0（7 个页面没有问题） |
| g6 `pnpm manifest` | exit 0 |
| g7 `pnpm export product-detail` | exit 0 |
| g8 `pnpm export` | exit 0；7 页都 ≤ 2253 KB：checkout 603 KB、order-detail 834、cart 855、profile 1042、product-detail 1100、category 1534、home 2208 |
| g10 `governance check --phase 0…5` | 没有「内容已经漂移」「尚未写入阶段」；阶段 5「没有待确认项」（本任务登记的 rules.orderPagesStatesSource、rules.navBarHeightConflict 与重新提请的 rules.touchTargetExceptions 都已按授权入账） |
| g11 `pnpm tokens:coverage` | 99.5%（1810/1819），与 D-4 一致 |
| g12 `git status --short` | `g12-git-status-raw.log` 只有 coverage.json/md 与 tokens(-lite).json 的时间戳变化；`git restore` 后为空（`g12-git-status.log`） |
| 失败截图 `*-[0-9].png` | 没有（`failure-screenshots.log` 为空） |

本任务另测：AI 系统提示词 66,116 / 80,000 字（本工作树，主体提交后）。
