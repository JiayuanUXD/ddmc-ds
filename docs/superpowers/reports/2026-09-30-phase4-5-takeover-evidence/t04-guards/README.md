# 接手 T4 证据：守卫补强与行为测试基建

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 4，加主会话补充说明 `.superpowers/sdd/2026-09-30-phase4-5-takeover/task-T4-notes.md` 第二节 1–9 条与附第 10 条。
本目录的日志都是当次命令的原始输出（`../scripts/t04-log.sh` 写的：开头三行是命令、检出和提交号、开始时间，结尾是 `exit=`）。检出一栏写「提交 `b815b30` + 工作区改动」的，是提交前在工作树里跑的；
干净检出上的门禁见 `gates/`，被验证的提交号在 `commit.txt`。

## 目录

| 路径 | 内容 |
|---|---|
| `tdd/1-red-*.log` | 先写测试、改实现之前的运行（RED）。`1-red-blocks.log`：blocks 全量，46 条失败（卡片型按钮守卫 42 个变体、触控探针 4 个变体：OrderActionBar 的 pending-sort/in-transit「更多」28×44、CartItemGroup with-expired「清空失效商品」、CheckoutAddressDelivery empty-address 地址行）；`1-red-biz-card-buttons.log`：biz 卡片型按钮守卫 27 个变体失败；`1-red-biz-no-callback-guard.log`：biz 契约推导守卫 32 条一开始就全过（biz 没有违规，守卫本身的反证见 `counterproof/`）；`1-red-page.log`：只弹 toast 守卫与真实页面 tab 切换一开始就通过（行为本来就对，测试是补的基建）；`1-red-docs-tokens-categories.log`：`PendingBadge` 没导出，测试文件导入失败；`1-red-governance.log`：触控例外镜像测试 2 条失败（改了 OrderActionBar 的原因）；`1-red-badge-shape.log`：ProfileOrderBelt、PrimaryTemplate 的角标形状 4 条失败 |
| `tdd/2-green-*.log` | 改完之后同样的命令（GREEN），外加结构测试 |
| `tdd/diag-card-literal-blocks.*` | 卡片型按钮判据的对照：按「原生 `<button>` 或 role=button、任何计算 display 为块级的后代」字面判据跑的一次诊断（146 条不合格，比守卫实际用的判据多 20 条：tab/radio 控件与只有图片/图标的按钮）。守卫为什么收窄见任务报告 |
| `tdd/m7-planned-component-count.log` | M7：`ec2de0d`、`0ebfd28`、`fc29499`（与 `b815b30`）的 `packages/tokens/dist/tokens.json` 里带结构化 `plannedComponent` 的变量都是 0 个（`../scripts/t04-planned-component-count.sh`） |
| `cli/` | 治理 CLI 的每条命令（阶段 2 seed；阶段 5 seed → 回到待确认 → 按授权 resolve → check 干净） |
| `baselines/` | 截图基准：10 张有意变化的说明（`baselines.md`）、更新前的全量运行、`-u` 更新日志 |
| `audit/` | 卡片型按钮审计：守卫同一判据下 blocks 全部楼层 141 个、biz 全部契约 59 个卡片型按钮的对齐与宽度写法（`../scripts/t04-card-audit-*.tsx`） |
| `counterproof/` | 反证：撤掉 Faq、SoulRecipe 的 `text-left`/`w-full` 后卡片守卫失败；biz 契约推导守卫对一个故意写坏的组件失败；AddToCartBar 改名前的实现 + 新测试 = RED（都在干净检出的临时副本里做，做完还原） |
| `gates/` | 干净检出上的 P1 全套门禁（`../scripts/p1-gates.sh`） |
| `commit.txt` | 被干净检出验证的提交号 |
