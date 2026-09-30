# 接手 T1 门禁证据（t01-gates）

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` 任务 1 的证据：按 P2 在会话 scratchpad 里用 bundle 克隆出干净检出，按 P1 跑门禁（基线一次、T1 修复提交之后终验一次），外加两个守卫测试的 RED/GREEN 与基线失败的根因核对。每个门禁日志的头三行是命令、检出目录与提交号、开始时间，最后一行是 `exit=<退出码>`；日志由 `../scripts/p1-gates.sh` 生成，本文的表由 `../scripts/p1-summary.mjs` 从日志摘录（数字都能在对应日志里找到原文）。环境：arm64 原生 shell、Node v24.14.0、pnpm 11.7.0；没有运行 `playwright install`，没有用 `timeout` 包装，没有读取 `.env.local`（克隆里本来就没有）。干净克隆和 bundle 跑完即删。

## 文件

- `baseline/`：基线，干净检出 `3757f07`（`baseline/commit.txt`）。计划写的基线提交是 `fc29499`，之后分支又同步了 main 的 `f2792c7`、`3757f07`，基线按分支当时的 HEAD 跑；按当时的 P1 顺序（计划 `d8c87ab` 加入 g2b 之前；`P1_PURE=1`，不跑 g02b）。基线实际跑了两次：第一次的 g11b 把 `coverage.md` 标题里的生成日期（「设计变量覆盖率报告（2026-09-29）」→「（2026-09-30）」）判成了时间戳以外的变化，于是把 `p1-gates.sh` 的时间戳归一化放宽到这个标题日期，在新的干净克隆上重跑。两次各门禁的结果逐项相同，这里只归档第二次（开始于 20:36:17）；第一次的日志没有保留。
- `final/`、`commit.txt`：终验，干净检出 `d3e00a3`（T1 的修复提交），用该提交里的 `scripts/p1-gates.sh` 按 P1 全跑，外加 g02b（即计划现在的 g2b，见「g3 与 dist-manifest」）。
- `tdd/`：两个守卫测试与根因核对的原始输出。
  - `1-red-worktree-3757f07.log`：修复前在工作树跑计划 Step 3 的命令——`screenshots.test.ts` 3 条里 2 条失败（第 1 条列出 11 个被跟踪的失败截图，第 3 条 `git check-ignore` 对 `b-1.png` 返回 1）；`repo-drift.test.ts` 6 条全过（漂移已由 main 的 `905f9a6` 消除，见下）。
  - `2-red-repo-drift-fc29499.log`：把 `repo-drift.test.ts` 放进切到 `fc29499` 的干净克隆里跑——「阶段 1」失败，`tokens.provisional` 记录在案的摘要 `deaeab245997` ≠ 最新构建的 `43ae63679a6f`，与复验收 §2 报告的漂移完全一致，证明守卫能拦住这类漂移。
  - `3-seed-phase1-noop.log`：工作树里 `pnpm governance seed --phase 1`，`governance/` 没有任何变化（`phase-1.json` 已是最新）。
  - `4-green-worktree.log`：删掉 11 张失败截图、加上忽略规则之后，同一条命令两个测试全过（6 + 3 条）。
  - `5-docs-component-page-with-manifest.log`：第一次（未归档的）基线克隆在 g6 生成 `dist-manifest/` 之后单独跑 `apps/docs` 的 `component-page.test.tsx`，54 条全过（开始于 20:33:28，见下面「g3 与 dist-manifest」）。只改一个变量的对照见 `fix1/docs-control-*.log`。
- `fix1/`：评审修复轮 1 的证据（命令与输出）。
  - `docs-control-A-without-manifest.log`、`docs-control-B-with-manifest.log`：同一个干净克隆（`d8c87ab`），A 在没有 `dist-manifest/` 时单独跑 `component-page.test.tsx`，1 条失败 / 53 条通过；B 只多跑一次 `pnpm manifest`，54 条全过。
  - `screenshot-counts.log`：按提交数被跟踪的截图（基准 / 失败截图），核对修复波记录 §2、§6 第 5 条（评审 I-1），脚本 `../scripts/t01-screenshot-counts.sh`。
  - `provisional-drift-history.log`：逐提交重算 `tokens.provisional` 摘要并与记录在案的比较（评审 M-3），脚本 `../scripts/t01-provisional-drift-history.mjs`。
  - `drift-guard-red.log`：新旧两版 `repo-drift.test.ts` 在干净克隆里对「手改待确认 JSON」「改种子文案不重跑 seed」两种情形的反应，以及反证那一条的变异检查（评审 I-2），脚本 `../scripts/t01-drift-guard-red.sh`。
  - `governance-test-green.log`：工作树里 `pnpm --filter @ddmc-ds/governance test` 全过。

## 基线（`3757f07`，修订前的 P1 顺序）

| 日志 | exit | 摘录 |
|---|---|---|
| g00-install.log | 0 |  |
| g01-tokens-build.log | 0 |  |
| g01b-tokens-build-diff.log | 0 | 只有 `packages/tokens/dist/tokens.json`、`tokens-lite.json` 的时间戳变化 |
| g02-typecheck.log | 0 |  |
| g03-test.log | **1** | `apps/docs` 1 条失败（见下） |
| g04-lint-tokens.log | 0 | 检查了 493 个文件，没有发现写死的数值。 |
| g05-check-pages.log | 0 | 检查了 7 个页面，没有发现问题。 |
| g06-manifest.log | 0 | tokens.json（820 个设计变量）、components.json（49 个组件）、blocks.json（37 个楼层/骨架）、pages.json（7 个页面） |
| g07-export-pd.log | 0 | product-detail.html 968 KB（预算 2253 KB） |
| g08-export-all.log | 0 | cart 837、category 1526、checkout 794、home 2130、order-detail 803、product-detail 968、profile 668 KB（预算 2253 KB） |
| g09-docs-build.log | 0 | ✓ built in 2.07s（环境里没有设置 `CODEBUDDY_SAFE_DELETE_BULK_THRESHOLD`） |
| g10-governance-check-p0…p5.log | 1/1/1/1/0/0 | 见下面 g10 摘要；六个阶段都没有「内容已经漂移」「尚未写入阶段」 |
| g11-tokens-coverage.log | 0 | 总体覆盖率 99.5%（1810/1819 次），与 D-4 一致 |
| g11b-coverage-diff.log | 1 | `coverage.json`、`coverage.md`、`tokens.json`、`tokens-lite.json` 只有时间戳变化；另有 g3 失败留下的未跟踪目录 `apps/docs/test/browser/__screenshots__/component-page.test.tsx/` |
| g12-git-status.log | **1** | 还原时间戳文件后剩下上面那个未跟踪的失败截图目录 |
| g12b-failure-screenshots.log | **1** | 12 张：11 张被跟踪的旧失败截图 + g3 新产生的 1 张 |

各包测试数（`g03-test.log`，`pnpm -r --no-bail run test`）：

| 包 | 测试文件（通过 / 失败 / 合计） | 用例（通过 / 失败 / 跳过 / 合计） |
|---|---|---|
| packages/tokens | 4 / 0 / 4 | 133 / 0 / 0 / 133 |
| tools/governance | 4 / 0 / 4 | 74 / 0 / 0 / 74 |
| tools/token-lint | 6 / 0 / 6 | 124 / 0 / 0 / 124 |
| packages/ui | 46 / 0 / 46 | 1637 / 0 / 0 / 1637 |
| tools/figma | 22 / 0 / 22 | 379 / 0 / 0 / 379 |
| packages/biz | 14 / 0 / 14 | 304 / 0 / 0 / 304 |
| packages/blocks | 11 / 0 / 11 | 555 / 0 / 0 / 555 |
| tools/structure | 3 / 0 / 3 | 1201 / 0 / 0 / 1201 |
| packages/page | 16 / 0 / 16 | 304 / 0 / 0 / 304 |
| apps/export | 6 / 0 / 6 | 74 / 0 / 0 / 74 |
| apps/docs | 41 / 1 / 42 | 970 / 1 / 0 / 971 |
| **合计（11 个包）** | **173 / 1 / 174** | **5755 / 1 / 0 / 5756** |

g10 摘要（基线）：

| 阶段 | exit | 输出 |
|---|---|---|
| 0 | 1 | 1 条待确认（`conventions.naming`）；2 条代为决定待追认（`rules.snap`、`rules.lintExemptions`） |
| 1 | 1 | 3 条待确认（`conventions.namingRevision`、`rules.figmaWriteback`、`tokens.provisional`）；**没有漂移提示** |
| 2 | 1 | 5 条待确认；20 条代为决定待追认 |
| 3 | 1 | 6 条待确认 |
| 4 | 0 | 没有待确认项 |
| 5 | 0 | 没有待确认项（`seeds-phase5.ts` 由接手 T3 建立，此时还不存在） |

基线的失败与处理：

1. **g3：`apps/docs` 1 条失败**——`test/browser/component-page.test.tsx`「在 Button 点『设计变量』→ 从左侧目录去图标页 → 后退：回到 Button 的 #tokens，停在顶部栏下沿」（`component-page.test.tsx:390`，`tokensAtHeaderOffset` 等不到 true）。根因见下一节。
2. **g11b、g12、g12b**：都只是 g3 失败留下的 `*-1.png`，加上 11 张早已入库的失败截图（接手 T1 删除并加忽略规则）。
3. 阶段 1 的 `tokens.provisional` 摘要漂移（复验收 §2 报告的那一条）在基线上**已经不存在**：main 的 `905f9a6`（2026-09-30 登记 `neutral.600`）重跑了 `pnpm governance seed --phase 1`，摘要 `deaeab245997` → `442073b07202`，暂定变量 731 → 749（`git show 905f9a6 -- governance/pending/phase-1.json`）。
4. g3 日志里的 `[Unhandled error] TypeError: text.replace is not a function` 不是缺陷：它来自 `component-page.test.tsx`「复制为 Markdown：程序错误照常抛出」这条测试故意喂入的坏数据（`callbacks: [{ name: 5 }]`），测试断言的正是这个错误；它不计入失败，有没有 `dist-manifest/` 都会出现。

## 终验（`d3e00a3`，P1 含 g2b）

| 日志 | exit | 摘录 |
|---|---|---|
| g00-install.log | 0 |  |
| g01-tokens-build.log | 0 |  |
| g01b-tokens-build-diff.log | 0 | 只有 `packages/tokens/dist/tokens.json`、`tokens-lite.json` 的时间戳变化 |
| g02-typecheck.log | 0 |  |
| g02b-manifest-before-test.log | 0 | tokens.json（820 个设计变量）、components.json（49 个组件）、blocks.json（37 个楼层/骨架）、pages.json（7 个页面） |
| g03-test.log | 0 | 176 个测试文件 / 5765 个用例，失败 0 |
| g04-lint-tokens.log | 0 | 检查了 493 个文件，没有发现写死的数值。 |
| g05-check-pages.log | 0 | 检查了 7 个页面，没有发现问题。 |
| g06-manifest.log | 0 | tokens.json（820 个设计变量）、components.json（49 个组件）、blocks.json（37 个楼层/骨架）、pages.json（7 个页面） |
| g07-export-pd.log | 0 | product-detail.html 968 KB（预算 2253 KB） |
| g08-export-all.log | 0 | cart 837、category 1526、checkout 794、home 2130、order-detail 803、product-detail 968、profile 668 KB，全部 ≤ 2253 KB（D-5） |
| g09-docs-build.log | 0 | ✓ built in 1.91s |
| g10-governance-check-p0…p5.log | 1/1/1/1/0/0 | 与基线相同（见上面 g10 摘要）；六个阶段都没有「内容已经漂移」「尚未写入阶段」；阶段 5 没有待确认项（`seeds-phase5.ts` 由 T3 建立） |
| g11-tokens-coverage.log | 0 | 总体覆盖率 99.5%（1810/1819 次），与 D-4 一致 |
| g11b-coverage-diff.log | 0 | `coverage.json`、`coverage.md`、`tokens.json`、`tokens-lite.json` 只有时间戳变化 |
| g12-git-status.log | 0 | 还原上述时间戳文件后 `git status --short` 为空 |
| g12b-failure-screenshots.log | 0 | 没有失败截图 |

各包测试数（`final/g03-test.log`）：

| 包 | 测试文件（通过 / 失败 / 合计） | 用例（通过 / 失败 / 跳过 / 合计） |
|---|---|---|
| packages/tokens | 4 / 0 / 4 | 133 / 0 / 0 / 133 |
| tools/governance | 5 / 0 / 5 | 80 / 0 / 0 / 80 |
| tools/token-lint | 6 / 0 / 6 | 124 / 0 / 0 / 124 |
| packages/ui | 46 / 0 / 46 | 1637 / 0 / 0 / 1637 |
| tools/figma | 22 / 0 / 22 | 379 / 0 / 0 / 379 |
| packages/biz | 14 / 0 / 14 | 304 / 0 / 0 / 304 |
| packages/blocks | 11 / 0 / 11 | 555 / 0 / 0 / 555 |
| tools/structure | 4 / 0 / 4 | 1204 / 0 / 0 / 1204 |
| packages/page | 16 / 0 / 16 | 304 / 0 / 0 / 304 |
| apps/export | 6 / 0 / 6 | 74 / 0 / 0 / 74 |
| apps/docs | 42 / 0 / 42 | 971 / 0 / 0 / 971 |
| **合计（11 个包）** | **176 / 0 / 176** | **5765 / 0 / 0 / 5765** |

与基线相比：governance 多 1 个文件 6 条（`repo-drift.test.ts`，阶段 0–5 各一条），structure 多 1 个文件 3 条（`screenshots.test.ts`），`apps/docs` 那 1 条失败因为 g02b 先生成了 `dist-manifest/` 而通过；其余各包数字不变。

## g3 与 dist-manifest

`apps/docs/src/data/manifest.ts` 用 `import.meta.glob` 读 git 忽略的构建产物 `dist-manifest/`（没有时页面照常渲染、只显示「请先运行 pnpm manifest」）。组件页「设计变量」一节的变量清单撑出页面高度，上面那条测试要求点「设计变量」后 `#tokens` 标题能滚到顶部栏下沿——清单不存在时页面不够长，滚不到。修订前的 P1 只在 g3 之后的 g6（`pnpm manifest`）生成它，所以**干净检出上 g3 必然失败 1 条**；工作树里通常已有 `dist-manifest/`，所以平时看不到。核对：第一次基线的克隆在 g6 之后单独跑这个文件 54 条全过（`tdd/5-docs-component-page-with-manifest.log`）；修复轮 1 在同一个干净克隆里只改这一个变量做了对照——没有清单时 1 条失败 / 53 条通过，`pnpm manifest` 之后 54 条全过（`fix1/docs-control-A-without-manifest.log`、`fix1/docs-control-B-with-manifest.log`）。这条测试来自文档站分支（`b435048`），在 `fc29499` 之前就已进入本分支，不是接手引入的。

计划 G15 不允许本计划改 `component-page.test.tsx` 或文档站的测试配置，所以 T1 没有改代码，而是按主会话的说明（「干净检出要先 `pnpm manifest` 再跑文档站浏览器测试」）在 `p1-gates.sh` 里默认加一步 **g02b = `pnpm manifest`**（排在 g3 之前，g6 照常再跑一次），并把根因修复交给主会话。之后主会话在 `d8c87ab` 把这一步写进了计划 P1（g2b），修复轮 1 把交接文档 §4.3 的门禁顺序同样改成先 `pnpm manifest` 再测试。根因修复（文档站 Vitest 的 globalSetup 先生成清单，或让测试不依赖清单撑出的页面高度）归文档站分支；在那之前，干净检出上的全量测试都要先 `pnpm manifest`。
