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

## 修复轮 1（评审 Needs fixes，fix1/）

| 文件 | 内容 |
|---|---|
| `fix1/figma-file-check.md` | 主会话用 Figma API 核对的节点所在文件（原表存档）；测试夹具 `tools/structure/test/fixtures/figma-verified-nodes.json` 由它生成 |
| `fix1/i1-red-figma-nodes.log`、`fix1/i1-green-figma-nodes.log`、`fix1/i1-key-changes.txt` | I-1：契约与文本的文件 key 测试 RED/GREEN，改正的 64 处 |
| `fix1/i2-scan-before.txt`、`fix1/i2-scan-after.txt`、`fix1/i2-remaining-design-mentions.txt` | I-2：改前按模式扫出的候选行、改后复扫、剩下仍写「设计稿」的 188 处（逐条看过） |
| `fix1/i3-counterexamples.sh`、`fix1/i3-red-old-guard-passes.log`、`fix1/i3-new-guard-fails-on-counterexamples.log`、`fix1/i3-green-structure.log` | I-3：副本里写入评审的反证，旧守卫照样通过、新守卫全部报出；真实仓库上新守卫通过 |
| `fix1/i4-red-unit.log`、`fix1/i4-red-browser.log`、`fix1/i4-green-unit.log`、`fix1/i4-green-browser.log`、`fix1/i4-docs-dist-grep.log` | I-4：构建产物与覆盖率页测试 RED/GREEN；`pnpm docs:build` 后 dist 里 0 处 |
| `fix1/m7-red.log`、`fix1/m7-green.log`、`fix1/m7-rerun-in-copy.log` | M-7：基线测试 RED/GREEN；副本里真跑一次 `census proxy` 的提示与测试拦截 |
| `fix1/gates/` | 全套门禁（`p1-gates.sh` g00–g12b，提交 ed0c20f），`run.out` 是各条退出码 |
| `fix1/home-empty-test.log`（`home-empty-test-first.log` 是第一次） | HOME 指向空目录跑全部测试：重跑一次全部通过；第一次 apps/docs 的 manifest-fields-plugin 开发服务器监听用例 5 秒超时（上一轮门禁也出现过的同一条，与本分支改动无关） |
| `fix1/final-grep.log` | 验收 grep：现行文件只剩白名单 4 个文件提到旧仓库名；本机路径只出现在白名单的种子原文里；docs dist 0 处 |

`whitelist.md` 已按修复轮 1 重写（逐行白名单 31 行与 sha256，历史目录里提到旧仓库名的文件按文件列出）；`figma-map.md` 顶部加了文件 key 更正说明。

### 门禁结果（fix1/gates/，提交 ed0c20f）

| 门禁 | 结果 |
|---|---|
| g00–g02b | exit 0（tokens dist 只差时间戳） |
| g03 `pnpm -r --no-bail run test` | exit 0；全部通过，7,265 条（上一轮 7,254：figma +3、structure +4、docs +4） |
| g04 `pnpm lint:tokens` | exit 0，534 个文件无写死数值 |
| g05–g09 | exit 0；导出 7 页最大 home 2212 KB ≤ 2253 KB |
| g10 `pnpm governance check --phase 0..5` | 0–3 有待确认项（exit 1，正常），4、5 无待确认；各阶段无「漂移」「尚未写入」 |
| g11/g11b | 99.5%（1810/1819），按层级 1610/29/130/41，与提交的只差时间戳 |
| g12/g12b | 工作区干净、没有失败截图 |

同一提交之前的一次全套（提交 cbfaa7a）g04 报 1 处：例外说明里写了色值，已改；那次 coverage.md 随 I-2 改掉的一句说明经 CLI 重写，一并提交（ed0c20f）。
