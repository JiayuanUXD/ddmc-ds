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
| `audit/` | 卡片型按钮审计：守卫同一判据下 blocks 全部楼层 141 个、biz 全部契约 59 个卡片型按钮的对齐与宽度写法（`../scripts/t04-card-audit-*.tsx`，当时运行的历史记录，不改；判据现在在 `packages/ui/test/card-buttons.ts`，见「修复轮 1」） |
| `counterproof/` | 反证：撤掉 Faq、SoulRecipe 的 `text-left`/`w-full` 后卡片守卫失败；biz 契约推导守卫对一个故意写坏的组件失败；AddToCartBar 改名前的实现 + 新测试 = RED（都在干净检出的临时副本里做，做完还原） |
| `gates/` | 干净检出上的 P1 全套门禁（`../scripts/p1-gates.sh`） |
| `commit.txt` | 被干净检出验证的提交号 |
| `fix1/` | 修复轮 1（`d66460a`）的证据：`tdd/`、`icon-warning/`、`counterproof/`、`gates/`、`commit.txt`，见文末「修复轮 1」 |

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

## 修复轮 1（2026-10-08；评审 `task-T4-review.md` 的 I-1、M-1–M-8 与「观察」，按主会话裁定 1–10；提交 `d66460a`）

改了什么（逐条的说明在各组件 rules.md「组件状态」与任务报告「修复轮 1」一节）：

- I-1：ProductGallery、ProductSummary、PromoBar、ServiceBar、ReviewArea、IngredientNutrition 加进 `COVERED_BLOCKS`，14 条用例（`packages/blocks/test/browser/event-payloads.test.tsx:151`–`:168`），点击、键盘两组各自执行。补用例时修了两处：IngredientNutrition 说明图标由没有名称的 `span role="button"` 改为 `OptionalPressable`、`aria-label="营养特征说明"`；ReviewArea 点赞的点击与 Enter 冒泡到精选评价卡、多发 `reviewPress`，改为卡片只处理落在自己身上的激活。
- M-1：两份卡片守卫的头注释写明长内容卡片的铺满由 `packages/blocks/test/browser/blocks.test.tsx:228` 一组短文案用例守（`:244` PromoBar、`:251` ServiceBar、`:260` QualityTraceability、`:267` Faq）；铺满一臂的反证见下 ①②。
- M-3：CartItemGroup 根节点加 `isolate`（`packages/blocks/test/browser/blocks.test.tsx:506` 钉住）。
- M-4：例外表不改；`packages/blocks/test/browser/touch-targets.test.tsx:354`、`:359` 断言 CheckoutAddressDelivery default 地址行、OrderActionBar「更多」的探针一个都不落在别处，两份 rules.md 改为「由测试钉住」；反证见下 ③④。
- M-5：AddToCartBar、ProfileOrderBelt、PrimaryTemplate 的「组件状态」(a) 补提交号 `eb98340`。
- M-7：ModuleTitle 绑定 `onPress` 后按变体给 `aria-label`（「今日疯抢」），`packages/biz/test/browser/titles.test.tsx:82` 按 role + 名称找。

| 路径 | 内容 |
|---|---|
| `fix1/tdd/1-red-blocks-browser.log` | 先写测试、改实现之前（RED），blocks 浏览器三个文件：5 条失败——CartItemGroup「清空失效商品」的 `z-sticky` 盖过楼层前面的 `z-sticky` 遮罩（M-3）；ReviewArea 点赞点击 `called 2 times`、Enter `3 times`（冒泡到精选评价卡）；IngredientNutrition「营养特征说明」点击与 Enter 都找不到目标（没有可访问名称）。新加的其余 24 条点击/键盘用例与 3 条触控钉住用例一开始就通过（行为本来就对；钉住用例能失败的反证见下 ③④） |
| `fix1/tdd/1-red-biz-titles.log` | RED：ModuleTitle 按 role + 名称「今日疯抢」找不到按钮，1 条失败 |
| `fix1/tdd/2-green-*.log` | 改完之后（GREEN）：同样两条命令 334、11 条全过；blocks 全量 846、biz 全量 372、docs 全量 973、structure 1260 全过；`pnpm -r run typecheck` 通过 |
| `fix1/icon-warning/` | 文档站日志里 `[Icon] 未找到图标：name="Cart" size=24` 的来源（见下） |
| `fix1/counterproof/` | 反证（`../scripts/t04-fix1-counterproof.sh`），见下 |
| `fix1/gates/` | 干净检出 `d66460a` 上的 P1 全套门禁，摘要 `fix1/gates/summary.md` |
| `fix1/commit.txt` | 被干净检出验证的提交号 |

### M-2：主会话裁定

主会话裁定：接手 T4 给 ui 的 CartButton、QuantityControl、LocationBar（以及 Button）加的 `text-center`/`text-left` 是显式的对齐声明，计算值与 API 都不变，不触发 G7（「本计划改过的组件一律 draft」），不降级——CartButton、QuantityControl、LocationBar 的契约仍为 `stable`。

### M-6：卡片判据只留一份

判据现在在 `packages/ui/test/card-buttons.ts`（只导出 `cardButtonProblems`），`packages/blocks/test/browser/card-buttons.test.tsx`、`packages/biz/test/browser/card-buttons.test.tsx` 两份守卫都按相对路径引用它（依赖方向 ui ← biz ← blocks 不变）；测试文件里原来的导出与没人用的 `cards` 返回值删掉了。`../scripts/t04-card-audit-blocks.tsx`、`t04-card-audit-biz.tsx` 是主提交当时运行审计的历史记录，不改。

### 文档站的 `[Icon] 未找到图标：name="Cart" size=24`（评审「观察」）

不是缺陷，是测试故意制造的：`apps/docs/test/icon-safety-net-counterproof.test.tsx` 这个反证 project 从真实图标子集里剔除 `Cart`，再渲染 Icon「basic」示例，断言缺的恰好只有这一个。单独跑这个 project 只出现这一行告警（`fix1/icon-warning/1-counterproof-project.log`）；单独跑 `icon-safety-net` 只出现 Icon「unknown-fallback」示例故意用的 `name="__demo_unknown__"` 那一行（`2-safety-net-project.log`）。已在该测试文件头注释里写明。同一段日志里的 `[Unhandled error] TypeError: text.replace is not a function` 也是测试故意喂的坏数据（`../t01-gates/README.md` 第 4 条）。

### 反证（`fix1/counterproof/`，`../scripts/t04-fix1-counterproof.sh`）

在干净检出 `d66460a`（门禁跑完之后）的临时副本里逐个做，每做完一个就还原、删掉失败截图、核对 `git status` 为空，最后删掉副本：

| # | 改了什么（`*.diff`） | 结果 |
|---|---|---|
| ⓪ M-6 | 判据移到共享模块后，原反证 ① 原样重跑：撤掉 Faq 的 `w-full text-left`、SoulRecipe 菜谱卡的 `text-left` | 楼层卡片守卫 2 条失败：Faq／default、SoulRecipe／default，都是「text-align 是 center（继承自 `<button>` 默认值…）」，与主提交时的反证 ① 相同 |
| ① M-1 | 去掉 CategoryHeader 搜索条的 `w-full` | 楼层卡片守卫 1 条失败：「请输入商品名称」宽 134.0px，父元素（block）内容宽 372.0px——按内容收缩了 |
| ② M-1 | 去掉 AddToCartBar 主按钮的 `fullWidth` | biz 卡片守卫 4 条失败（default、empty-cart、out-of-stock、favorited）：「加入购物车」宽 128.0px／「到货提醒」宽 112.0px，父元素（block）内容宽 215.0px——按内容收缩了 |
| ③ M-4 | CheckoutAddressDelivery 两行之间的 `gap` 由 `space.10` 改成 `space.0` | 钉住的用例（`touch-targets.test.tsx:354`）失败：default 地址行底部 2 个探针 `[19, 71]`、`[371, 71]` 落在别处；主循环里的 CheckoutAddressDelivery／default **照样通过**（楼层例外 `allowMisses: 2` 把它吸收了，正是 M-4 说的漏洞）。主循环的 empty-address 也失败（3/5 个探针，超过 2） |
| ④ M-4 | OrderActionBar 底部按钮区 `justify-between` 改成 `justify-start`（右侧按钮组紧贴「更多」） | 钉住的两条（`:359`，pending-sort、in-transit）失败：「更多」热区右侧 2 个探针落在第一个按钮上；主循环里这两个变体**照样通过**（`'*'` 例外 `allowMisses: 2`） |

### 干净检出上的门禁（`fix1/gates/`，`fix1/commit.txt` = `d66460a`）

按 P2：本工作树打 bundle，克隆到会话 scratchpad，`../scripts/p1-gates.sh` 跑 P1 全套（含 g2b），跑完删除克隆与 bundle。摘要 `fix1/gates/summary.md`：
g0–g9 exit 0；g3 `pnpm -r --no-bail run test` 187 个测试文件 / 6213 个用例，失败 0（比 `eb98340` 多 53 个：blocks +52、biz +1）；g4 494 个文件；g5 7 页；g7/g8 导出都 ≤ 2253 KB（home 2131 KB 最大）；
g10 阶段 0–3 有待确认项（exit 1，正常），阶段 4、5 没有待确认项，没有「内容已经漂移」「尚未写入阶段」；g11 覆盖率 99.5%（1810/1819）；g12 为空；g12b 没有失败截图。
