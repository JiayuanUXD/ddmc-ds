# 接手 T4 证据：守卫补强与行为测试基建

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 4，加主会话补充说明 `.superpowers/sdd/2026-09-30-phase4-5-takeover/task-T4-notes.md` 第二节 1–9 条与附第 10 条。
本目录的日志都是当次命令的原始输出（`../scripts/t04-log.sh` 写的：开头三行是命令、检出和提交号、开始时间，结尾是 `exit=`）。检出一栏写「提交 `b815b30` + 工作区改动」的，是提交前在工作树里跑的；
干净检出上的门禁见 `gates/`，被验证的提交号在 `commit.txt`。

## 目录

| 路径 | 内容 |
|---|---|
| `tdd/1-red-*.log` | 先写测试、改实现之前的运行（RED）。`1-red-blocks.log`：blocks 全量，46 条失败（卡片型按钮守卫 42 个变体、触控探针 4 个变体：OrderActionBar 的 pending-sort/in-transit「更多」28×44、CartItemGroup with-expired「清空失效商品」、CheckoutAddressDelivery empty-address 地址行）；`1-red-biz-card-buttons.log`：biz 卡片型按钮守卫 27 个变体失败；`1-red-biz-no-callback-guard.log`：biz 契约推导守卫 32 条一开始就全过（biz 没有违规，守卫本身的反证见 `counterproof/`）；`1-red-page.log`：只弹 toast 守卫与真实页面 tab 切换一开始就通过（行为本来就对，测试是补的基建）；`1-red-docs-tokens-categories.log`：`PendingBadge` 没导出，测试文件导入失败；`1-red-governance.log`：触控例外镜像测试 2 条失败（改了 OrderActionBar 的原因）；`1-red-badge-shape.log`：ProfileOrderBelt、PrimaryTemplate 的角标形状 4 条失败 |
| `tdd/2-green-*.log` | 改完之后同样的命令（GREEN），外加结构测试 |
| `tdd/diag-card-literal-blocks.*` | 卡片型按钮判据的对照：在实现修改之前，按「原生 `<button>` 或 role=button、任何计算 display 为块级的后代」的字面判据跑的一次诊断：楼层里不合格的按钮 149 个（`.txt` 每行一个），守卫实际用的判据是 129 个（`1-red-blocks.log`），多出的 20 个是 tab、radio 控件与只装图片或只有图标的按钮。守卫为什么这样收窄见任务报告 |
| `tdd/m7-planned-component-count.log` | M7：`ec2de0d`、`0ebfd28`、`fc29499`（与 `b815b30`）的 `packages/tokens/dist/tokens.json` 里带结构化 `plannedComponent` 的变量都是 0 个（`../scripts/t04-planned-component-count.sh`） |
| `cli/` | 治理 CLI 的每条命令（阶段 2 seed；阶段 5 seed → 回到待确认 → 按授权 resolve → check 干净） |
| `baselines/` | 截图基准：10 张有意变化的说明（`baselines.md`）、更新前的全量运行、`-u` 更新日志 |
| `audit/` | 卡片型按钮审计：守卫同一判据下 blocks 全部楼层 141 个、biz 全部契约 59 个卡片型按钮的对齐与宽度写法（`../scripts/t04-card-audit-*.tsx`） |
| `counterproof/` | 反证：撤掉 Faq、SoulRecipe 的 `text-left`/`w-full` 后卡片守卫失败；biz 契约推导守卫对一个故意写坏的组件失败；AddToCartBar 改名前的实现 + 新测试 = RED（都在干净检出的临时副本里做，做完还原） |
| `gates/` | 干净检出上的 P1 全套门禁（`../scripts/p1-gates.sh`） |
| `commit.txt` | 被干净检出验证的提交号 |

## 反证（`counterproof/`，`../scripts/t04-counterproof.sh`）

在干净检出（`eb98340`，门禁跑完之后）的临时副本里逐个做，每做完一个就 `git checkout` 还原、核对 `git status` 为空，最后删掉副本：

| # | 改了什么（`*.diff`/`*.stat`） | 结果 |
|---|---|---|
| ① | 撤掉接手 T2 修复轮给 Faq 加的 `w-full text-left`、给 SoulRecipe 菜谱卡加的 `text-left` | 卡片型按钮守卫 2 条失败：Faq／default、SoulRecipe／default，都是「text-align 是 center（继承自 `<button>` 默认值）」（`1-card-guard-without-t2-fix.log`）。Faq 的宽度这一条没报：默认变体的回答很长，按钮不加 `w-full` 也会占满——宽度收缩由 `packages/blocks/test/browser/blocks.test.tsx` 里用短文案的「卡片宽度铺满容器」用例守 |
| ② | 让 OrderActionBar 的「更多」不管有没有绑定都拿到回调（只在 pending-sort、in-transit 出现） | 「事件全部未绑定时不渲染可交互控件」2 条失败：in-transit、pending-sort；第一个变体 pending-pay 仍通过——原来只看第一个变体的守卫看不到这个问题（`2-no-handler-all-variants.log`） |
| ③ | 让 MindBelt 不管有没有 `onPress` 都渲染成按钮 | biz 契约推导守卫 1 条失败：MindBelt／default（`3-biz-guard-mindbelt-always-button.log`） |
| ④ | AddToCartBar 的实现、契约、示例与 BottomActionBar 换回改名前（`b815b30`）的写法，测试保持现在的写法 | 这就是改名的 RED：`pnpm --filter @ddmc-ds/biz run typecheck` 报 TS2322/TS2339（`onPress` 等不存在），浏览器用例 8 条失败（`4-red-*.log`） |

## 干净检出上的门禁（`gates/`，`commit.txt` = `eb98340`）

按 P2：本工作树打 bundle，克隆到会话 scratchpad，`../scripts/p1-gates.sh` 跑 P1 全套（含 g2b），跑完删除克隆与 bundle。摘要 `gates/summary.md`：
g0–g9 exit 0；g3 `pnpm -r --no-bail run test` 187 个测试文件 / 6160 个用例，失败 0；g4 494 个文件；g5 7 页；g7/g8 导出都 ≤ 2253 KB（home 2131 KB 最大）；
g10 阶段 0–3 有待确认项（exit 1，正常），阶段 4、5 没有待确认项，没有「内容已经漂移」「尚未写入阶段」；g11 覆盖率 99.5%（1810/1819）；g12 为空；g12b 没有失败截图。

## 更正

主提交 `eb98340` 的提交说明写「COVERED_BLOCKS 15 个楼层、38 条用例」，用例数写错了：`packages/blocks/test/browser/event-payloads.test.tsx` 的 `CASES` 是 43 条
（该文件 142 个测试 = 完整性 56 个 + 点击 43 个 + 键盘 43 个，`tdd/2-green-blocks.log`）。
