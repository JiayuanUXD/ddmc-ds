# T11 P1 门禁汇总（干净检出 `38a275b`，P2：本工作树 bundle 克隆到会话 scratchpad，跑完已删除）

| 门禁 | 日志 | 结果 |
|---|---|---|
| g0 `pnpm install --frozen-lockfile` | `g00-install.log` | exit=0 |
| g1 `pnpm tokens:build` | `g01-tokens-build.log`、`g01-git-status.log`、`g01b-tokens-build-diff.log` | exit=0；之后 `git status` 只有 `tokens.json`、`tokens-lite.json`，重跑一次比对：除 `generatedAt` 外的差异行数 0 |
| g2 `pnpm -r run typecheck` | `g02-typecheck.log` | exit=0 |
| g2b `pnpm manifest`（测试前） | `g02b-manifest.log` | exit=0 |
| g3 `pnpm -r --no-bail run test` | `g03-test.log` | exit=0；11 个包共 207 个测试文件、6625 个用例全部通过，失败 0（tokens 185、governance 96、token-lint 124、ui 1642、figma 401、biz 372、blocks 970、structure 1286、page 397、export 75、docs 1077） |
| g4 `pnpm lint:tokens` | `g04-lint-tokens.log` | exit=0 |
| g5 `pnpm check:pages` | `g05-check-pages.log` | exit=0（7 个页面没有问题） |
| g6 `pnpm manifest` | `g06-manifest.log` | exit=0 |
| g7 `pnpm export product-detail` | `g07-export-product-detail.log` | exit=0 |
| g8 `pnpm export` | `g08-export-all.log` | exit=0；7 页都 ≤ 2253 KB（checkout 797 KB、order-detail 830 KB、最大 home 2206 KB） |
| g9 `pnpm docs:build` | `g09-docs-build.log` | exit=0 |
| g10 `pnpm governance check --phase 0…5` | `g10-governance-check.log` | 没有「内容已经漂移」「尚未写入阶段」提示；阶段 5 只列出 `rules.orderBlocksRulesDraft`（本任务登记、待设计负责人确认的 Q6），与 `seeds-phase5.ts` 里未决定的 id 恰好一致；阶段 0–3 的待确认项与 T10 时相同，阶段 4 没有 |
| g11 `pnpm tokens:coverage` | `g11-coverage.log` | 99.5%（1810/1819），与 D-4 一致 |
| g12 `git status --short` | `g12-git-status-raw.log`、`g12-git-status.log`、`g12-failure-screenshots.log` | 原始输出只有 g1/g11 的时间戳文件（tokens.json、tokens-lite.json、coverage.json、coverage.md）；`git restore` 后为空；失败截图 `*-[0-9].png` 为空 |
