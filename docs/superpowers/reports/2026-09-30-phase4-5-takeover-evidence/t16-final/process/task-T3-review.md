# 接手 T3 评审：设计负责人决定入账、待确认项、26 个「组件状态」段、状态守卫

- 被评审：`2abaee8..3d31a8f`（主提交 `2af8ec3`，证据提交 `3d31a8f`）
- 评审方式：只读。仓库里只跑了治理测试（93 条）与 `pnpm governance check --phase 0…5`（vitest 只在被 git 忽略的 `tools/governance/node_modules` 里留了缓存目录）；所有改写型验证（重放 CLI、重建令牌、变异测试、A′ 试跑）都在会话 scratchpad 里的 `git archive` 副本（`t3rev/replay`）上做，工作树 `git status` 全程为空，HEAD 仍是 `3d31a8f`。
- 结论：**符合性通过**（Q5 的偏离有依据、已如实登记；A′ 命令经试跑正确且安全）；**质量通过**（无 Critical、无 Important，8 条 Minor）。

## Spec Compliance

### 对照计划 Task 3 与控制者补充

| 要求 | 结论 | 依据（我复核过的） |
|---|---|---|
| `seeds-phase5.ts` 导出 `PHASE_5`，`seeds.ts` 的 `SEEDS` 加 5；每项 `ref`、标题、kind 与计划一致 | 符合 | 逐项对照计划 Step 3；`seeds-phase5.test.ts` 9 条通过 |
| D-1…D-7：`--status accepted --by 设计负责人`，note 用计划原文 | 符合 | 把 `decisions/phase-5.json` 里 7 条 note 与计划 Step 3 的 `--note "…"` 逐字比较，7/7 相同，`decidedBy` 全是「设计负责人」 |
| Q1、Q3、Q4：`--status accepted --by "Claude Code（设计负责人授权）"`，note 写「设计负责人授权按推荐执行（2026-09-30）：取…」 | 符合 | Q1 取 A、Q3「12 个非订单楼层取 A、两个订单楼层由 T11 重评」、Q4「没有参考，取 A」，与计划「已决定」注一致 |
| Q5 | 偏离，有依据（见下） | 未执行 `resolve … --status modified`，改登记为待确认；控制者已裁定 A′，在修复轮执行，不计缺失 |
| Q2 不登记；Q6–Q10 由 T11–T13 登记 | 符合 | T2 README §3 覆盖率前后相同（99.5%，1810/1819）；计划 Interfaces 写明 Q6–Q10 后登记 |
| `rules.antdWrappers` 追加 D-6 理由与代价，`seed --phase 3` | 符合 | `seeds-phase3.ts` 追加文字与计划 Step 4 逐字相同；`pending/phase-3.json` 只有该 summary 一处变化；`check --phase 3` 显示新内容 |
| 26 个「组件状态」段（biz 4、楼层 19、骨架 3）+ `product-card/rules.md` 改正 | 符合 | 见下「组件状态段核对」；三个订单楼层（`order-action-bar`、`order-item`、`order-item-corridor`）在 diff 里没有出现，原本就带标记 |
| 状态守卫扩到 biz 与 blocks（含骨架），sanity biz ≥ 14、blocks ≥ 37 | 符合 | 见下「状态守卫」；RED 26 条、GREEN 89 条，日志与命令输出对得上 |
| 路线图第 13 条 | 符合（按实际改写） | `roadmap.md:31`；措辞与当前治理状态一致；`:67`、`:68` 原有表述与现状不冲突 |
| `layout.screen` 去掉 provisional，令牌重建，阶段 1 重新 seed | 符合 | 见下 |
| 交接 §5.5 加 `<button>` 卡片规则；§5.7 更正 | 符合 | 见下 |
| 治理 JSON 只能由 CLI 写 | 符合 | 见下「重放」 |
| P1 全套在干净检出上（`2af8ec3`），日志归档 | 符合 | `gates/summary.md` 与原始日志逐项对：179 文件 / 5842 用例（各包相加 133+93+124+1639+379+304+560+1260+304+75+971 = 5842），g10 阶段 0–5 = 1/1/1/1/0/1，g11 99.5%（1810/1819），g12 空 |
| G13：中文提交、无署名行、无密钥 | 符合 | 两个提交信息无 `Co-Authored-By`/`Generated with`；diff 全文扫描无 `figd_…`/`sk-…`、无 `.env`、无 PNG；`git diff --check` 无告警 |
| G14：STATUS 不动 | 符合 | `docs/handoff/STATUS.md` 不在 diff 里；机器可读区仍是 T2 修复轮写的值，与 T3 无冲突 |

### 治理 JSON 是不是只由 CLI 写出（重放）

在 scratch 副本里：取 `3d31a8f` 的代码树，`governance/` 换回 `2abaee8` 的内容，然后从 T3 的 CLI 日志里取出 10 条 `resolve` 命令（先用严格的正则确认每行的形状，再用 `shlex` 解析、不经 shell 执行），依次跑 `seed --phase 1`、`seed --phase 5`、10 条 `resolve`、`seed --phase 3`。结果 `diff -r governance` 与提交的 `governance/` **逐字节相同**（`decidedAt` 也相同，本机日期就是 2026-10-01）。所以没有手改。

同一副本里跑 `tokens:build`：`packages/tokens/dist` 只有 `tokens.json`、`tokens-lite.json` 的 `generatedAt` 不同，其余文件逐字节相同，说明 dist 与 `layout.json` 一致。`tokens.provisional` 的 `detail` 由 749 行变 747 行，去掉的恰好是 `layout.screen.height`、`layout.screen.width`，`fa5054151059` 就是新 `detail` 的 sha1 前 12 位。`repo-drift.test.ts`（阶段 0–5）通过。

### 新的 `decidedBy` 取值是否稳妥

- `checkPhase` 只把 `主会话（代为决定）` 算作待追认，新值与「设计负责人」一样视为已决定：有测试（`pending.test.ts` 新增 checkPhase 用例、`cli.test.ts` 新增 `resolve --by … → check` 通过用例），RED 日志里 2 条失败对应 schema 与 CLI 两处。
- `resolveItems` 的委托路径只认 `DELEGATED`（`pending.ts:176`），所以新值的决定与设计负责人本人的决定一样不会被 `resolve` 再次命中。这是报告 §4 已披露的行为，可以接受，但有两点缺口，见 Minor 4。
- 结论：**对当前用途是稳妥的**（不进待追认、不影响覆盖率与阶段门禁），但它没有任何技术栅栏——谁都能写这个值——所以要靠用法说明、交接 §5.7 与一条「哪些 id 带这个值」的钉住测试来约束（Minor 4）。

### Q5 的偏离

计划要求 Q5 取 A（`resolve exception.insufficient-attribution-evidence --phase 2 --status modified`）。实现方没有执行，理由是覆盖率只认最新为 `accepted` 的例外。我在 scratch 副本里复现：改成 `modified` 后总体 **99.4%（1808/1819）**、color 275/277，`#FFFFFF@0.5` 与 `#999999` 变成未覆盖；与 D-4（接受 99.5%）冲突。样本 `22765:49778` 的 `frameName` 只是数字 id、`componentMap` 里没有它，所以 `product-card.out-of-stock-mask` 并不参与比对，这与报告 §3 的解释一致。改成 `modified` 之后 CLI 也无法把它改回来（该 id 不在 pending，最新决定也不再是「主会话（代为决定）」）。按 D-3「不代为决定」，登记为待确认并说明缘由是正确的做法，没有产生不可逆的写入。

### 报告 §3 的 A′ 命令（试跑结果）

在 scratch 副本里执行了这两条命令（note 用简写文字）：

1. `resolve exception.insufficient-attribution-evidence --phase 2 --status accepted --by "Claude Code（设计负责人授权）" --note …`：成功；`decisions/phase-2.json` 追加 1 条决定（复制原有 `summary/detail/values/digest`，`status: accepted`，`decidedBy` 为新值），旧决定保留。
2. `resolve rules.p3r9Residual --phase 5 --status accepted --by … --note …`：成功，阶段 5 待确认为 0。

之后：`tokens:coverage` **仍是 99.5%（1810/1819）**；`check --phase 5` 无待确认（exit 0）；`check --phase 2` 的「代为决定待追认」由 20 条降为 19 条（该例外不再在列）；治理测试 93 条全过（含 `repo-drift`）。所以命令**正确、对覆盖率与门禁安全**。要注意的三点写在 Minor 5。

### 「组件状态」段核对（抽查远多于 8 项，均对得上）

对每个段：位置在第一个二级标题前、五个要点齐全、形状一致（脚本检查 26 个文件，全部通过）；所有 `demos.tsx:N` 引用的行都落在 `name:` 行上；无「因为/可能/预计」之类的推测措辞。逐项核对的事实：

| 组件 | 我核对的内容 |
|---|---|
| AddToCartBar | 契约 `:24`–`:27` 四个回调名、`AddToCartBar.tsx:17`–`:20`、变体 4/状态 2/示例 4、biz 浏览器测试 `:14/:21/:30/:38/:47`、阶段 1 验收 `:186`、阶段 3 任务 5 报告 `:150`（字节相同）——全部一致；「不符合 §2」成立（CONVENTIONS §2 要 `on<Target>Press`） |
| CouponCard | `CouponCard.tsx:34`–`:35`、`components.test.tsx:108`（静态渲染）与 browser `:95`（Tab+Enter）、CouponList `:376`/`:393` 经由本组件点到「去使用」「使用范围」、阶段 1 验收 `:185`——一致 |
| MindBelt / Price | `MindBelt.tsx:11`、`components.test.tsx:55/:62`；Price 契约与示例三者同名，且 integer 示例比契约变体多传 `unit="/件"`（这一细节也写对了） |
| CartItemGroup / CartSettleBar | `index.tsx:60`、`:30` 是 `SelectButtonOption`（`role="radio"`）；`:121`–`:128` 是受控 `value: item.quantity`；对照表 §3.16/§3.17 行号与 `table-verify.txt` 的 ok/bad 计数一致。有一处引用错误见 Minor 1 |
| CategoryHeader / CategoryView | `index.tsx:18` 用 `vars.categoryHeader.bgGradient`，而 `rules.md:26` 仍写 `vars.homeHeader.bgGradient`（段内已指出，见 Minor 6）；`interactions.test.tsx:68`–`:151` 的内容与「productPress、cartAdd 没有点击用例，subTagChange、sortChange 没有断言载荷」相符 |
| ProfileHeader | 契约 `:9`、`:75`、示例 `:46`、`index.tsx:14`、`profile-header.json:3/:22/:24/:33/:35/:44`；`grep -rn 黑金 ~/App/ddds/src` 为空；ddds `我的.tsx` 第 2 行「过期会员态」；`blocks.test.tsx:460` 只断言「不是会员绿」 |
| ProfileOrderBelt / PrimaryTemplate | 契约 `:9`（`badge: z.number()`）、`:21`（`cartBadge: z.union([number, string])`），「不符合 §7」成立；对照表第 455 行确实还写 375×812 |
| SecondaryTemplate / SheetTemplate | 示例 `:83/:90/:95/:100`、注释 `:88`–`:89`；Sheet `:7/:23/:36`、注释 `:21`–`:22`、`index.tsx:12` 的 `closeOverlay`；`blocks.test.tsx:247`；`page-view.test.tsx:106` 是夹具骨架 |
| OrderTimeline | `figma-nodes.txt` 第 428/435/463/574/674/699/713/736 行恰是「信息」帧 25708:175996 的 8 个模块，全文无时间轴；ddds `src/dev/pages/` 只有分类页、我的、购物车、首页，没有订单详情与提单页；`grep -rln 订单操作 ~/App/ddds/src` 为空 |
| ProductCard | 契约变体 6、状态 2、布局枚举 5；示例 `:19/:38/:60/:85/:102/:118/:135`；契约 `:54`–`:66`、`ProductCard.tsx:73/:75`、`callback-signatures.types.ts:49`–`:50`；7 张基准图都在；对照表 §2.6 第 114–123 行 10 行，`table-verify.txt` 的 5 一致/2 部分/3 不符 |
| PriceEstimate / ProductSummary / PromoBar / ServiceBar / CouponList / BottomActionBar | ddds `预估价明细/index.tsx:18` 是 `events: []`；字号 13→12、11→10 与 `rules.md:55`–`:56` 一致；各测试行 `:103/:110/:185/:201/:244/:251/:313/:322/:376/:393`、node 测试 `:399`–`:426` 全部对上；`favorite`、`assistant` 确实没有点击用例 |
| 「点击/键盘：无」的负面陈述 | `packages/blocks/test`、`packages/page/test` 里没有任何 `userEvent.tab/keyboard`；相关事件名（`categorySelect`、`sitePress`、`itemCheck`、`payPress` …）在测试里只出现在类型测试与无关的 ai-generate 夹具里 |
| 对照表 §3.13–§3.24 | 各节行号范围（331–333、343–345、355–356、366–368、378–380、390–392、402–403、413、423–424、434–435、445、455–457）逐一对上表格行；复验收原文里的 `:368`/`#FAFAFA`、`:389`/w3 h24 引用对得上 |

### 状态守卫

- 真实性（变异测试）：在 scratch 副本里删掉 `price`、`cart-header`、`templates/sheet` 三个 `rules.md` 的段，`status-pass.test.ts` 恰好失败 3 条（`Price`、`CartHeader`、`SheetTemplate`），报错写明缺哪份文件；恢复后 89 条全过。所以守卫对 biz、blocks 楼层、骨架都生效。
- biz 14、blocks 37 都是 draft（26 个新补 + 25 个原本就有标记），没有 draft 以外的契约，所以「非 draft 不许残留标记」那一支目前没有实例，这是现状而不是缺陷。
- 守卫只查标题子串（文件头注释已声明），不查五个要点的形状。

### 交接 §5.5 与 §5.7

- §5.5 新增条（`handoff.md:246`）：ddds 引用 `品控溯源/index.tsx:60`（`<div role="button">`）、`:62`（`margin: '9px 9px 0'`），`常见问题/index.tsx:25`（根节点）、`:41`（答案 `<p>`），`灵魂菜谱/index.tsx:44`（菜谱卡）、`:79`（菜谱名）都对上；两个测试组标题在 `blocks.test.tsx:228`、`:279`；`3b76a1d` 改的是 quality-traceability，`2abaee8` 改的是 faq 与 soul-recipe，也对。`OptionalPressable` 有事件时渲染 `Pressable`（`<button>`）、无事件时渲染 `<span>`，规则的前提成立。
- §5.7（`:257`）：原文 `--by <设计负责人|执行方（代为决定）>`，而 zod 枚举里从来没有「执行方（代为决定）」，更正是对的；新写的三个取值与 CLI 一致，并写明 D-3 之后「主会话（代为决定）」只剩历史记录。

## Strengths

1. **可复现的治理写入**：JSON 逐字节可由 CLI 命令重放；每条 `resolve` 都有原始输出；D-1…D-7 的 note 与计划逐字相同。
2. **Q5 处理得当**：没有盲目照做一个不可逆、会把覆盖率降到 99.4% 并与 D-4 冲突的写入；先在内存里模拟（脚本只读，产物入证据），再登记待确认并给出 A/A′/B/C；我独立复现了 99.4% 与 275/277。
3. **组件状态段质量很高**：形状一致、事实可点开核对，连「integer 示例比契约变体多传 unit」「示例 default 与契约无关、内容同 immersive」这类细节都写对；对复验收的机器核对结果引用到证据文件而不是自己编；没有推测措辞；缺口如实写成「转为 stable 的条件」。
4. **先写测试**：三份 RED 日志（模块不存在、2 条 decidedBy 失败、26 条状态段缺失）与 GREEN 日志的数字对得上。
5. **会变的内容带 digest**：`rules.touchTargetExceptions`、`component.profileMemberStatesWithoutSource` 带 `detail`+`digest`，T4/T9/T11 改内容再 seed 会重新提请，不会停在旧内容；触控例外还有与测试原文逐条比对的测试。
6. **文档与代码同步**：`layout.screen` 去掉 provisional 后 dist、阶段 1 种子、摘要、漂移守卫四处一致；§5.7 顺手纠正了一个原本就错的 `--by` 取值；交接与 CLI 用法说明都写了新取值的适用范围。
7. **证据齐全**：干净检出的全套 P1 日志、`summary.md` 与原始日志一致；报告如实标了 `DONE_WITH_CONCERNS`，偏离、顾虑、没有任务负责的三处 API 不符都写明了。

## Issues

### Critical

无。

### Important

无。

### Minor

1. **CartItemGroup 状态段引用了交接里不存在的规则**。`packages/blocks/src/cart-item-group/rules.md:6` 写「多选应为 checkbox 语义（交接 §5.5，复验收 §4 次要-6）」，但 `docs/handoff/2026-09-28-antigravity-handoff.md` 全文没有 checkbox、多选、勾选、单选这些词（我 grep 过），§5.5 没有这条规则。规则的真实出处只有复验收 §4 次要-6（`reacceptance.md:186`）。这个错误是从计划 G8（「交接 §5.5、P1-R11 … 多选用 checkbox 语义」）带来的。建议：本文件去掉「交接 §5.5」（`cart-settle-bar/rules.md:6` 已是只引次要-6 的正确写法）；要么把这条规则真的写进交接 §5.5，要么改计划 G8 的归属。
2. **ProfileServiceGrid 的「部分一致」是机器核对的误判**。`packages/blocks/src/profile-service-grid/rules.md:7` 写「部分一致（`我的.tsx:210`）」，引自 `table-verify.txt` 的 PARTIAL。但 ddds `我的.tsx:210` 是昵称行的注释，服务栏在 `:470` 起；PARTIAL 来自 `4`、`8` 之类数字的子串误命中，复验收原文对这一行也没有下过「部分一致」的结论。按本任务「只写能核实的事实」的标准，应写成「出处行号对不上（`我的.tsx:210` 是昵称行注释）」。
3. **触控例外镜像测试会「失败即放行」**。`tools/governance/test/seeds-phase5.test.ts:54`–`:67`：解析 `TOUCH_EXCEPTIONS` 用的正则要求字段顺序为 `match, axis?, allowMisses?, reason`。我在 scratch 副本里往测试文件加了 `NewBlockSwappedOrder: [{ reason: '…', match: '*' }]`（字段顺序不同），这条测试仍然通过（新条目没被解析出来，楼层数仍是 14，镜像与解析结果都是 21 条）。T4 要改 OrderActionBar 那条、T11 要重评两个订单楼层，正是这个测试要守的地方。建议加一句 `expect((body.match(/match:/g) ?? []).length).toBe(parsed.length)`，解析不出就失败。
4. **`decidedBy` 新值：没有钉住名单，也无法用 `resolve` 重新打开**。`tools/governance/src/pending.ts:37`：谁都可以带这个值写决定，而 `check` 不会提醒；现在只有 CLI 用法说明、交接 §5.7 与 note 约定来限制。（a）建议在 `seeds-phase5.test.ts` 或 `repo-drift.test.ts` 里钉住「当前带这个值的 id」名单（现在是 Q1、Q3、Q4，之后随 Q5–Q10 增加），让新增必须是有意识的改动；（b）`pending.ts:176` 的委托路径只认 `DELEGATED`，所以设计负责人若想推翻 Q1（`rules.statusBarModel`，无 digest）没有 CLI 路径，只能新增一个 id。报告 §4 已披露，但交接 §5.7 没写；要么在 §5.7 加一句，要么让委托路径也包含这个值（`checkPhase` 保持不变）。
5. **报告 §3 的 A′ 命令：正确、安全，但有三点要在修复轮一并处理**。（a）第 1 条写入的是**整条例外**（4 个取值：`#FFFFFF@0.5`、与 P3-R9 无关的 `#999999`——目前只靠这条例外算覆盖——以及两个已由变量精确命中的渐变），并把它从 `check --phase 2` 的「代为决定待追认」里拿掉，之后 `resolve` 再也找不到它；阶段 2 仍待确认的 `rules.phase2Exceptions` 本来就是让设计负责人逐条确认这些例外的。这与计划原授权的 A（`modified`）性质相同，不算越权，但 note 不能像报告里那样用「…」省略，要写明「本记录整体是 4 个取值的例外，状态仍为 accepted，只变更了决定人标注；#999999 与两个渐变不在本次复核范围」。（b）A′ 没有缩小例外清单，`roadmap.md:67` 的「未闭环」要保留（不要改成已闭环），同时改 `roadmap.md:31`（第 13 条里「没有执行，仍是待确认项」）、`seeds-phase5.ts` 文件头注释（`:5`–`:9`）与 T3 证据 README §1、§2 里关于 Q5 的措辞。（c）`rules.p3r9Residual` 的 summary 在 resolve 后会冻结在「所以没有执行…决定前的做法：不执行上面任何一条 resolve」，作为历史可以，但 note 里要写明「已按 A′ 执行，见 phase-2 决定」。
6. **一处已知的过时说法留在原处**。`packages/blocks/src/category-header/rules.md:26` 仍写 `vars.homeHeader.bgGradient`，实现是 `vars.categoryHeader.bgGradient`（`index.tsx:18`）；新段（`:7`）已指出，但同一文件 `:26` 的错误原文没改，而按计划 T8 会删掉 `home-header.bg-gradient`，到时这行指向一个不存在的变量。一行改动就能修，建议现在改，或在该行加「（过时，见上方组件状态）」。
7. **「组件状态」段里的事实会快速过期，没有任何机制提醒**。26 段里有大量行号与「无」的负面陈述；T4 会给其中 11 个楼层（CategoryHeader、CategoryView、CartHeader、CartItemGroup、CartSettleBar、ProfileHeader、ProfileOrderBelt、ProfileServiceGrid、CheckoutAddressDelivery、CheckoutPayBar、OrderTimeline）加点击→载荷用例、给 PrimaryTemplate 加 `tabChange` 点击用例，之后这些段的 (d) 就成了不实陈述；计划 T3 Step 5 写了「以后改动这些组件的任务要同步改这一段」，但 T4 的步骤没有提这件事（后面的任务里只有 T7 的步骤写了同步「组件状态」段）。建议把「同步更新组件状态段 (d)」写进 T4 的任务说明；另外交接 §5.5 新增的 `text-left`/`w-full` 规则目前也没有守卫（T3 报告 §9 说「留给 T4」，但计划 T4 的文件清单里没有这一项），需要控制者补进 T4。
8. **小问题合并**：（a）`rules.p3r9Residual` 的 summary（`seeds-phase5.ts:252`）写「脚本与输出见 …/t03-governance/」，脚本其实在同级 `../scripts/t03-q5-coverage-sim.mts`，`t03-governance/` 里只有日志；这一项仍在待确认，重新 seed 就能改；（b）`seeds-phase5.test.ts:12` 的常量 `PENDING` 现在装着已决定的 Q1/Q3/Q4，改个名（例如 `Q_ITEMS`）更不容易误导；（c）`pending.ts:37` 的枚举里 `'主会话（代为决定）'` 仍是字面量而不是 `DELEGATED`（`:7` 的注释正是为避免重复字面量而设），新值也是字面量，建议提成常量。

## Assessment

**符合性：通过。** 计划 Task 3 的每一步与控制者的补充要求都落地了；偏离只有一处（Q5 未执行），有独立复现的证据、没有产生任何写入，且控制者已裁定 A′ 留到修复轮。`--by` 枚举的扩充是控制者要求的，测试先行、语义清晰。

**质量：通过。** 我最担心的两件事——治理 JSON 是否手改、状态段里的事实是否编造——都查实了：JSON 由 CLI 命令重放后与提交逐字节相同，抽查了二十多处 `文件:行` 与负面陈述，只发现一处引用错误（Minor 1）和一处误引机器标签（Minor 2）。状态守卫经变异测试证明是真的，覆盖 biz、楼层与骨架。

**给控制者的补充（不属于 T3 的缺陷）：**
- A′ 的两条命令可以执行（顺序不限）；执行时把 Minor 5 的三点带上，并同步路线图、种子注释与证据 README。
- 三处 API 不符（AddToCartBar 回调名 §2；ProfileOrderBelt `items[].badge: number` 与 PrimaryTemplate `cartBadge` 违反 §7）在计划里没有任务负责（我在计划里 grep 过 `cartBadge`、`ProfileOrderBelt`、`onAdd`），报告 §13.4 已提出；需要你决定是否排进 T9（我的页）或单独一个任务。
- T4 的任务说明要补：同步组件状态段 (d)；`TOUCH_EXCEPTIONS` 改动同时改 `seeds-phase5.ts` 的 `TOUCH_TARGET_EXCEPTIONS` 并重新 seed、再用授权标注 `resolve` 一次（`rules.touchTargetExceptions` 带 digest，会回到待确认）；§5.5 新规则的守卫。
- 报告 §13.5 里另一条观察（阶段 1 楼层与 Secondary/Sheet 骨架契约的 `figma.file` 是 `An7YbG0EWIpL2ha3r1Wd0B`，不是 DDMC APP UI Kits 的 `AJikPirZmrpaP59L6Gqhnn`）我复核为真，留给 T14 对照时处理。
