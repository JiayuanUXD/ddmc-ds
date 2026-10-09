# 与旧仓库解耦：证据（2026-10-09）

设计负责人：「去掉“ddds”内容，可以理解为两个独立项目，不再产生关系」。分支 `chore/decouple-ddds`，基于 main 5cb234b。

## 文件

| 文件 / 目录 | 内容 |
|---|---|
| `figma-map.md` | 旧仓库文件 → Figma 节点（文件 key + 节点 id）对照与依据；对不上节点、出处删去的清单 |
| `lookup-notes.txt`、`lookup-filekeys.txt` | 只读查一次旧仓库时得到的节点注释与文件 key 原文摘录 |
| `rewrite-list.md` | 按文件的改写清单：状态、类别、写入的 Figma 节点（次数）、删去的出处次数 |
| `whitelist.md` | 解耦守卫的白名单与理由；治理种子里提到旧仓库的位置（未改） |
| `part1/` | 第一部分：守卫与代理普查测试的 RED、实现后的 GREEN、覆盖率重算、只差三句话的 coverage.md 对比、读取路径 grep |
| `part2-tokens/`、`part2-ui/`、`part2-biz/`、`part2-blocks/`、`part2-page/`、`part2-apps/` | 第二部分各批：RED/GREEN 日志、包内 typecheck 与测试、人工抽查样本 `spot-check.md` |
| `gates/` | 全套门禁（`p1-gates.sh` g00–g12b，提交 b1a1561），`run.out` 是各条退出码 |
| `home-empty-test.log` | HOME 指向空目录跑 `pnpm -r --no-bail run test`：全部通过，证明测试不读本机旧仓库 |
| `final-grep.log` | 验收 grep：现行目录里提到旧仓库名的只剩白名单 4 个文件；代码与配置里没有指向旧仓库目录的路径 |

## 门禁结果（gates/，提交 b1a1561）

| 门禁 | 结果 |
|---|---|
| g00 install / g01 tokens:build / g01b 只差时间戳 | exit 0 / 0 / 0 |
| g02 `pnpm -r run typecheck` | exit 0 |
| g03 `pnpm -r --no-bail run test` | exit 0；223 个文件、7,254 条全过（main 7,304：figma −63 = 删旧仓库源码扫描 61 条与 4 条只对它成立的用例、加 2 条；page +7；tokens +1；structure +5） |
| g04 `pnpm lint:tokens` | exit 0，531 个文件无写死数值 |
| g05 `pnpm check:pages` / g06 `pnpm manifest` | exit 0 / 0（909 个设计变量） |
| g07/g08 `pnpm export` | exit 0，7 页最大 home 2213 KB ≤ 2253 KB |
| g09 `pnpm docs:build` | exit 0 |
| g10 `pnpm governance check --phase 0..5` | 0–3 有待确认项（exit 1，正常），4、5 无待确认；各阶段无「漂移」「尚未写入」 |
| g11/g11b `pnpm tokens:coverage` | 99.5%（1810/1819），按层级 1610/29/130/41，与提交的只差时间戳 |
| g12/g12b | 工作区干净、没有失败截图 |

第一次跑全套时 g03 有 1 条失败：`apps/docs/test/manifest-fields-plugin.test.ts`「项目根之外的 dist-manifest/components.json 改了以后……再请求是新内容」——
开发服务器文件监听 5 秒内没拿到新内容（`expect.poll` 超时，期望「新名字」得到「旧名字」），与本分支改动无关（没碰文档站清单插件）。
按约定原样重跑一次全套，全部通过（即 `gates/`）；第一次的日志目录建在仓库里、导致 g01b/g12 把它算成未跟踪文件，已删掉重跑，失败详情记在任务报告里。
