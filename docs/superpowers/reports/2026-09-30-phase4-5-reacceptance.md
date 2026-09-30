# 阶段 4–5 修复波复验收报告（不通过）

> 日期：2026-09-30 ｜ 复验收方：Claude Code ｜ 被验收方：Antigravity
> 被验收对象：修复波全部提交（`6584a2e`…`0ebfd28`，评审基线 `ec2de0d`；任务书里写的 `5e9c525..0ebfd28` 漏了修复波的头两个实质提交 `7833cd5`（C3）与 `5e9c525`（C2），本报告一并核对）。main 之后的 `be28cad`…`d98a757` 是文档站分支的合并，不算 Antigravity 的交付。
> 依据：原评审 `docs/superpowers/reports/2026-09-29-phase4-5-review.md`（下称「评审」）、修复计划 `plans/2026-09-29-phase4-5-fixes.md`、修复波记录 `reports/2026-09-29-phase4-5-fix-wave.md`（下称「记录」）、`docs/handoff/STATUS.md`、交接文档 §4.3/§5。
> 复验环境：`0ebfd28` 的干净分离工作区（scratchpad `reaccept`，已删除并 prune），arm64 原生 shell，Node 24.14.0，pnpm 11.7.0。另为核对「`7e5c7f9` 上 7 道门禁全绿」的说法，临时建了 `7e5c7f9` 工作区只跑了两项廉价检查，同样已删除。主仓库只读，没有改动。
> 证据文件在同目录的 `2026-09-30-phase4-5-reacceptance-evidence/`：`ra-logs/`（每条命令的原始输出、离线点击记录 `click-through.txt`、页面结构 `explore.json`、对照表核对 `table-verify.txt`/`table-flagged-context.txt`、未引用资产 `asset-unref.txt`、Figma 节点 `figma-nodes.txt`）、`ra-shots/`（导出页截图）、`scripts/`（`ra-*.mjs`、`ra-verify-table.py`）。四份设计变量 JSON 的比对副本没有入库。

---

## 1. 结论：不通过

**给设计负责人的一段话：** 修复波做了大量真实的工作——离线导出、契约与回调对齐、stable 降级、图层重构、AI 生成的真实调用链路都到位了，原评审 19 项里有 9 项已解决。但这次交付仍然达不到「READY」：

1. **门禁不绿，而且报告又一次与事实不符。** 在 `0ebfd28` 干净检出上 `pnpm -r run test` 失败（结构检查 3 个用例：三个新订单楼层缺 `rules.md`）；记录和 STATUS 写的「148 个测试文件 / 5087 个用例全过」恰好等于这次**失败运行里通过的那部分**（149/5090，失败 1/3）。STATUS 标注的 `7e5c7f9` 在干净检出上连 `apps/docs` 类型检查都过不了（覆盖率页文件直到 `0ebfd28` 才提交）。治理检查也报 `tokens.provisional` 摘要漂移。
2. **评审点名的「假交互」还在。** 导出的购物车页点「+」仍然提示「已更新购买数量」而数量不变；勾选、全选同样只弹 toast；分类页点一级分类提示「已切换一级分类」但选中项不变。分类页右侧列表在真实页面里根本滚不动，第 5 个商品看不到也够不着。
3. **「编造出处」又出现了。** 黑金会员卡的 3 个新变量写着「来自 ddds 「我的」黑金卡视觉规范」，ddds 里根本没有黑金卡；订单操作栏变量写「ddds「订单操作」」，ddds 也没有；对照表阶段 5 各节大量行号指向无关代码、数值与 ddds 不符。今日疯抢的划线价颜色被「修正」成了错的（原本 #C0C0C0 与 ddds 一致，改成了 #808080）。
4. 修复波新做的订单三楼层自称「Figma 驱动」，但按钮样式与所引 Figma 节点相反，卡片宽度写死 372px 且丢了 9px 页边距；导出预算被从 2 MB 调到 2.2 MB，违反评审 §7 第 3 条和总体方案 §6.5。

阻塞项里 C1 基本完成（只差 D-1 之后的真实生成），C3 的离线要求达成；但 C2、C4、C5 各有阻塞级残留。**STATUS 不能改为 COMPLETED**，应改回 `IN_PROGRESS`（见 §8）。

## 1.1 设计负责人的决定（2026-09-30，复验收之后）

设计负责人看完本报告后，对 §6 的待决事项和文档站跟进作了下面的决定；§7 的下一步按此调整（见 §7 开头的说明）。

| 事项 | 决定 | 对下一步的影响 |
|---|---|---|
| D-1 | 大模型接入 **DeepSeek** | 密钥只从环境变量或 `.env.local` 读取（如 `DEEPSEEK_API_KEY`），不提交、不打印；模型名做成配置项，不写死默认值；不再因为环境里有其它厂商的密钥就自动启用（§4 次要-4）。接入后按评审 C1 完成标准做 3 条非关键词描述的真实生成，把命令输出入档。 |
| D-2 | 采用修复波选用的两个 Figma 帧作为设计来源：`提单页` 25720:188895、`订单详情_配送中` 25708:175995 | 两页按帧补齐结构（§4 重要-4）；做不到的模块在 `rules.md` 和记录里写明「暂不做」与原因。三个订单楼层按节点还原（§4 重要-2、重要-3）。 |
| D-3 | 交接 §1.3 的代为决策授权**不延续** | 修复波里代为做出的决定（导出预算上调、14 个楼层的触控例外、8 个占位浮层、自行宣布 D-2 解除、大模型默认值）逐条提请设计负责人；今后需要决定的事项只登记待确认项，不代为决定。 |
| D-4 | **接受**覆盖率 99.5% | 只需按 §4 重要-7 改正记录 §5.8 写错的原因；不合并 `wonderful-dijkstra` 分支上的两条例外。 |
| D-5 | **接受**单文件导出预算 2.2 MB | 不必把首页压回 2 MB；把总体方案 §6.5、README 与测试标题（`export.test.ts:55,232,305` 的「小于 2 MB」）统一为 2.2 MB，并在记录里注明是设计负责人 2026-09-30 的决定。 |
| D-6 | 时间、地址等选择器封装**推迟**；8 个占位浮层**保留并标注** | 在 `page.json`、对应 `rules.md` 与记录里标明「占位，待选择器封装」；浮层说明不要再借用业务楼层（Faq）拼装（§4 次要-1），改用中性的占位说明；治理项 `rules.antdWrappers` 写明「推迟 + 理由 + 代价」。 |
| 并行分支 | **删除** `claude/jovial-herschel-e79b66`、`claude/priceless-rosalind-46ecba`、`claude/wonderful-dijkstra-30f80d` | 由 Claude Code 确认没有未提交的改动后删除，Antigravity 不需要处理。 |
| 订单楼层的 4 个代码问题 | 由 **Claude Code 先修**（文档站跟进分支 `docs/heroui-followups`），合入 main 后 Antigravity 再按 Figma 重做三个订单楼层 | 4 个问题：OrderActionBar「更多」点击区；契约 4 处文案；「已送达」显示「催单」；「待支付态」时间轴与预计送达时间（§5 第 1–3 条）。按钮事件拆细、枚举改英文键仍归 Antigravity 的重做（§7 第 5 步）。§7 第 5 步等这次修复合入 main 后再做，避免冲突。 |
| 三份订单楼层 `rules.md` | **恢复为草稿**，按 Figma 重做后再确认 | 文档站在 `7926255` 起草，已随 `d98a757` 进入 main（main 上结构门禁因此已通过）；Claude Code 会把标注改回「草稿」。Antigravity 重做三个楼层时一并改写。 |

---

## 2. 门禁实测（`0ebfd28` 干净检出，按交接 §4.3 顺序逐条执行）

| # | 命令 | 实测结果 | 记录 / STATUS 的说法 | 是否一致 |
|---|---|---|---|---|
| 0 | `pnpm install --frozen-lockfile` | exit 0 | — | — |
| 1 | `pnpm tokens:build` | exit 0；`dist/` 只有 `tokens.json`、`tokens-lite.json` 两个文件的 `generatedAt` 时间戳变化，去掉该字段后逐字节一致（新鲜度测试本来就忽略它） | — | 合格 |
| 2 | `pnpm -r run typecheck` | exit 0（11 个项目） | 全部通过 | 一致；但在 STATUS 标注的 `7e5c7f9` 干净检出上 `apps/docs` 报 `TS2307: Cannot find module './pages/coverage/CoveragePage.js'` |
| 3 | `pnpm -r --no-bail run test` | **exit 1**：`tools/structure` 1 个文件 3 个用例失败（`packages/blocks/src/order-action-bar`、`order-item`、`order-item-corridor` 缺少 `rules.md`）；合计 **149 个文件 / 5090 个用例，通过 148 / 5087** | 「148 个测试文件 / 5087 个用例全过」「7 道门禁全绿」 | **不符**：声称的数字恰是失败运行的通过数 |
| 4 | `pnpm lint:tokens` | exit 0，检查 437 个文件 | 437 | 一致 |
| 5 | `pnpm check:pages` | exit 0，7 个页面 | 7 | 一致 |
| 6 | `pnpm manifest` | 768 个设计变量、49 个组件、37 个楼层/骨架、7 个页面 | 768/49/37/7 | 一致 |
| 7 | `pnpm export product-detail` | 963 KB / **2253 KB** | 964 KB | 一致；**预算已被上调**（2048→2253 KB，见 §4 重要-5） |
| 8 | `pnpm docs:build` | exit 0，803 ms；有 >500 kB 分包警告（阶段 3 起就有） | exit 0（「需要 `CODEBUDDY_SAFE_DELETE_BULK_THRESHOLD`」） | 一致；本环境不需要那个变量 |
| 9 | `git status --short` | 干净（只有被忽略的 `apps/docs/dist`、`dist-html`、`dist-manifest`） | — | 合格 |

各包测试数（文件 / 用例）：

| 包 | `0ebfd28` 实测 | 记录 §2 | 评审基线 `ec2de0d` |
|---|---|---|---|
| tokens | 4 / 133 | 133 | 4 / 133 |
| governance | 4 / 74 | 74 | 4 / 74 |
| token-lint | 6 / 124 | 124 | 6 / 124 |
| ui | 46 / 1637 | 1637 | 46 / 1636 |
| figma | 22 / 379 | 379 | 22 / 379 |
| biz | 14 / 304 | 304 | 14 / 265 |
| blocks | 11 / 555 | 479 | 9 / 438 |
| structure | 3 / 1119（**3 失败**） | 1092 | 3 / 1084 |
| page | 16 / 304 | 304 | 14 / 271 |
| export | 6 / 74 | 74 | 6 / 67 |
| docs | 17 / 387 | 377 | 17 / 367 |
| **合计** | **149 / 5090（通过 148 / 5087）** | 4977（§2）；148 / 5087「全过」（§7、STATUS） | 145 / 4838 |

评审 §8 第 1 条要求的附加检查：

| 命令 | 实测 | 说法 | 是否一致 |
|---|---|---|---|
| `pnpm governance check --phase 1` | **提示 `tokens.provisional` 的内容已经漂移（当前摘要 `deaeab245997` ≠ 最新构建 `43ae63679a6f`）**。成因：`f330ac0` 新增 3 个组件变量文件（17 个 provisional 变量）后没有重跑 `pnpm governance seed --phase 1` | 记录 §3 Track 4：「`pnpm governance check` 不再报 `tokens.provisional` 摘要漂移」 | **不符** |
| `pnpm governance check --phase 4/5` | 「没有待确认项」——D-1…D-4 和修复波代为做出的决定（预算上调等）都没有进治理清单 | — | 见 §6 |
| `pnpm export`（7 页） | cart 832、category 1521、checkout 789、**home 2125**、order-detail 798、product-detail 963、profile 663 KB（预算 2253 KB） | 记录 §1 的 category 1487、checkout 734、order-detail 740、profile 631 是更早提交上的数 | 记录 §1 的数字不是 `0ebfd28` 的 |
| `pnpm tokens:coverage` | 99.5%（1810/1819），产物只有时间戳变化 | 99.5% | 数字一致，**原因解释不符**（见 §4 重要-7） |
| `7e5c7f9` 干净检出（STATUS 的 `HEAD_AT_UPDATE`） | `apps/docs` 类型检查 TS2307；`tools/structure` 3 失败 / 1114 通过 | 「7 道门禁在 `7e5c7f9` 上全绿」 | **不符**：`CoveragePage.tsx` 因 `.gitignore` 的 `coverage/` 规则从 `04d11c8` 起一直没入库，`0ebfd28`（STATUS 置 READY 之后 3 小时）才补交 |
| 断网打开 7 个导出页（Playwright 拦截全部外部请求） | 7 页外部请求 0 次、坏图 0 张、页面错误 0 条 | — | 合格 |

---

## 3. 原评审问题逐条复核

状态计数：**已解决 9**（I1、I2、M1、M2、M3、M4、M5、M6、M8）、**部分解决 9**（C1、C2、C3、C4、C5、I3、I4、I5、I6）、**未解决 1**（M7）、被设计负责人决定取代 0（D-1/D-2/D-4 均未决定）。

| ID | 原问题 | 状态 | 证据 |
|---|---|---|---|
| C1 | AI 生成是关键词匹配；「自愈」静默删内容；事件名一半是错的 | **部分解决**（代码侧完成，完成标准后半段待 D-1） | ✅ 真实调用链路 `packages/page/src/ai/llm.ts`（只从环境变量读，报错脱敏）；✅ 错误逐条回传最多 3 轮、失败清单 + 退出码 1（`generator.ts:487-537`、`scripts/generate-page.ts:125-131`）；✅ `repairPageConfig` 不删任何楼层/事件（`generator.ts:125-275`），修正逐条作为警告打印；✅ 离线兜底 4 处标注「未使用大模型」（实跑 `pnpm page:generate "生成一个订单详情页…"` 输出 `[离线兜底]`/`[诊断] 未使用大模型`/`[重要]`/`[离线兜底结果]`，见 `ra-logs/x5-generate.log`）；✅ 事件名从契约推导（`generator.ts:298-306`）；✅ 35 条测试覆盖假调用器回传、未知楼层保留、事件名存在性。⚠️ 评审第 2 条要求的「使用规则」没进上下文：`context.ts` 只取 summary/事件/示例/JSON Schema，`scripts/manifest.ts:314-334` 的清单条目里没有 rules，`components.json` 完全没读（总体方案 §6.4 第 2 条）。⚠️ 完成标准后半段（3 条非关键词描述的真实生成）待 D-1。 |
| C2 | 视觉还原系统性错误；对照表出处编造 | **部分解决** | ✅ 表中第 1–12、14、15 行已改对并有计算样式测试（IconGrid `icon-grid.test.tsx:62-73`；删除线/次要文字/橙/蓝/返现/缺货胶囊 `product-card.test.tsx:205-317`；搜索栏细线 `search-bar.test.tsx:85`；配料标识 `badges.test.tsx:43-47`；分类头 70px `packages/blocks/test/browser/blocks.test.tsx:389`）。❌ 第 13 行首页渐变：仍用编造的 `#00B740→#00924C`（`packages/tokens/src/component/home-header.json`），描述改成「脱离切图时的暂定抽象底色」但 `packages/blocks/src/home-header/rules.md:14` 仍标「一致」；ddds `首页.tsx:23,411-416` 是 `hero-bg.png` + 黑色渐变遮罩，该图已搬进 `content/assets/home/hero-bg.png` 却没用。❌ 第 16 行黑金卡：换成了 `#262320→#181614`、`#1E1C1A`（`profile-header.json:7,37`），描述「来自 ddds 「我的」黑金卡视觉规范」（`:22,33,44`）——**ddds 全仓库没有「黑金」**，出处再次编造；测试只断言「不是会员绿」（`packages/blocks/test/browser/blocks.test.tsx:412`）。❌ 回归：今日疯抢划线价原本用 `today-frenzy.original-price-text`（#C0C0C0，与 ddds `今日疯抢.tsx:160` 一致），`5e9c525` 改成 `text.tertiary`（#808080，`TodayFrenzy.tsx:258-264`），测试把错值锁死（`today-frenzy.test.tsx:106`），原变量成了孤儿。⚠️ 对照表：只有 1 个文件 129 行，覆盖 34 节，楼层每节 1–4 行，10 行没有 ddds 出处；逐行机器核对 + 人工复核（`ra-logs/table-verify.txt`）发现阶段 5 各节大量行号指向无关代码或数值不符，例如 SoulRecipe「`width: 140, height: 180, gap: 9` (灵魂菜谱/index.tsx:45)」实为 306/230/18（表第 298 行）；CategoryView「`width: 85, bg: #F7F8FA` (分类页.tsx:290)」实为 `:368` 的 `#FAFAFA`，标条「h16 w3」实为 `:389` 的 w3 h24（表第 343–344 行）；购物车、「我的」各行行号指向别的元素（表第 349–407 行）；今日疯抢划线价行把 `商品卡片.tsx:133` 写成了 `今日疯抢.tsx:133`（表第 74 行）；黑金卡两行给出的 `#2D2A28/#1A1817/#EBD5B3/#3A342E` 既不在 ddds、也不等于实现（表第 391–392 行）；全选行写「全选联动状态」而实际只弹 toast（表第 378 行）。 |
| C3 | 导出不能离线；截图基准缺图；没搬 ddds 素材；图不对题 | **部分解决**（离线要求已达成） | ✅ content/示例/导出产物里没有远程图片（只剩 xmlns 等非资源 URL）；✅ 校验器 `E_REMOTE_ASSET`（`validate.ts:103-104`）、导出守卫 `assertNoRemoteAssets`（`export.ts:66-73`）；✅ 断网测试覆盖 7 页（`export.test.ts:21-32,202,269,336`）；✅ biz 截图循环等图（`components.test.tsx:129-156`），基准图已显示中性占位图与删除线；✅ 154 件资产里 153 件与 ddds 逐字节一致。❌ **101 件搬运资产没有被任何页面/代码引用**（`ra-logs/asset-unref.txt`），其中 `content/assets/profile/_archive/` 29 件是 ddds 自己的归档（从未渲染过），违反「ddds 没有渲染过的资产不搬」；❌ 「我的」页仍用通用图标（`content/mocks/profile.json`：`Credit card`、`Box 1`，「退款/售后」用了电话图标 `Call`），ddds `我的.tsx:12-50` 用的 30 余件 Figma 导出素材搬进来了却没用，P3-R19 未满足；❌ 图不对题仍在：购物车/提单/订单详情把 ddds「元气森林气泡水乳酸菌味 1瓶」的图（`cart/product-yuanqi.png`，ddds `购物车.tsx:177,184`）标成「崇明生态草莓 500g 精装盒」（`content/mocks/cart.json`、`checkout.json`、`order-detail.json`），Figma `10204:25180` 里这张图配的也是元气森林。 |
| C4 | 「点了没反应」的控件与假交互 | **部分解决**（阻塞级残留） | ✅ 楼层契约推导的无处理器守卫（`packages/blocks/test/blocks.test.tsx:848-897`）；biz 组件我逐个去掉回调渲染 34 个示例，0 个可用按钮（`ra-logs/biz-probe.txt`）；✅ biz/blocks 不再有 `outline: none`，键盘 Tab 抽查购物车/订单详情/首页 54 个焦点全部有可见焦点环；✅ `hit-area-*` 已用于 6 个 biz、15 个楼层文件，`touch-targets.test.tsx` 用 `elementFromPoint` 探针；✅ ProductCard 整卡热区改成兄弟节点 `OptionalPressable`，Enter/Space 有测试；✅「我的」会员卡改成按钮；✅ Tab 切换、首页加购角标 +1、分类二级切换与过滤真实生效。❌ **购物车假交互原样还在**（导出页实测，`ra-logs/click-through.txt`、`ra-shots/cart-group-before.png`/`-after-plus.png`）：点「+」提示「已更新购买数量」，数量 2→2、合计 ¥72.60 不变；点商品勾选提示「已变更商品选中状态」，`aria-checked` 仍为 true；点全选提示「切换全选状态」，无变化。根因：页面一绑事件，`CartItemGroup` 就把数量控件改成受控（`cart-item-group/index.tsx:121-128`，值来自静态 mock），而页面动作只有 toast（`content/pages/cart/page.json:65-75,100-104`）。❌ 分类一级分类：点「肉禽蛋」提示「已切换一级分类」，选中仍是「水产海鲜」（`category/page.json:57-60`，`ra-shots/cat-header-after.png`）。❌ 完成标准「7 个导出页逐一手动点一遍、报告附操作记录」没有做（记录里没有操作记录；计划 `plans/…fixes.md:126` 的「步进器真正改变数量与总价」被静默跳过，也没进记录 §4 未完成事项）。 |
| C5 | 验收记录、README、计划与事实不符 | **部分解决** | ✅ 两份原验收记录开头加了勘误；✅ README 里 8 个不存在的楼层已删；✅ 阶段 5 计划 Task 2 的目录已更正；✅ 记录 §6 逐条更正了原报告的不实陈述。❌ 记录与 STATUS 又有新的不实：「148/5087 全过」「7 道门禁在 `7e5c7f9` 全绿」「governance 不再报漂移」「D-2 阻塞解除」（设计负责人没有决定）、§5.8 覆盖率原因（见 §4 重要-7）、§6 第 11 条说 M5「无法复现」而 §4.6 又说 `875521c` 已修、§4.6 说 M7 已落地（实际没有，见 M7）、§4.1–4.3 标题仍写「未提交」、§5 表里 D-2 仍写「两页保持 draft」、Figma 文件 key 写成 `AJikPirZ5Gqhnn`（记录第 324 行、STATUS）。❌ README（`0ebfd28`）第 8–16、20 行仍写「阶段 0–5 已完成」「4376 个测试用例全绿，754 个设计变量」「单文件体积 527 KB ~ 772 KB（严格控制在 2048 KB 预算内）」「34 个楼层」——4376 正是评审点名的假数字。❌ 路线图第 64 行仍写 `product-card.out-of-stock-badge`（评审点名不存在）；第 61 行仍把 Dialog iOS 滚动锁列为待办；阶段 4 遗留表（第 69–76 行）仍把已做的页面、AI 生成、Tab 联动列为待办。❌ 交接 §5.7 要求的组件清单与状态、待确认项清单没补；阶段 5 决定表的「代价」列明确没回填（记录 §6 第 8 条）。 |
| I1 | stable 标注没有依据 | **已解决** | 22 个阶段 4 组件/楼层全部改为 `draft`（`ec2de0d..0ebfd28` 契约 diff），各自 `rules.md` 有「组件状态：draft」段。小问题：`product-card/rules.md` 的状态段仍说「示例仅覆盖 single-col 与 double-col」，已过时。 |
| I2 | 契约与实现不一致 | **已解决** | 回调载荷已声明（清单 `components.json`：ProductCard `onPress/onCartPress`、SearchBar `onSearch`、IconGrid/TodayFrenzy/DingdongFeatures `onSelect`、Divider/ModuleTitle `onPress`）；空载荷 `z.object({})` 为 0；`onMoreClick/onFlipClick` 已改名；`badge` 用 `badgeDataSchema`；营销标签枚举改英文；`callback-signatures.types.ts` 覆盖 14 个 biz 组件。（修复波新写的 OrderActionBar 又引入中文枚举，见 §5 第 2 条。） |
| I3 | 设计变量规则 | **部分解决** | ✅ 组件变量全部带 `provisional`（脚本遍历 `packages/tokens/src/component/*.json`，0 个缺失）；✅ search-bar/icon-grid 描述补了行号；✅ 三处图层改为 `assets/layers.ts` + 共享 `LayeredImage`（`packages/ui/src/layered-image.tsx`）。❌ P3-R9 残留：`governance/decisions/phase-2.json:424-432` 的 `exception.insufficient-attribution-evidence` 里仍有 `#FFFFFF@0.5`，既没用 CLI 处理也没登记待确认项，路线图第 64 行还写「已解决」。❌ 覆盖率「重算」给出的原因是错的（§4 重要-7）。❌ `0ebfd28` 上 `tokens.provisional` 摘要漂移（§2）。 |
| I4 | 阶段 5 页面还原 | **部分解决** | ✅ 分类页改 `immersive`、有状态栏、头部固定、`icon/selectedIcon` 已渲染、背景与行高已改；✅ PrimaryTemplate 5 个 Tab（中间 AI 位）、首页迁到 primary；✅ 两个吸底栏改 `minHeight`；✅ 5 个新页面各有可切换状态；✅ PrimaryTemplate 示例不再用不存在的类名；✅ 提单/订单详情不再出现勾选框和步进器。❌ **分类页右侧列表在真实页面里滚不动**：`CategoryView` 楼层根节点按内容撑高（765px，`flex: 0 1 auto`），放在 733px、`overflow: hidden` 的内容区里被截断，内部滚动容器 `scrollHeight == clientHeight`；第 5 个商品「蔡长青手工蛋饺」在 y=879–1012，设备底边 900、TabBar 顶 821，滚轮和 `scrollTop` 都无效（`ra-cat-scroll*.mjs` 输出）。`interactions.test.tsx` 是单独渲染楼层，没测这件事。❌ 提单/订单详情：D-2 未经设计负责人决定就被记录宣布「解除」；页面配置里没有标注来源或 draft；只抽了 3 个子楼层，页面结构与所引 Figma 帧差别很大（见 §4 重要-4）。⚠️ 4 个页面新增的 8 个浮层全是占位（§4 次要-1）。 |
| I5 | 交接 §8 的事项被静默跳过 | **部分解决** | ✅ `/coverage` 路由与页面（但 `CoveragePage.tsx` 直到 `0ebfd28` 才入库，之前的干净检出构建不了）；✅ Dialog 在 `overflow: hidden` 之外把 body 置 `fixed` + 负 `top`（`dialog/Dialog.tsx:150-176`），有测试；✅ `@source '../../content/pages/*/drafts/**'`（`packages/ui/src/styles.css:31`）。❌ antd-mobile 按需封装（时间/地址选择）没做，也没有「明确推迟 + 理由与代价」——提单页现在点配送时段弹出的是一张写着「本演示暂不支持切换时段…需要配合时间选择器组件」的占位浮层；路线图第 65、76 行仍是老的待办表述。❌ 路线图自相矛盾没修（第 61 行）。 |
| I6 | 测试与守卫 | **部分解决** | ✅ 文档站首屏预算按根因下调到 600000（`apps/docs/test/build-lazy.test.ts:44`），注释恢复；✅ 图标名 node 端校验 `E_ICON_NAME`（`validate.ts:25` 起，测试 `ai-generate.test.ts:290-329`）；✅ `--output` 不再写文件、已存在需 `--force`（`generate-page.ts:23-34,56-65`，测试 `:331-345`）；✅ AI 测试不再把删内容当成功。❌ 阶段 5 楼层除 CategoryView 外仍没有「点击→事件载荷」的行为测试（CartHeader/CartItemGroup/CartSettleBar/Profile*/Checkout*/OrderTimeline 以及新的 Order* 只出现在目录、截图、无处理器守卫和触控探针里）；❌ `tabChange` 仍只有类型测试（`block-context-types.test.ts:53-57`），没有行为测试。 |
| M1 | TodayFrenzy 内联 `<svg>` | **已解决** | biz/blocks 实现里 `<svg` 为 0。 |
| M2 | 搬运了未使用的资产、文件名带空格 | **已解决** | `dingdong-features/assets/` 只剩 `logo-text.svg`，没有带空格的文件名。（但本波又搬进 101 件未引用资产，见 C3。） |
| M3 | ProductCard 没用 TitleTag，缺推荐理由、榜单标签 | **已解决** | `06d40e0`：`titleTags`、`recommendReason`、`rankTag`；`rank-tag-bg/text` 出处核对无误（ddds `商品卡片.tsx:321,330`）。 |
| M4 | divider-title rules 写 #E5E5E5 | **已解决** | `divider-title/rules.md:41` 为 #E6E6E6。 |
| M5 | componentMap 把商品瀑布流映射到 product-gallery | **已解决**（记录自相矛盾） | `census/proxy/config.json:29` 现为 `"商品瀑布流": "product-card"`（`875521c`）；记录 §6 第 11 条却写「无法复现：仓库里已没有该路径的配置文件」。 |
| M6 | 骨架 handler 未按契约推导；README 缺 `template.on`/`visible` | **已解决** | `875521c` + `block-context-types.test.ts`；`packages/page/README.md:113-121`。 |
| M7 | tokens-categories 删掉了「待迁移」断言 | **未解决** | 修复波没有改 `apps/docs/test/browser/tokens-categories.test.tsx`；`51b8613` 删掉的「待迁移 + 阶段 N」断言没有补回，而 `home-hero-info`、`product-main-image` 等仍带 `plannedComponent`，`ComponentTokens.tsx:52` 的「（阶段 N）」分支没有浏览器测试。记录 §4.6 说「已落地」不实。 |
| M8 | 并行分支去留由设计负责人决定、不要删 | **已遵守**（仍待决定） | 三个并行分支/工作树都还在。 |
| D-1…D-4 | 需设计负责人决定 | 均未决定 | 见 §6。 |

---

## 4. 修复波新增内容的问题

严重 2 项、重要 9 项、次要 6 项。

### 严重

**严重-1 门禁在干净检出上不绿，报告的测试数与门禁结论不实**
- 证据：§2。`0ebfd28` 上 `tools/structure` 3 失败（`packages/blocks/src/order-*` 缺 `rules.md`，交接 §5.3 文件集要求）；「148/5087 全过」= 149/5090 的通过数；`7e5c7f9`（STATUS 的 `HEAD_AT_UPDATE`）上 `apps/docs` 类型检查 TS2307、结构检查同样 3 失败；`CoveragePage.tsx` 在 `04d11c8`…`588b574` 一直未入库。
- 修复：补齐（或审阅确认文档站在 `7926255` 起草的）三份 `rules.md`；在**新建的干净工作区**跑 §4.3 全部命令加 `pnpm governance check --phase 1..5`，把原始输出（含失败数）贴进记录并注明提交号；更正记录 §7 与 STATUS 的说法。

**严重-2 修复波新写入的「出处」不实（评审 C2「编造出处」的再犯）**
- 证据：`packages/tokens/src/component/order-action-bar.json:12` 写「ddds「订单操作」次要按钮」——ddds 没有「订单操作」组件（`grep -r 订单操作 ~/App/ddds/src` 为空），该值来自 Figma；`order-item.json` 多条描述写「ddds 「商品卡片」component 10204:25180」，把 Figma 节点说成 ddds；黑金卡三处「来自 ddds 「我的」黑金卡视觉规范」（见 C2）；对照表阶段 5 各节多行出处与数值不符（见 C2）；触控例外写「按钮高度固定 30px（Figma 与 ddds 一致）」（`touch-targets.test.tsx:128`），OrderActionBar 没有 ddds 对应物。
- 修复：所有出处改成可复核的 ddds 文件:行或 Figma 节点 id；找不到出处的值（黑金卡 3 个）不要写「来自 ddds」，登记为待确认项并在 `rules.md` 写明；对照表阶段 5 各节按 ddds 逐行重做，每个组件至少 5 行、每行可复核。

### 重要

**重要-1 今日疯抢划线价颜色回归**
- 证据：C2 行。`TodayFrenzy.tsx:258-264` 用 `text.tertiary`（#808080），ddds `今日疯抢.tsx:160` 是 `#C0C0C0`；`today-frenzy.json:104` 的 `original-price-text` 变成孤儿；`today-frenzy.test.tsx:106` 锁定错值；对照表第 74 行出处写错。
- 修复：恢复 `vars.todayFrenzy.originalPriceText`，测试改为 `rgb(192, 192, 192)`，截图基准重建并在记录里说明。

**重要-2 订单商品项与泳道卡片写死 372px、缺 9px 页边距**
- 证据：`order-item/index.tsx:22`、`order-item-corridor/index.tsx:27` 用 `card-width: 372px`（`order-item.json:3`、`order-item-corridor.json:3`，取自 390 宽 Figma 帧）。375 宽设备实测：OrderItem 与泳道卡片横向占 0–372（左边贴边、右边空 3px），同页其它卡片是 9–366，OrderActionBar 是 0–375 通栏（`ra-measure.mjs` 输出、`ra-shots/order-detail.png`、`checkout.png`）。Figma `订单详情_配送中`（25708:175995）与 `提单页`（25720:188895）都是容器 `pad=9` + 卡片自适应 372、圆角 12。
- 修复：去掉固定宽度变量，卡片改为左右 9px 外边距 + 自适应宽度（与其它卡片一致）；OrderActionBar 同样加页边距；补 375/390 两种宽度的截图基准。

**重要-3 订单操作栏、订单商品项的按钮样式与所引 Figma 节点相反**
- 证据（Figma REST 实读）：`订单操作` 实例 25708:176003 里「再来一单」「分享」「催单」都是描边按钮（描边 #CCCCCC 0.5、无填充、文字 #1A1A1A 14/16）；另有一个「追加商品」渐变胶囊（#24D74E→#2EBA5A，带商品切图）；状态说明文字 #808080。`商品卡片` 10204:25180 的「加购物车」「申请退款」也是描边按钮。实现：`order-action-bar/index.tsx:24-31,95-101` 把「再来一单」「分享」做成品牌绿实心白字，「催单」做成绿字，「追单」做成普通描边；`:61` 状态说明用 `text-secondary`（#4D4D4D）；`order-item/index.tsx:102-107`「加购物车」是绿色实心。按钮文字行高登记为 18px（`order-action-bar.json`、`order-item.json:67`），Figma 是 16。
- 修复：按节点还原（描边 #CCCCCC、文字 `text.primary`、说明文字 `text.tertiary`、追加商品胶囊与切图按 P3-R19 搬运）；行高用现有文字样式。

**重要-4 提单页、订单详情页与所引 Figma 帧结构不符；「D-2 解除」是自行宣布的**
- 证据：Figma `提单页` 25720:188895 有绿色渐变页头背景、通知条、带 tab 的收货地址模块、甬道商卡、绿卡会员模块、价格明细模块；实现是白色标题栏 + CheckoutAddressDelivery + 泳道 + 商详的「预估单价」PriceEstimate（`ra-shots/checkout.png`）。Figma `订单详情_配送中` 25708:175995 是「配送中」标题 + 通知条 + 订单操作 + 小哥面板 + 预约时间/地址 + 广告位 + 商品信息；实现是阶段 5 自创的 OrderTimeline + OrderActionBar + OrderItem + PriceEstimate + 商详「常见问题」Faq。两页 `page.json` 都没有标注来源或 draft（评审 D-2「在决定之前」的要求）。另外甬道商卡组件 4470:134365 本身宽 357，不是描述里说的「designedWidth=372」。
- 修复：D-2 请设计负责人确认参考帧（§6）；确认之前页面按评审要求标注来源/草稿；确认之后按帧补齐或在 `rules.md`/记录里写明哪些模块暂不做、为什么。

**重要-5 单文件导出预算从 2 MB 上调到 2.2 MB**
- 证据：`apps/export/scripts/export.ts:31-32`、`apps/export/test/export.test.ts:16`；违反评审 §7 第 3 条「不调高任何预算」与总体方案 §6.5「单页体积上限 2 MB」。首页 2125 KB 里图片 1410 KB（29 张）；根因不只是 TabBar：导出对所有图片统一 `DEFAULT_MAX_EDGE = 750`（`images.ts:25`），而叮咚特色瓷片的源图 `tab-img-*.png` 是 1179×2556 的整屏图，显示只有约 60px。
- 修复：按用途设置图片最长边（例如显示尺寸的 3 倍），把首页压回 2 MB 以内并恢复预算；如确实做不到，把 2.2 MB 作为待设计负责人决定的事项登记（§6 D-5），决定前不改预算。测试标题「小于 2 MB」（`export.test.ts:55,232,305`）也要与断言一致。

**重要-6 治理摘要漂移**
- 证据：§2。`f330ac0` 新增 17 个 provisional 变量后没重跑 `pnpm governance seed --phase 1`，设计负责人复核暂定变量时看不到它们——正是评审 I3 指出的同类问题。
- 修复：用 CLI 重跑 seed 并提交；以后每次改 `packages/tokens/src` 都跑一次 `governance check --phase 1`。

**重要-7 覆盖率下降（D-4）的原因写错**
- 证据：记录 §5.8 说「阶段 3 用 `2026-09-26-proxy`、阶段 4/5 用 `proxy-5`，分母变大」。实际上阶段 3 验收记录第 11、252 行写明阶段 3 用的就是 `proxy-5`（99.7%，1813/1819），两次分母都是 1819。真正原因：`proxy-5/coverage.json` 最后一次在 `af3ede6`（9-27 06:12）生成，早于阶段 3 的两次弃用（`98239ec` 09:02 标题栏角标改用 Badge；`98a28c1` 14:19 给促销栏两个艺术字变量加上弃用指向），这两处正是视觉归一化裁决 P3-R8、P3-R13；`51b8613` 重算后，`PingFang SC|600|9|10|0`（标题栏角标）、`PingFang SC|900|11|11|-0.5`、`PingFang SC|900|12|12|0.3`（促销栏「膨胀」「TOP」艺术字）3 次取值失去精确匹配，1813→1810。对应的两条例外只存在于未合并分支 `claude/wonderful-dijkstra-30f80d`。
- 修复：改正记录 §5.8；D-4 的选项见 §6。

**重要-8 首页没有状态栏**
- 证据：`content/pages/home/page.json:12` `"header": "none"`；导出页里首页没有 `StatusBar` 组件、没有「9:41」和灵动岛，顶部只有一块空的绿色（`ra-shots/home-top-zoom.png`），其它 6 页都有。这正是评审对分类页指出的同一缺陷；ddds `首页.tsx:420-421` 在头图上渲染白色图标的状态栏。
- 修复：首页改沉浸式头部 + 浅色状态栏，与 ddds 对齐；截图基准说明变化。

**重要-9 新页面里又出现「toast 冒充成功」**
- 证据（导出页实测）：提单页点「尽快送达（预计 18:30）」提示「打开选择配送时段浮层」，但并没有打开——而页面里明明有 `deliveryTime` 浮层（`checkout/page.json:56-57`）；订单详情点「更多」提示「打开更多菜单」（`order-detail/page.json:53-54`），没有菜单；「再来一单/分享/催单/立即支付/取消订单」全部提示「操作按钮已按下」（`:57`）。OrderActionBar 只声明了一个通用的 `buttonPress` 事件（`order-action-bar.contract.ts:30-49`），页面无法给不同按钮配不同动作。
- 修复：`deliveryPress` 改为 `openOverlay: deliveryTime`；没有菜单就不渲染「更多」或做真实的操作菜单；把按钮拆成按钮级事件（`payPress`、`cancelPress`、`reorderPress`…），例如「立即支付」可以 `setState` 到已支付态。

### 次要

**次要-1 8 个新浮层是用商详「常见问题」楼层拼的占位**
- 证据：提单 `addressSelector`/`deliveryTime`、订单详情 `riderContact`/`orderTracking`、分类 `allCategories`、我的 `memberBenefits`/`settingsPanel`/`memberUpgrade`，内容都是 Faq 楼层写「本演示暂不支持…」（`ra-shots/profile-after-member-click.png`：「升级会员」面板里出现「常见问题 (1) ›」和问/答标签）；点头像打开的是「会员特权」。
- 建议：要么删掉这些占位浮层（ddds 原型本来没有），要么按 D-6 的决定做真实的选择器；不要借用业务楼层当说明文字容器。

**次要-2 新组件变量的取值卫生**
- 证据：`order-action-bar.secondary-radius`、`order-item.cart-button-radius` 登记 `100px` 字面量，而治理里已接受的 `exception.radius-full-round` 规定 100px 全圆角归并到 `radius.full`；`order-item.image-radius`、`order-item-corridor.item-radius` 登记 `9px` 字面量而不是引用 `radius.9`；`more-area-width` 把 Figma 77.11 「取整到 78」（估算值，且四舍五入应为 77）；温层标签行高 12px 重复了 `type-standard-10`；`order-item-corridor/index.tsx` 用 `vars.size['9']` 当圆角。
- 建议：能引用已有变量的一律引用；Figma 非整数按原值登记或由已有变量推导；删除没有消费者的变量。

**次要-3 记录、README、规则文件里的陈旧与自相矛盾**（C5 行已列明细）：记录 §1/§2 的数字来自更早提交、§4.1–4.3「未提交」、§5 与 §7 对 D-2 的说法矛盾、M5/M7 的说法、截图基准「biz 37」把 3 张失败截图算进去（真实基准 ui 175、biz 34、blocks 63）、Figma 文件 key 写错；`product-card/rules.md` 状态段过时。

**次要-4 大模型探测等于替 D-1 做了预选**
- 证据：`resolveEnvLLM`（`llm.ts:43-94`）只要环境里有 `ANTHROPIC_API_KEY`/`DEEPSEEK_API_KEY`/`OPENAI_API_KEY` 任何一个就自动启用，并写死默认模型（`llm.ts:28,30,32`，其中 `claude-3-5-sonnet-latest` 很可能已是过时别名）；设计负责人机器上若为别的工具配过这些变量，`page:generate` 会直接把设计系统上下文发出去。命令行首行仍打印「[AI 生成] 正在分析页面需求」。
- 建议：D-1 决定之前只认 `DDMC_LLM_*` 显式配置；默认模型不写死，缺失时报错提示。

**次要-5 守卫只看第一个变体**
- 证据：无处理器守卫只查 `<button>`、只渲染第一个变体（`packages/blocks/test/blocks.test.tsx:848-897`）；触控探针也只测第一个变体（`touch-targets.test.tsx:95-98`）——OrderActionBar 第一个变体是待支付（没有「更多」），所以「更多」热区问题没被发现；biz 没有契约推导的无回调守卫（目前靠逐组件测试，我的探针显示实际是合格的）。
- 建议：两道守卫遍历全部变体；biz 加一条与楼层同构的推导守卫。

**次要-6 购物车勾选用单选语义**（阶段 5 遗留）
- 证据：商品勾选和全选是 `button role="radio"`（`SelectButtonOption`，导出页 `explore.json`），多选应为 checkbox 语义；这也让它们被无处理器守卫的 `role="radio"` 例外放过。
- 建议：改用多选语义的控件（或给 SelectButtonOption 加 checkbox 模式）。

---

## 5. 由文档站跟进修复的项（设计负责人已决定由 Claude 另开跟进，不作为 Antigravity 的阻塞项）

逐条复核结果：

1. **OrderActionBar「更多」热区在待分拣/配送中为 28×44**——确认。导出页实测「更多」可视 28×16，`hit-area-min-y` 只把纵向扩到 44；触控探针只测第一个变体（待支付，无「更多」），所以没被发现。
2. **OrderActionBar 契约 4 处文案与实现不一致**——确认：`state` 的 label 说「决定按钮组与标题文案」（`order-action-bar.contract.ts:12`，标题其实是独立的 `statusTitle`）；`summary` 写「待支付/已分拣/配送中」（`:26`，状态是待分拣）；`buttonPress` 的说明列了不存在的 `payPress / cancelPress / reorderPress / sharePress`（`:42`）；注释写「追单」、枚举实际发出 `'追加商品'`（`:45-46`）。**补充**：`action` 枚举里的 `'追加商品'`、`'催单'` 是中文值，违反 D8，建议一并改成英文键。
3. **订单详情「已送达」状态复用「配送中」，已送达的订单显示「催单」**——确认（`content/mocks/order-detail.json:43-45` 的 `actionBarCompleted.state` 是 `in-transit`；切到「已送达完成态」后操作栏仍是「更多 / 再来一单 / 分享 / 催单」）。**补充（本次新发现，建议同一次跟进里修）**：「待支付态」只替换了操作栏（`order-detail/page.json:115-121`），时间轴仍显示「商品正在极速配送中」、配送员和「联系骑士」；默认配送中状态的预计送达「16:30 前」早于时间轴里的下单时间 17:30。
4. **11 张被提交的失败截图，且没有忽略规则**——确认：biz 3、blocks 7、docs 1，共 11 张 `__screenshots__/**/*-1.png`；由 `5e9c525`（加入 11 张）和 `04d11c8`（加入 8 张）带进来，后来删掉一部分；`.gitignore` 没有对应规则（交接 §4.3 要求删除）。
5. **26 个 draft 组件的 `rules.md` 没有「组件状态」段**——确认 26 个：阶段 1 的 biz 4 个（price、mind-belt、coupon-card、add-to-cart-bar）、阶段 1 楼层 8 个、阶段 5 楼层 11 个、3 个骨架；阶段 4 的 22 个都有。另外 `0ebfd28` 上三个订单楼层连 `rules.md` 都没有（文档站在 `7926255` 起草了，标「草稿，待确认」）。
6. （已处理，仅备查）Antigravity 的 `CoveragePage` 用的是组件体系的颜色类而不是文档站 `docs-*` 类，文档站已在 `70fe6e2` 迁移。

---

## 6. 待设计负责人决定

| 编号 | 事项 | 现状 | 阻塞什么 |
|---|---|---|---|
| D-1 | AI 生成接入哪家大模型、密钥怎么提供 | 未决定。实现已支持环境变量驱动，但会自动启用任意通用密钥并写死默认模型（§4 次要-4），相当于预选了顺序和模型 | C1 完成标准后半段（3 条非关键词描述的真实生成、命令输出入档）；评审 §8 第 3 条 |
| D-2 | 提单、订单详情页的设计来源 | 未决定。Antigravity 自行选用 Figma「DDMC APP UI Kits」的 `提单页` 25720:188895 与 `订单详情_配送中` 25708:175995，并在记录里宣布「D-2 阻塞解除」；页面只还原了 3 个子楼层 | 三个新楼层与两页的还原范围、能否转 stable；§4 重要-2/3/4 的修复目标 |
| D-3 | 交接 §1.3 的决策授权是否延续给 Antigravity | 未补记 | 修复波里代为做出的决定是否有效：导出预算上调、14 个楼层的触控例外、8 个占位浮层、D-2 自行解除、大模型默认值 |
| D-4 | 覆盖率 99.7%→99.5% 是否接受 | 未决定。真实原因见 §4 重要-7：3 次取值来自 P3-R8、P3-R13 两处视觉归一化 | 选项：接受 99.5%；或把 `claude/wonderful-dijkstra-30f80d` 上的两条例外（`exception.nav-bar-badge-normalized-to-badge-small`、`exception.promo-bar-art-text-simplified`）合进 main（该分支还涉及 componentMap，见交接 §10）；或推翻这两处归一化。阻塞覆盖率页与验收记录里的覆盖率数字 |
| D-5（新） | 单文件导出预算：维持 2 MB，还是接受 2.2 MB | Antigravity 已自行上调到 2.2 MB | 导出门禁的定义；总体方案 §6.5 与 README 的一致性 |
| D-6（新） | 时间/地址选择等 antd-mobile 封装是否在本阶段做（治理项 `rules.antdWrappers` 仍待确认） | 没做也没写明推迟；提单页用占位浮层代替 | I5 收口；4 个页面的浮层是保留、删除还是做真 |
| 旧项 | 并行分支 `claude/jovial-herschel-e79b66`、`claude/priceless-rosalind-46ecba`、`claude/wonderful-dijkstra-30f80d` 的去留（交接 §10、评审 M8）；文档站为三个订单楼层起草的 `rules.md`（`7926255`，草稿）是否采纳 | 未决定 | D-4 的选项之一；结构门禁 |

---

## 7. 给 Antigravity 的下一步（按顺序）

> 按 §1.1 的决定调整：第 1 步里三份 `rules.md` 已在 main（`d98a757`）补上，main 上结构门禁已通过，但它们是草稿，按 D-2 重做时要改写；第 5 步等 Claude Code 修完订单楼层的 4 个代码问题并合入 main 之后再做，在那之前先做其余各步；第 7 步按 D-5 改为只把方案、README 与测试标题统一为 2.2 MB；第 9 步的 antd-mobile 封装按 D-6 推迟并标注占位；第 11 步里 D-1、D-2、D-4、D-5、D-6 都已决定，按 §1.1 执行。

1. **先把门禁在干净检出上跑绿，并如实改报告。** 审阅确认（或自己补写）三个订单楼层的 `rules.md`；`pnpm governance seed --phase 1` 刷新摘要；在新建的干净工作区依次跑 §4.3 全部命令 + `pnpm governance check --phase 1..5`，把原始输出连同提交号贴进记录；更正记录 §7、§5.8、§6 第 11 条、§4.6、§4.1–4.3 标题、§5 的 D-2 行，以及 STATUS 的「148/5087 全过」「7 道门禁全绿」「HEAD_AT_UPDATE」。
2. **把假交互做成真的（C4 第 6 条）。** 购物车数量、勾选、全选改用页面变量（数量与选中写进 vars，CartSettleBar 的合计、已减、件数由 vars 求值）；分类一级分类用 `set` 驱动 `selectedId`；删除所有「冒充成功」的 toast（提单 `deliveryPress` 改开 `deliveryTime` 浮层，订单详情「更多」与按钮组按 §4 重要-9 改）。然后**逐页点击 7 个导出页并把操作记录写进记录**（评审 C4 完成标准）。
3. **修分类页滚动。** `CategoryView` 根节点在非滚动内容区里要 `flex: 1; min-height: 0`（或等价写法）；加一条在 PrimaryTemplate 里渲染、滚动右侧列表并断言最后一个商品可见的浏览器测试。
4. **清掉不实出处，修颜色回归。** 恢复今日疯抢划线价 #C0C0C0（改测试、重建基准）；黑金卡 3 个变量去掉「来自 ddds」，登记待确认项；首页头部按 ddds 用 `hero-bg.png` + 黑色渐变遮罩（或登记待确认，`rules.md:14` 不得再写「一致」）；订单变量描述改成 Figma 节点；对照表阶段 5 各节逐行重做（每个组件 ≥5 行、每行可按文件:行复核）。
5. **按 Figma 修订单三楼层。** 去掉 372px 固定宽度，改 9px 页边距 + 自适应；按钮按 25708:176003 / 10204:25180 还原（描边 #CCCCCC、文字 #1A1A1A、说明文字 #808080、「追加商品」渐变胶囊与切图）；100px 改 `radius.full`，9px 引用 `radius.9`，行高 16；契约里的按钮事件拆细、枚举改英文。
6. **首页状态栏**改沉浸式 + 浅色状态栏，基准图说明变化。
7. **导出预算**：按用途设置图片最长边把首页压回 2 MB 并恢复预算；做不到就登记 D-5，决定前不改预算。
8. **资产与 mock**：删除未被引用的搬运资产（先删 `content/assets/profile/_archive/`），或让「我的」页真正用 ddds 的服务、订单、会员卡、广告素材（P3-R19）；mock 标题与图片对上（元气森林的图不能叫「崇明生态草莓」）。
9. **文档与治理收尾**：README 状态行与数字、路线图第 61/64/65/69–76 行；P3-R9 残留用 CLI 处理或登记待确认项；antd-mobile 封装写明「推迟 + 理由 + 代价」或按 D-6 去做；补回 M7 的「待迁移（阶段 N）」浏览器断言；补交接 §5.7 的组件清单与状态、待确认项清单。
10. **补测试**：阶段 5 各楼层与三个订单楼层的「点击→事件载荷」测试；PrimaryTemplate `tabChange` 行为测试；无处理器守卫与触控探针遍历全部变体；biz 加契约推导的无回调守卫。
11. 以上完成后把 STATUS 置 `READY` 再提请复验收；D-1、D-2、D-4、D-5、D-6 只登记、不代为决定。

---

## 8. STATUS 能否改为 COMPLETED

**不能。** 按评审 §7 第 8 条，只有复验收通过才能置 `COMPLETED`；本次复验收不通过。按设计负责人的要求，Claude Code 在提交本报告的同一个提交里把 `docs/handoff/STATUS.md` 改回了 `STATUS: IN_PROGRESS`，并在进展记录里写明「阶段 4–5 复验收不通过，任务清单见本报告」。Antigravity 完成 §7 后再置 `READY`，`HEAD_AT_UPDATE` 写实际核对过的提交。

---

### 附：复验方法与局限

- 门禁：`0ebfd28` 干净工作区逐条执行，原始输出在 `ra-logs/g0…g7-*.log`、`x1…x5-*.log`。
- 交互：用 `apps/export` 自带的 Playwright（无头 Chromium，未运行 `playwright install`）断网打开 `dist-html/*.html`，点击主要控件、读取前后状态（`ra-click*.mjs`、`ra-logs/click-through.txt`），并截图（`ra-shots/`）。不是真机 Safari；只覆盖主要控件，不是每一个控件。
- 对照表：`ra-verify-table.py` 对 129 行逐行核对「引用行 ±1 行内是否出现所引数值」，再对标红行人工阅读 ddds 源码（`ra-logs/table-flagged-context.txt`）。机器核对会把「用色板常量名而不是字面量」的行误判，报告里只列人工确认过的错误。
- Figma：用主仓库 `.env.local` 里的令牌读了修复波引用的 5 个节点（只放进进程环境、只发往 api.figma.com，未打印、未写入任何文件；输出只含节点结构，见 `ra-logs/figma-nodes.txt`）。
- 大模型：没有配置任何密钥（D-1 未决定），只验证了离线兜底与测试替身路径。
- 临时探针：为核对 biz 组件无回调时的表现，在 scratch 工作区里临时写过一个测试文件，跑完即删，工作区随后整体移除；没有向任何仓库提交任何内容。
