# 接手 T3 证据：设计负责人决定入账、待确认项、26 个「组件状态」段、状态守卫

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 3。本目录的日志都是当次命令的原始输出：开头三行写命令、检出和提交号、开始时间，结尾是 `exit=`。检出一栏写「提交 `2abaee8` + T3 工作区改动」的，是提交前在工作树里跑的；被验证的提交见 `commit.txt`。

## 1. 做了什么

- **治理 CLI 入账**（`cli/`）：新建 `tools/governance/src/seeds-phase5.ts`（`SEEDS` 加阶段 5），`pnpm governance seed --phase 5` 写入 11 项，再逐条 `resolve`：
  - D-1…D-7 共 7 项：`--status accepted --by 设计负责人`，`--note` 用计划 Task 3 Step 3 给的原文；
  - Q1 `rules.statusBarModel`、Q3 `rules.touchTargetExceptions`、Q4 `component.profileMemberStatesWithoutSource`：设计负责人 2026-09-30 授权「按推荐方案执行，无需拍板」，`--status accepted --by "Claude Code（设计负责人授权）"`，`--note "设计负责人授权按推荐执行（2026-09-30）：<所取的选项>"`；
  - Q5 `rules.p3r9Residual`：T3 **没有照原授权（A）执行**，登记为待确认，见 §2；修复轮 1 按主会话的裁定（A′）用 CLI 入账，见 §7；
  - Q2 不登记：接手 T2 实测覆盖率不变（99.5%，1810/1819，`../t02-device/README.md` §3）；Q6–Q10 按计划由 T11–T13 登记。
- **CLI 的 `--by` 多一个取值**：`tools/governance/src/pending.ts` 的 `decidedBy` 原来只接受「设计负责人」「主会话（代为决定）」，`Claude Code（设计负责人授权）` 会被 zod 拒绝。加了这个取值；`check` 只把「主会话（代为决定）」算作待追认，新取值与「设计负责人」一样视为已决定。先写失败的测试（`tdd/1-red-decided-by.log`）。
- **`rules.antdWrappers`**（阶段 3，仍待确认）：summary 末尾追加 D-6 的推迟理由与代价，`pnpm governance seed --phase 3`（`cli/14-seed-p3.log`），`check --phase 3` 显示新内容（`cli/15-check-p3.log`）。
- **`layout.screen` 去掉 `provisional`**：D-7 已经定下取值。改 `packages/tokens/src/semantic/layout.json` 的宽、高两条（描述补一句出处与原因），`pnpm tokens:build`（`cli/01-tokens-build.log`），`pnpm governance seed --phase 1`（`cli/02-seed-p1.log`）：`tokens.provisional` 的暂定清单由 749 个变为 747 个，少的正是 `layout.screen.height`、`layout.screen.width`，摘要 `442073b07202` → `fa5054151059`。
- **26 个 draft 契约的 `rules.md` 补「## 组件状态：draft」段**：biz 4 个、楼层 19 个、骨架 3 个，每段按 P3-R25 四条列事实。可以直接从契约读出的事实见 `facts/contract-facts.log`，示例与测试位置见 `facts/facts-grep.log`。`packages/biz/src/product-card/rules.md` 的状态段按当前契约改正（5 种布局都有示例；载荷已声明）。
- **状态守卫扩到 biz 与 blocks**：`tools/structure/test/status-pass.test.ts`。RED 正好列出这 26 个（`tdd/1-red-status-pass.log`）。
- **交接 §5.5** 加一条绑定规则：卡片类容器渲染成 `<button>` 时显式写 `text-left` 与 `w-full`（依据接手 T2 的 QualityTraceability、Faq、SoulRecipe 三处修复）；§5.7 的 `--by` 取值改成 CLI 真实接受的三个。
- **路线图**「等待设计负责人的事项」加第 13 条。

## 2. Q5（`rules.p3r9Residual`）为什么没有照授权执行

授权的做法是 `pnpm governance resolve exception.insufficient-attribution-evidence --phase 2 --status modified`。执行前在内存里模拟（`q5-coverage-sim.log`，脚本 `../scripts/t03-q5-coverage-sim.mts`，不写任何文件）：

- 覆盖率只把最新决定为 `accepted` 的例外当作生效（`tools/figma/src/coverage.ts` 的 `acceptedExceptionKeysFrom`）。改成 `modified` 后这条例外整条失效。
- 它登记的 4 个取值里，两个渐变已经被变量精确命中，不受影响；`#FFFFFF@0.5` 与 `#999999`（「关联一级分类」楼层，与 P3-R9 无关）变成未覆盖。
- 总体覆盖率由 99.5%（1810/1819）降到 99.4%（1808/1819），与 D-4「接受 99.5%」冲突。
- 执行之后 CLI 也改不回来：这个 id 既不在待确认列表里，最新决定也不再是「主会话（代为决定）」，`resolve` 找不到它。

所以只把 `rules.p3r9Residual` 登记为待确认项，说明里写了这次模拟和四个选项（A 照原授权执行并接受 99.4%；A′ 用 `accepted` 追认并在 note 写明已变量化；B 给 CLI 加编辑取值清单的命令；C 保持），建议 A′。T3 提交时 `pnpm governance check --phase 5` 只列这一项（`cli/16-check-p5.log`）。主会话随后依据同一授权裁定取 A′，修复轮 1 已执行，见 §7。

## 3. 治理命令一览（`cli/`）

| 日志 | 命令 | 结果 |
|---|---|---|
| `01-tokens-build.log` | `pnpm tokens:build` | exit 0 |
| `02-seed-p1.log` | `pnpm governance seed --phase 1` | 阶段 1 仍 3 条待确认；`tokens.provisional` 749 → 747 |
| `03-seed-p5.log` | `pnpm governance seed --phase 5` | 写入 11 条 |
| `04`…`10` | `resolve` D-1…D-7（`--by 设计负责人`） | 各记录 1 条，待确认 11 → 4 |
| `11`…`13` | `resolve` Q1、Q3、Q4（`--by "Claude Code（设计负责人授权）"`） | 各记录 1 条，待确认 4 → 1 |
| `14-seed-p3.log` | `pnpm governance seed --phase 3` | 阶段 3 仍 6 条待确认 |
| `15-check-p3.log` | `pnpm governance check --phase 3` | 6 条待确认，`rules.antdWrappers` 显示 D-6 追加的内容 |
| `16-check-p5.log` | `pnpm governance check --phase 5` | 1 条待确认：`rules.p3r9Residual` |

`resolve` 记下的 `decidedAt` 是 CLI 取的本机日期。入账时已过零点，所以是 `2026-10-01`；决定本身的日期（2026-09-30）写在 `note` 与 `summary` 里。

## 4. TDD（`tdd/`）

| 测试 | RED | GREEN |
|---|---|---|
| `tools/governance/test/seeds-phase5.test.ts`（新建） | `1-red-seeds-phase5.log`：`seeds-phase5.js` 不存在，导入失败 | `2-green-governance.log` |
| `pending.test.ts`、`cli.test.ts`：`decidedBy` 接受「Claude Code（设计负责人授权）」，`check` 不把它算待追认 | `1-red-decided-by.log`：2 条失败（zod 拒绝这个取值） | `2-green-governance.log` |
| `tools/structure/test/status-pass.test.ts`（扩到 biz 与 blocks） | `1-red-status-pass.log`：26 条失败，正好是这 26 个 rules.md | `2-green-status-pass.log`：89 条全过 |

`2-green-governance.log` 是整个治理包（含 `repo-drift.test.ts` 的阶段 0–5）。

## 5. 门禁（`gates/`，P1 中与本任务相关的部分）

按 P2 取 `2af8ec3`（T3 主提交）的干净检出：本工作树打 bundle 后克隆到会话 scratchpad，用 `../scripts/p1-gates.sh` 跑 P1 全套（含 g2b），跑完已删除克隆与 bundle。被验证的提交号在 `commit.txt`，摘要在 `gates/summary.md`（`../scripts/p1-summary.mjs` 的输出）。

| 门禁 | 结果 |
|---|---|
| g0 install | exit 0 |
| g1 tokens:build | exit 0；g01b：只有 `tokens.json`、`tokens-lite.json` 的时间戳变化 |
| g2 typecheck | exit 0 |
| g2b manifest | exit 0；821 个设计变量、49 个组件、37 个楼层/骨架、7 个页面 |
| g3 test | exit 0；179 个测试文件 / 5842 个用例，失败 0 |
| g4 lint:tokens | 494 个文件，exit 0 |
| g5 check:pages | 7 页，exit 0 |
| g6 manifest | exit 0 |
| g7 export product-detail | 968 KB |
| g8 export | cart 837、category 1526、checkout 795、home 2130、order-detail 803、product-detail 968、profile 669 KB，都不超过 2253 KB |
| g9 docs:build | exit 0 |
| g10 governance p0–p5 | exit 1/1/1/1/0/1：p0 1 条待确认 + 2 条代为决定，p1 3 条，p2 5 + 20 条，p3 6 条，p4 没有，p5 1 条（`rules.p3r9Residual`，正是 `seeds-phase5.ts` 里唯一没决定的项）；没有「内容已经漂移」「尚未写入阶段」 |
| g11 coverage | 99.5%（1810/1819）；g11b：只有时间戳变化 |
| g12 git status | 空 |
| g12b 失败截图 | 没有 |

与 T2 修复轮 1 的全量（178 / 5777，`../t02-device/fix1/17-test-all.log`）相比，g3 多 1 个文件、65 个用例：governance 81 → 93（新建 `seeds-phase5.test.ts` 9 条，`pending.test.ts` +2，`cli.test.ts` +1），structure 1207 → 1260（状态守卫 biz 14+1、blocks 37+1）。g4 多 1 个文件，是新文件 `tools/governance/src/seeds-phase5.ts`（lint 的 values 导入检查覆盖 `tools/**`）。g10 的 p5 由「没有待确认项」变为 1 条。

提交前在工作树里跑过其中的 g1、g2、g2b、g3、g4、g5、g10、g11，结果相同，日志没有入库。

## 6. 文件

- `README.md`：本说明。
- `commit.txt`：被验证的提交号。
- `q5-coverage-sim.log`：§2 的模拟输出。
- `cli/`：§3 的每条命令。
- `tdd/`：§4 的 RED/GREEN。
- `gates/`：§5 的门禁日志。
- `fix1/`：§7 修复轮 1 的日志（`cli/` 治理命令、`tdd/` RED/GREEN 与反证、`verify/` 验证）。
- `facts/contract-facts.log`：`../scripts/t03-contract-facts.mts` 的输出（26 个契约的变体、状态、回调、事件、枚举、`badge`/`disabled` 参数）。
- `facts/facts-grep.log`：`../scripts/t03-facts-grep.sh` 的输出（示例名、测试用例行、键盘用例、对照表行号与复验收核对结果）。
- 脚本在 `../scripts/`：`t03-q5-coverage-sim.mts`、`t03-contract-facts.mts`、`t03-facts-grep.sh`。

## 7. 修复轮 1（评审 `task-T3-review.md`）

日志都在 `fix1/`，检出一栏写「提交 `3d31a8f` + 修复轮 1 工作区改动」。

**Q5 → A′（主会话依据设计负责人授权的裁定）**，用 CLI 执行（`fix1/cli/`）：
1. `seeds-phase5.ts` 里 `rules.p3r9Residual` 的 summary 改正脚本路径（评审 Minor 8a：脚本在 `../scripts/t03-q5-coverage-sim.mts`，输出是 `q5-coverage-sim.log`），`pnpm governance seed --phase 5`（`01-seed-p5.log`），让这一项在入账前带上改正后的文字。
2. `pnpm governance resolve exception.insufficient-attribution-evidence --phase 2 --status accepted --by "Claude Code（设计负责人授权）" --note …`（`02-resolve-exception-p2.log`）。note 写明范围：追认的是整条例外，4 个取值全部照旧，其中 `#999999` 与两个渐变与 P3-R9 无关、这次没有逐条复核；状态仍为 accepted，只改决定人标注；`#FFFFFF@0.5` 已变量化为 `product-card.out-of-stock-mask`，但普查样本归不到组件，覆盖率里仍靠本例外；CLI 改不了取值清单，清单仍含该值（路线图「未闭环」）。`decisions/phase-2.json` 因此多了一条决定（原决定保留，`values`、`summary`、`digest` 与原决定相同）。
3. `pnpm governance resolve rules.p3r9Residual --phase 5 --status accepted --by "Claude Code（设计负责人授权）" --note …`（`03-resolve-p3r9Residual.log`），note 指向上面那条决定，并说明本项 summary 写的是裁定前的状态。
4. `check --phase 2`：待确认 5 条不变，「代为决定、待设计负责人追认」由 20 条变为 19 条（`04-check-p2.log`）；`check --phase 5`：没有待确认项（`05-check-p5.log`）。
5. 覆盖率仍是 99.5%（1810/1819），见 `fix1/verify/`。

**其余各项**：
- 触控例外的镜像测试改为用 TypeScript 编译器解析 `TOUCH_EXCEPTIONS` 的语法树（评审 Minor 3）。反证：在 `touch-targets.test.tsx` 临时埋一条字段顺序不同的新楼层，旧的正则写法照样 9 条通过（`tdd/0-bug-regex-mirror-passes-with-reordered.log`）；新写法 2 条失败（`tdd/1-red-mirror-reordered.log`）；删掉埋点（`git restore`，与埋点前逐字节相同，`tdd/1b-restore-check.txt`）后 9 条通过（`tdd/2-green-mirror.log`）。
- 新增 `tools/governance/test/authorized-decisions.test.ts`，钉住带「Claude Code（设计负责人授权）」的决定只限 5 个「阶段:id」（评审 Minor 4）：入账前 RED（仓库里只有 3 个，`tdd/3-red-authorized-ids.log`），入账后 GREEN（`tdd/4-green-authorized-ids.log`）。交接 §5.7 写明这类决定 `resolve` 打不开、要重议时怎么做。
- `pending.ts` 把三个 `decidedBy` 取值提成导出常量 `DESIGN_LEAD`、`DELEGATED`、`AUTHORIZED`，枚举、默认值与 CLI 用法说明都用常量（评审 Minor 8c）；测试常量 `PENDING` 改名 `Q_ITEMS`（Minor 8b）。
- `rules.md` 三处：CartItemGroup 去掉不实的「交接 §5.5」引用（Minor 1）；ProfileServiceGrid 去掉机器核对误判的「部分一致」与无关的行号（Minor 2）；CategoryHeader 第 26 行改为 `vars.categoryHeader.bgGradient` 并写明出处，状态段里指出这处过时的句子随之删掉（Minor 6）。
- 路线图第 13 条、第 67 行（保留「未闭环」）与第 6 条（阶段 2 代为决定 20 → 19）按现状更新；`seeds-phase5.ts` 文件头注释同步。
