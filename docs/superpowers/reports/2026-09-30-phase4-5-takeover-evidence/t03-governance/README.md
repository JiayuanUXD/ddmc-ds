# 接手 T3 证据：设计负责人决定入账、待确认项、26 个「组件状态」段、状态守卫

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 3。本目录的日志都是当次命令的原始输出：开头三行写命令、检出和提交号、开始时间，结尾是 `exit=`。检出一栏写「提交 `2abaee8` + T3 工作区改动」的，是提交前在工作树里跑的；被验证的提交见 `commit.txt`。

## 1. 做了什么

- **治理 CLI 入账**（`cli/`）：新建 `tools/governance/src/seeds-phase5.ts`（`SEEDS` 加阶段 5），`pnpm governance seed --phase 5` 写入 11 项，再逐条 `resolve`：
  - D-1…D-7 共 7 项：`--status accepted --by 设计负责人`，`--note` 用计划 Task 3 Step 3 给的原文；
  - Q1 `rules.statusBarModel`、Q3 `rules.touchTargetExceptions`、Q4 `component.profileMemberStatesWithoutSource`：设计负责人 2026-09-30 授权「按推荐方案执行，无需拍板」，`--status accepted --by "Claude Code（设计负责人授权）"`，`--note "设计负责人授权按推荐执行（2026-09-30）：<所取的选项>"`；
  - Q5 `rules.p3r9Residual`：**没有入账为已决定**，见 §2；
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

所以只把 `rules.p3r9Residual` 登记为待确认项，说明里写了这次模拟和四个选项（A 照原授权执行并接受 99.4%；A′ 用 `accepted` 追认并在 note 写明已变量化；B 给 CLI 加编辑取值清单的命令；C 保持），建议 A′。`pnpm governance check --phase 5` 现在只列这一项（`cli/16-check-p5.log`）。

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

提交后按 P2 在干净检出上跑，日志与 `commit.txt` 在随后的证据提交里补上。提交前在工作树里跑过同样的一组（g1、g2、g2b、g3、g4、g5、g10、g11），日志没有入库。

## 6. 文件

- `README.md`：本说明。
- `commit.txt`：被验证的提交号。
- `q5-coverage-sim.log`：§2 的模拟输出。
- `cli/`：§3 的每条命令。
- `tdd/`：§4 的 RED/GREEN。
- `gates/`：§5 的门禁日志。
- `facts/contract-facts.log`：`../scripts/t03-contract-facts.mts` 的输出（26 个契约的变体、状态、回调、事件、枚举、`badge`/`disabled` 参数）。
- `facts/facts-grep.log`：`../scripts/t03-facts-grep.sh` 的输出（示例名、测试用例行、键盘用例、对照表行号与复验收核对结果）。
- 脚本在 `../scripts/`：`t03-q5-coverage-sim.mts`、`t03-contract-facts.mts`、`t03-facts-grep.sh`。
