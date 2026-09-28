# 阶段 3 验收记录

> 日期：2026-09-28。依据：阶段方案 `docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md` §1「目标与验收」、§8「验收记录」；总体架构方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` §9「阶段路线与验收」阶段 3 一行。
> 范围：Task 1–14（契约 v2 迁移、工具改进、20 个新组件、现有组件改造与状态核对）全部完成后，Task 15 在仓库根目录（`~/App/ddmc-ds`，分支 `main`）依次运行下面每条验收命令，原样贴出真实输出摘录（下文每条命令前都标注「摘录」），不做编造或美化；随后处理阶段 3 遗留的治理事项（候选阶梯重新代为决定、阶段 1 暂定变量摘要刷新、候选组件证据、新增待确认项）与文档更新。
>
> **状态：已完成（2026-09-28）**。Task 1–15 之后，又跑了阶段末整体评审（opus）、修复波（Track A–F）和统一复审，结论为「可以关闭」，见 **§11**。§1–§10 是 Task 15 时的原始记录，数字以 §11 的最终结果为准。
> 阶段 3 之后，阶段 4/5 交给 Antigravity 接手，见 `docs/handoff/2026-09-28-antigravity-handoff.md` 与 `docs/handoff/STATUS.md`。

## 0. 范围局限（先说明）

与阶段 2 相同，本阶段的全部覆盖率/普查数字仍建立在**代理普查**（`governance/census/2026-09-26-proxy-5/`）之上，不是真实的 Figma REST 普查——阶段 0 Task 13 依赖的设计负责人 Figma 个人访问令牌至今未到位。阶段 3 没有重新执行 `pnpm census proxy`（普查证据仍是阶段 2 收尾时的 `proxy-5` 目录），本任务（Task 15）只是依据这份既有数据重新核算候选阶梯的决定依据，细节见 §5。

## 1. 验收命令逐条结果

以下 8 条命令均在 `9ca36a1..677649d`（Task 1–14 全部完成）之后、本任务（Task 15）治理工作完成后于仓库根目录重新运行，原样贴出。

### 1.1 `pnpm test`

摘录（`pnpm -r run test`，按包整理；完整滚动日志见执行记录，这里只摘出每包的文件数/用例数汇总行）：

```
Scope: 11 of 12 workspace projects
packages/tokens test:    Test Files  4 passed (4)   /  Tests   124 passed (124)
tools/governance test:   Test Files  4 passed (4)   /  Tests    74 passed (74)
tools/token-lint test:   Test Files  6 passed (6)   /  Tests   124 passed (124)
packages/ui test:        Test Files 40 passed (40)  /  Tests  1129 passed (1129)
tools/figma test:        Test Files 22 passed (22)  /  Tests   373 passed (373)
packages/biz test:       Test Files  4 passed (4)   /  Tests    86 passed (86)
packages/blocks test:    Test Files  8 passed (8)   /  Tests   138 passed (138)
tools/structure test:    Test Files  3 passed (3)   /  Tests   652 passed (652)
packages/page test:      Test Files 13 passed (13)  /  Tests   236 passed (236)
apps/export test:        Test Files  6 passed (6)   /  Tests    48 passed (48)
apps/docs test:          Test Files 15 passed (15)  /  Tests   302 passed (302)
```

合计 **11 个有测试脚本的工作区包、125 个测试文件、3286 个用例，全部通过**。较阶段 2 验收时（93 个文件、1799 个用例）增长明显——阶段 3 新增 20 个组件（各自的实现/契约/示例/交互测试）、`tools/structure` 的目录测试覆盖面随组件数增长（393→652）、`tools/governance` 新增本任务的两组测试（阶段 3 固定待确认项 SEEDS[3] 的结构测试、`check` 命令末尾孤立 `undefined` 的回归测试，70→74）。

日志里仍会出现几类信息行，都是被测代码自己在覆盖"错误路径"分支时按设计打印的，不是用例失败：

- `packages/ui test`：`[Icon] 未找到图标：name="__demo_unknown__" size=24`——Icon 组件示例故意用不存在的图标名，验证"未知图标不抛错、只告警并渲染占位元素"的安全网。
- `packages/page test`：`共 N 个错误、0 个警告…`、`出错：找不到设计变量清单：…`——`check-pages`/`manifest` 的错误路径测试，故意构造异常输入。
- `apps/docs test`：`[Icon] 未找到图标：name="Cart" size=24`、`name="__demo_unknown__" size=24`——文档站同一类安全网的测试用例。

**exit code：0**。命令结束后 `git status` 检查过，测试没有遗留临时目录或散落的失败截图 PNG。

### 1.2 `pnpm typecheck`

摘录（`pnpm -r run typecheck`）：

```
Scope: 11 of 12 workspace projects
packages/tokens typecheck: Done
tools/token-lint typecheck: Done
tools/governance typecheck: Done
packages/ui typecheck: Done
tools/figma typecheck: Done
packages/biz typecheck: Done
packages/blocks typecheck: Done
tools/structure typecheck: Done
packages/page typecheck: Done
apps/export typecheck: Done
apps/docs typecheck: Done
```

**exit code：0**，11 个工作区包全部 `Done`，零类型错误。

### 1.3 `pnpm lint:tokens`

摘录：

```
$ pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts
检查了 285 个文件，没有发现写死的数值。
```

**exit code：0**。阶段 2 验收时是 203 个文件；本阶段新增 20 个组件的源码、示例、`rules.md`（`.ts`/`.tsx` 计入扫描范围）以及少量工具改动，扫描文件数随之增长，零写死数值的结论保持不变。

### 1.4 `pnpm check:pages`

摘录：

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts
检查了 1 个页面，没有发现问题。
```

**exit code：0**。`content/pages/` 下仍只有 `product-detail` 一个页面配置，本阶段没有新增页面（阶段方案 §1 明确不做新页面）；契约 v2 迁移、20 个新组件均未引入页面校验回归。

### 1.5 `pnpm manifest`

摘录：

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/manifest.ts
已生成 /Users/liujiayuan/App/ddmc-ds/dist-manifest/：tokens.json（608 个设计变量）、components.json（39 个组件）、blocks.json（10 个楼层/骨架）、pages.json（1 个页面）
```

**exit code：0**。39 个组件 = 35 个 ui 层契约（§3「组件清单与状态」）+ 4 个 biz 层契约（阶段 1 遗留：`价格`/Price、`心智腰封`/MindBelt、`优惠券卡片`/CouponCard、`加购栏`/AddToCartBar；均未被本阶段改动，仍是 draft，阶段 4 验收范围）；blocks 层 10 个楼层/骨架另计，不计入「组件」这个数字。608 个设计变量较阶段 2 验收时的 519 个增长 89 个，是阶段 3 二十个组件落地后把预登记的组件值坐实、并补充若干新组件专属取值（`keyboard.*`、`menu.*`、`swiper.*` 等）的结果。

### 1.6 `pnpm export product-detail`

摘录：

```
$ pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts product-detail
✓ 1246 modules transformed.
✓ product-detail.html

预算检查：
  ✅ product-detail.html  721 KB / 2048 KB（余量 1327 KB）
     JS 604 KB · CSS 56 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个

✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/dist-html
```

**exit code：0**。721 KB，远低于 2 MB 预算，较阶段 2 验收时的 696 KB 增长 25 KB（图标子集仍是 12 个，商详页实际用到的组件/设计变量集合基本未变——阶段 3 新增的 20 个组件大多不出现在商详页里，`dist-html/` 按 `.gitignore` 不入库）。

### 1.7 `pnpm docs:build`

摘录（完整输出包含数百个按图标尺寸单独拆分的极小 JS 分包——这是阶段 3 工具改进 §4「文档站图标包」的产物，每个图标尺寸一个懒加载分包；下面只摘出关键行，中间的逐图标分包列表省略）：

```
$ pnpm --filter @ddmc-ds/docs build
✓ 2264 modules transformed.
dist/index.html                           0.58 kB │ gzip:   0.36 kB
dist/preview.html                         0.82 kB │ gzip:   0.40 kB
dist/assets/docs-D0EiBGhf.css             52.95 kB │ gzip:  15.06 kB
…（约 200 个按「图标名+尺寸」拆分的极小 .svg/.js 分包，单个多在 0.1–10 KB 之间，省略）…
dist/assets/main-BmFoXgKh.js               5.48 kB │ gzip:   1.99 kB
dist/assets/preview-bHEljP6U.js            8.86 kB │ gzip:   3.80 kB
dist/assets/Pressable-CBeoEWu0.js         74.57 kB │ gzip:  17.02 kB
dist/assets/all-svgs-lazy-DqrW7Cmi.js     76.32 kB │ gzip:   9.02 kB
dist/assets/manifest-D5XqFAlr.js         178.24 kB │ gzip:  36.60 kB
dist/assets/client-DWSxTio5.js           210.58 kB │ gzip:  65.66 kB
dist/assets/message-Dv0M0awG.js          288.81 kB │ gzip:  94.36 kB
dist/assets/docs-Dqr9Eki-.js             318.62 kB │ gzip:  87.65 kB
dist/assets/ComponentPage-BCh6yVg3.js    504.90 kB │ gzip: 171.93 kB
dist/assets/TokensPage-CUZscaIR.js       609.84 kB │ gzip: 105.51 kB

(!) Some chunks are larger than 500 kB after minification. …
✓ built in 539ms
```

**exit code：0**。构建成功；`ComponentPage`（504.90 KB）、`TokensPage`（609.84 KB）两个路由分包超过 500 KB 的提示与阶段 1/2 验收记录一致，是性能优化建议、不是构建失败，阶段方案没有把文档站体积列入阶段 3 验收指标。`all-svgs-lazy-*.js`（76.32 KB）是 Task 4 fix1 新增的 Icon 组件页全量搜索图库懒加载分包（P3-R7），只在访问 Icon 组件页时才加载，不计入首屏。`TokensPage` 从阶段 2 验收时的 535 KB 增长到 609.84 KB，与设计变量从 519 增至 608 个（§1.5）量级相符，与 P3-PARK-1（文档站入口包体积预算随每个组件增长）描述的现象一致，见 §7。

### 1.8 `pnpm governance check --phase 3`

摘录（本任务写入 `governance/pending/phase-3.json` 六项固定待确认项之后运行）：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 3
阶段 3 还有 6 条待确认：
  - component.candidates  候选组件识别：代理普查的结构指纹没有产生候选组件（governance/census/2026-09-26-proxy-5/structures.json 的 candidates 为空：24 份设计上下文各是不同节点，达不到总体方案 §5.4「结构指纹一致且出现 ≥3 次」的门槛）。本阶段的组件优先级改用全链路 53 屏的组件使用频次代替（阶段方案 §2、§6），原因、替代做法与局限见 governance/evidence/phase-3-candidates.md。真正的候选组件识别（结构指纹聚类）留到 REST 普查到位、pnpm census run 基于全链路页面重新计算后再做；发现候选组件后按总体方案 §5.4 的流程处理（设计负责人批量决定：组件化，或维持现状）。（见 governance/evidence/phase-3-candidates.md）
  - component.derivedIconFamilies  衍生图标族（非 Figma 图标库资产）：……（见 packages/ui/src/icon/rules.md）
  - component.visualNormalizations  视觉归一化——设计负责人可能想推翻的裁决：……（见 docs/superpowers/reports/2026-09-28-phase3-acceptance.md）
  - rules.antdWrappers  antd-mobile 封装组件名单与退出条件：……（见 docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md）
  - rules.componentStatus  组件 status 标注规则：……（见 docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md）
  - rules.contractV2Migration  契约 v2 迁移确认：……（见 docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md）
undefined
/Users/liujiayuan/App/ddmc-ds/tools/governance:
[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL] Command failed with exit code 1: tsx src/cli.ts check --phase 3
[ELIFECYCLE] Command failed with exit code 1.
```

**exit code：1（符合预期）**。六条完整文案见 §6「阶段 3 待确认事项」或直接看 `governance/pending/phase-3.json`，这里每条用「……」省略正文只留标题，避免摘录过长。

**关于结尾的 `undefined`（裁决 4 排查结论）**：这一行以及其后的 `[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]`/`[ELIFECYCLE]` 不是 `tools/governance/src/cli.ts` 打印的——本任务排查确认：① `node --import tsx src/cli.ts check --phase 3`（不经过 pnpm）没有这一行；② 把 cli.ts 换成一个和治理逻辑完全无关的 `console.log('hello'); process.exit(1)` 脚本，同样用 `pnpm --filter <pkg> exec` 跑，会输出一模一样的 `undefined` + `[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]`；把 `process.exit(1)` 换成 `process.exitCode = 1` 结果不变。结论：**这是 pnpm 11.7 的 `--filter <pkg> exec`（含根级 `pnpm governance` 别名）对任意以非零码退出的子命令的固定打印，与 cli.ts 的内容无关**，与阶段 2 验收记录 §1.8 当时给出的解释一致。`check` 命令「有待确认项时非零退出」是 `tools/governance/src/cli.ts` 里 `USAGE` 说明的既定行为，不能也不应该为了掩盖这行 pnpm 自身的提示而改成恒定退出 0。本任务已在 `tools/governance/test/cli.test.ts` 补一条回归测试，锁定 `run()` 自身的真实输出（`out.log`/`out.error`）在 `check --phase 0/1/2/3` 各种场景下都不会出现字面量 `undefined`——如果这一行的真正来源不是 pnpm 而是本文件的某处代码，这条测试会先失败；本次它在第一次运行时就通过（真正的"红"阶段跑不出来，因为 cli.ts 里确实没有对应的缺陷）。**遗留问题**：如果设计负责人/主控会话希望连这行 pnpm 自身的提示也消掉，需要的改动在根 `package.json` 的 `governance` 脚本本身（换一种不经过 `pnpm --filter ... exec` 的调用方式，例如直接 `tsx tools/governance/src/cli.ts`），而不是 `cli.ts`——这不在裁决 4 字面指出的文件范围内，本任务未改动，留待设计负责人决定是否要做（详见任务报告「关注点」）。

## 2. 阶段方案 §1 验收项逐条对照

阶段方案 `2026-09-27-phase3-ui-components-design.md` §1 列了 5 条验收标准：

1. **每个组件四样东西齐全（实现、契约、`rules.md`、示例），目录结构检查与目录测试通过**——`tools/structure` 652 个测试全部通过（§1.1），其中含逐组件的文件集检查；35 个 ui 契约的实现/契约/rules.md/示例均已落地（§3）。
2. **每个示例一张 1:1 基准图；每个可交互组件有点击与键盘操作的浏览器测试**——截图基准见 §4（`packages/ui` 174 张，覆盖阶段 3 新增的 20 个组件的全部示例）；交互测试覆盖情况见 §3 组件状态表的 (c) 列，两处已知缺口（NavBar 无真实交互测试、Button 缺独立键盘测试）在对应组件的 `rules.md`「组件状态：draft」小节里如实记录，不是本条验收项本身不通过——这两个组件恰恰因为这个原因被判定为 `draft`。
3. **契约 v2 落地，现有组件、业务组件、楼层全部迁移到 v2**——Task 1（68f94b4）一次性完成迁移；本任务新增的 `rules.contractV2Migration` 待确认项（§6）请设计负责人确认这套结构本身是否符合预期。
4. **零写死数值，`pnpm lint:tokens` 通过，`TL_UNKNOWN` 检查通过**——§1.3，285 个文件零写死数值；`TL_UNKNOWN`（Task 3，未知 Tailwind 类名检查）是 `lint:tokens` 里的一条规则，同一条命令覆盖。
5. **`pnpm test`、`pnpm typecheck`、`pnpm check:pages`、`pnpm export product-detail`、`pnpm docs:build` 全部通过**——§1.1、1.2、1.4、1.6、1.7，全部 exit 0。

**阶段方案明确不做的范围**（§1「明确不做」）：业务组件（商品卡片、搜索栏、商品信息列表、配料标识、分隔标题）与首页模块（今日疯抢、金刚位、叮咚特色、模块标题）——阶段 4；与 Figma 截图的自动对比报告——总体方案 §5.5 只报告不拦截，本阶段没有 Figma 访问，工具就位留到令牌到位后。两条均未在本阶段实现，符合方案要求。

## 3. 组件清单与状态

**再次强调（task-15-rulings.md 裁决 2）：以下状态直接从 `packages/ui/src/**/*.contract.ts` 的 `status` 字段核对得出**（`grep -rn "status:" packages/ui/src --include="*.contract.ts"`），不是照抄某份报告里写的数字——task-14-report.md 原始版本给出的是 24 stable / 11 draft，但控制会话在提交 `677649d` 里把 Swiper、ImageViewer、InfiniteScroll 三个组件改回 `draft`（评审发现它们的视觉证据不足或含未核实推断，裁决 5「没有证据/含推断即 draft」），本任务据此重新核对，最终结果是：

**21 个 stable、14 个 draft，35 个 ui 契约全部覆盖**。biz（4 个）、blocks（10 个）契约全部保持 `draft`（阶段 4 验收）。

### 3.1 stable（21）

| 组件 | 英文名 | 一句话证据 |
|---|---|---|
| 徽标 | Badge | task-5-report.md；目录测试覆盖全部变体；非交互组件（无回调），但在 NavBar/加购栏等交互父级里被间接测试 |
| 购物车按钮 | CartButton | task-5-report.md；`components.test.tsx`「CartButton 交互」 |
| 弹窗 | Dialog | task-10-report.md §7；`overlays.test.tsx`「Dialog（弹窗）」——点击、Escape、Tab 焦点陷阱、焦点归还 |
| 菜单 | Menu | task-10-report.md §7；`overlays.test.tsx`「Menu（菜单）」——方向键、Enter/Space、Escape |
| 标签 | Tag | task-8-report.md；非交互组件 |
| 商品图标签 | ProductImageTag | task-8-report.md；非交互组件 |
| 疯抢价标签 | FrenzyPriceTag | task-8-report.md；非交互组件 |
| 价格文字标签 | PriceTextTag | task-8-report.md；非交互组件 |
| 通知条 | NoticeBar | task-9-report.md；`components.test.tsx`「NoticeBar 交互」——点击+Enter/Space，44px 热区 |
| 页内提示 | Notification | task-9-report.md；`components.test.tsx`「Notification 交互」 |
| 加减号 | QuantityControl | task-6-report.md；`components.test.tsx`「QuantityControl 交互」 |
| 步进器 | Stepper | task-6-report.md；`components.test.tsx`「Stepper 交互」 |
| 选择按钮 | SelectButton | task-7-report.md；`components.test.tsx`「SelectButton 交互」——方向键、Space |
| 开关 | Switch | task-7-report.md；`components.test.tsx`「Switch 交互」 |
| 底部导航 | TabBar | task-11-report.md；`components.test.tsx`「TabBar 交互」——方向键、roving tabindex |
| 定位 | LocationBar | task-11-report.md；`components.test.tsx`「LocationBar 交互」 |
| 选项卡 | Tabs | task-12-report.md；`components.test.tsx`「Tabs 交互」 |
| 分段筛选器 | SegmentedFilter | task-12-report.md；`components.test.tsx`「SegmentedFilter 交互」 |
| 输入框 | Input | task-13a-report.md；`components.test.tsx`「Input 交互」 |
| 多行输入 | TextArea | task-13a-report.md；`components.test.tsx`「TextArea 交互」 |
| 键盘 | Keyboard | task-13a-report.md；仅用于 mockup，契约本身声明无回调，无需交互测试 |

### 3.2 draft（14）——原因见对应 `rules.md`「## 组件状态：draft」小节

| 组件 | 英文名 | 一句话原因 |
|---|---|---|
| 按钮 | Button | 缺 (a) ddds 逐项对照证据；(c) 也偏薄——只测了点击，没有独立的 Enter/Space 键盘测试（阶段 1 遗留） |
| 列表行 | Cell | 缺 (a)：`default`/`button`/`avatar` 三种既有形态没有对照证据（本任务新增的 switch/select-button 两种已有引用+测试，见 rules.md）；阶段 1 遗留 |
| 横条 | HomeIndicator | 缺 (a)；非交互组件；阶段 1 遗留（仅用于 mockup） |
| 图标 | Icon | 缺 (a)：207 个图标里绝大多数是阶段 1 批量导入、未逐个核对几何，只有个别衍生族有 ddds 行号引用；阶段 1 遗留 |
| 图片查看器 | ImageViewer | 无 ddds/Figma 对照证据（task-13b-report.md 对照表逐项为「不存在」），视觉沿用 antd-mobile 默认映射设计变量；controller 677649d 改回 draft（裁决 5） |
| 无限滚动 | InfiniteScroll | 无 ddds 证据（task-13b-report.md 明确记录），加载态文案样式沿用 antd-mobile 映射设计变量；controller 677649d 改回 draft（裁决 5） |
| 标题栏 | NavBar | 缺 (a)；且 (c) 是真实缺口——四个回调只有 SSR 结构检查，没有一次真正的浏览器点击/键盘事件测试 |
| 可按压容器 | Pressable | 缺 (a)：完全没有 ddds/Figma 视觉来源可比对（阶段 1 抽象组件）；(b)(c) 已满足 |
| 半屏面板 | Sheet | 缺 (a)；阶段 1 遗留，本任务的触控热区改造没有产出完整属性对照表 |
| 超椭圆 | Squircle | 缺 (a)；非交互组件；阶段 1 遗留 |
| 状态栏 | StatusBar | 缺 (a)；非交互组件；阶段 1 遗留（并行会话 8332b32/be6e091 修正了时间文字字距的准确性，但仍未产出完整对照表） |
| 轮播 | Swiper | 指示器颜色/尺寸取自最相近的同类证据（关联推荐分页点、商品主图区浅色叠层）而非直接测量，属未核实推断；controller 677649d 改回 draft（裁决 5） |
| 标题前标签 | TitleTag | 缺 (a)：与同类组件 Tag 不同，从未被 Task 8 或之后任何任务核对过；阶段 1 遗留 |
| 轻提示 | Toast | 缺 (a)；`onClose` 在自动消失时触发、不是用户按压，(c) 的点击/键盘维度不适用；阶段 1 遗留 |

## 4. 截图基准数量

按 `find <package> -path "*__screenshots__*" -name "*.png"` 统计（排除 `node_modules/` 与 `.claude/worktrees/`——后者是其它并行会话各自独立的 git worktree，不属于本仓库工作树的一部分，见 §7 附注）：

| 包 | 基准图数量 |
|---|---|
| `packages/ui` | 174 |
| `packages/biz` | 12 |
| `packages/blocks` | 19 |
| `packages/page` | 0 |
| `apps/docs` | 0 |
| `apps/export` | 0 |
| **合计** | **205** |

`packages/ui` 的 174 张覆盖阶段 3 新增的 20 个组件的全部示例（每个变体/状态一张，目录测试强制）与阶段 1 遗留组件本次改造新增的示例（Cell 的 `cell-switch`/`cell-select-button`）；`packages/biz`/`packages/blocks` 的 12/19 张是阶段 1/2 遗留，本阶段未改动 biz/blocks 层（阶段 4 范围）。

## 5. 治理：裁决 3 的执行结果

### 5.1 重新代为决定的 5 条候选阶梯

`governance/pending/phase-2.json` 里因阶段 3 期间普查适配器/覆盖率工具修复而被自动重新提请确认的 5 条候选阶梯（`scale.color`、`scale.radius`、`scale.size.strokeWeight`、`scale.spacing`、`scale.textStyles`），本任务依据 `governance/census/2026-09-26-proxy-5/coverage.md`（总体覆盖率 99.7%，1813/1819 次）与 `coverage.json` 里按类别、按判定（精确命中/按规则归并/例外）重新算出的明细，用 `pnpm governance resolve <id> --phase 2 --status accepted --by "主会话（代为决定）" --note "…"` 逐条重新决定，结论与此前依据旧普查目录做出的决定一致（沿用候选阶梯，不新增档位）：

| id | 决定 | 候选覆盖率（阶段 2 遗留，proxy-5 report.html） | 最终测量覆盖率（本任务重算，coverage.json） |
|---|---|---|---|
| `scale.color` | accepted | 12 个候选色，低频 31 个，85.9% | 100%（261 精确 + 13 归并 + 3 例外／277） |
| `scale.radius` | accepted | 候选 1.69/2/3/4/6/8/9/12/14/100，95.5% | 100%（156 精确 + 13 归并 + 10 例外／179） |
| `scale.size.strokeWeight` | accepted | 候选 0.5/0.6/1，94.0% | 100%（48 精确 + 2 例外／50） |
| `scale.spacing` | accepted | 候选 19 档，99.2% | 100%（926 精确 + 23 归并 + 1 例外／950） |
| `scale.textStyles` | accepted | 22 个组合，81.5% | 100%（288 精确 + 2 归并 + 23 例外／313） |

完整依据文案见 `governance/decisions/phase-2.json` 里这 5 个 id 的最新一条记录（`decidedBy: "主会话（代为决定）"`，`decidedAt: "2026-09-28"`）。命令执行摘录（以 `scale.color` 为例，其余 4 条形式相同）：

```
$ pnpm governance resolve scale.color --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
已记录 1 条决定（accepted）；还剩 9 条待确认。
```

五条依次执行后，`governance/pending/phase-2.json` 从 10 条待确认降到 5 条（`conventions.modes`、`rules.deprecationFlow`、`rules.figmaCompare`、`rules.phase2Exceptions`、`tokens.yellow50Placeholder`——均为阶段 2 遗留、非本任务范围的固定项，仍待设计负责人处理）。

### 5.2 阶段 1 暂定变量摘要刷新

`tokens.provisional`（阶段 1）内容已随组件落地而漂移（`packages/tokens/dist/tokens.json` 里标 `provisional: true` 的变量从 512 个增至 588 个——阶段 3 新增/坐实的组件值大多仍是 `provisional`）。按裁决 3 的指示，只运行 `pnpm governance seed --phase 1` 刷新这条固定项的摘要与明细，**不代为清除或确认标记本身**：

```
$ pnpm governance seed --phase 1
已写入阶段 1 的固定待确认项，当前共 3 条待确认。
```

刷新后 `pnpm governance check --phase 1` 不再报「内容已经漂移」提示；阶段 1 仍是 3 条真正待确认（`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`），均留给设计负责人。

### 5.3 候选组件证据与 SEEDS[3]

新增 `governance/evidence/phase-3-candidates.md`，记录代理普查结构指纹未产生候选组件的原因（`governance/census/2026-09-26-proxy-5/structures.json` 的 `candidates` 为空）与替代做法（按全链路 53 屏使用频次排序，阶段方案 §2、§6）。

新增 `tools/governance/src/seeds-phase3.ts`（`SEEDS[3]`，六项，已用 `pnpm governance seed --phase 3` 写入 `governance/pending/phase-3.json`）：

1. `component.candidates`——候选组件识别（同上）。
2. `rules.contractV2Migration`——契约 v2 迁移确认。
3. `rules.antdWrappers`——antd-mobile 封装组件名单（Sheet/Toast/Swiper/ImageViewer/InfiniteScroll）与退出条件（Dialog、Menu 触发退出条件改自研）。
4. `rules.componentStatus`——组件 `status` 标注规则（三条件 a/b/c，见 §3 开头）。
5. `component.derivedIconFamilies`——8 个非 Figma 图标库衍生族（Minuses/Checks/TriangleUp/TriangleDown/Emoji/Shift/Shift filled/Backspace），需设计负责人确认是否回写 Figma。
6. `component.visualNormalizations`——三处可能想推翻的视觉归一化裁决（P3-R8/P3-R13/P3-R14）。

六项完整文案见 §1.8 命令摘录（因单条过长已省略正文，只列标题）或直接查看 `governance/pending/phase-3.json`。

## 6. 阶段 3 待确认事项汇总

- **阶段 0**（1 条真正待确认 + 2 条代为决定待追认，未变）：`conventions.naming`（命名规范 v1）；`rules.snap`、`rules.lintExemptions`（代为决定待追认）。
- **阶段 1**（3 条真正待确认，摘要已刷新，见 §5.2）：`rules.figmaWriteback`、`tokens.provisional`（588 个暂定变量）、`conventions.namingRevision`。
- **阶段 2**（5 条真正待确认 + 20 条代为决定待追认，见 §5.1）：真正待确认的是 `conventions.modes`、`rules.deprecationFlow`、`rules.figmaCompare`、`rules.phase2Exceptions`、`tokens.yellow50Placeholder`；20 条代为决定待追认里含本任务重新确认的 5 条候选阶梯（内容已刷新为 proxy-5 依据）。
- **阶段 3**（6 条真正待确认，全部本任务新增，见 §5.3）：`component.candidates`、`component.derivedIconFamilies`、`component.visualNormalizations`、`rules.antdWrappers`、`rules.componentStatus`、`rules.contractV2Migration`。

设计负责人可用 `pnpm governance resolve <id> --status accepted|rejected|modified [--note 说明] [--by 设计负责人]` 逐条处理，用法见阶段 2 验收记录 §6.1（本任务未改动该机制本身，除了 §1.8 排查过的 `undefined` 输出问题）。

## 7. 决定汇总（逐字引用主会话提供的版本）

> 以下内容逐字复制自 `.superpowers/sdd/2026-09-27-phase3-ui-components/phase3-decisions.md`（主会话在本任务开始前提供，未提交到 git，属 `.gitignore` 排除的 `.superpowers/` 目录），按 task-15-rulings.md 裁决 1 的要求原样收录，不删改任何一条的理由/代价。编号 `P3-R*` 与阶段 3 执行账本一致；「规格」开头的是阶段方案里已写明的决定。

<!-- 逐字引用开始 -->

# 阶段 3 代为决定清单（主会话，供验收记录「决定汇总」使用）

格式：编号｜决定｜理由｜代价 / 如何推翻。编号 P3-R* 与执行账本一致；「规格」开头的是阶段方案里已写明的决定。

## 规格层面（阶段方案 docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md）
- 规格 §2｜选项卡、菜单、开关、步进器、通知条、分段筛选器自研，不封装 antd｜ddds 里都是固定布局，自研更易 1:1｜键盘与读屏支持自写，交互测试覆盖。
- 规格 §2｜日期/级联/选择器/下拉刷新/索引栏不封装，留到阶段 5 页面需要时｜YAGNI｜阶段 5 可能补一两个封装组件。
- 规格 §3｜契约 v2 一次性迁移所有契约，不留 v1 兼容层｜只有本仓库在用｜改动面大，由结构/目录测试与全部截图兜底。
- 规格 §6｜候选组件识别留到 REST 普查；本阶段按 53 屏使用频次排序｜代理普查结构指纹没有产生候选｜令牌到位后重新计算。

## 执行中的裁决
- P3-R1｜实现与任务评审用 sonnet，最终评审用 opus；上下文过大的实现者在修复轮换新实例｜设计负责人的额度要求｜必要时升级模型。
- P3-R2｜可客观验证的小修由主会话直接改并记账｜效率｜极小。
- P3-R3｜楼层 ctx.handler/emit 按契约推导载荷类型并入 Task 2｜规格 §3 要求且无其他任务认领｜Task 2 略增。
- P3-R4｜契约 v2 的回调/事件增加可选 description｜label 应是简短展示名｜一个可选字段。
- P3-R5｜$event 运行时按点分路径下钻、空字符串取整个载荷，与校验器一致｜两者此前不一致｜键名本身含"."的载荷字段不可达（目前没有）。
- P3-R6｜组件落地时同一提交删除其组件值组的 plannedComponent；每个组件任务在报告里给出与 ddds 的逐项对照表｜"计划中"语义随落地失效；对照表是 stable 判定依据｜无。
- P3-R7｜文档站 Icon 组件页加全部图标的按名搜索图库（懒加载）｜规格 §4"Icon 组件页按需加载全部图标"的实际用途｜一个文档站组件。
- P3-R8｜标题栏购物车角标统一为 Badge 小号（12px），不保留 ddds 标题栏自绘的 14px｜规格 §5 要求两处角标统一；14px 不是徽标的任何变体｜比标题栏 Figma 小 2px；加 Badge 中号即可恢复。
- P3-R9｜删除 CartButton 的"黑夜"变体与 cart-button.night-overlay｜证据错误归属（节点 22765:49778 是商品卡「缺货公告」遮罩）｜若 Figma 有真实黑夜视觉，再加回。
- P3-R10｜新增裸横杠图标族 Minuses（Pluses 的横杠部分），步进器改用｜图标库只有带外框的减号，不能用改色掩盖外框｜多一个非 Figma 图标库资产，列入回写 Figma 清单。
- P3-R11｜动效时长改为 DTCG duration 类型（CSS 变量自带 ms），修复开关过渡失效｜根因在设计变量类型｜构建与文档站随之调整（已完成）。
- P3-R12｜新增裸对勾图标族 Checks，几何取自 ddds 选择按钮对勾路径｜Check 2 带圆环；由其内部小勾派生偏小，改按 ddds 几何｜列入回写 Figma 清单。
- P3-R13｜促销栏的标签统一为 Tag 的 18 尺寸（Figma 组件库有依据）｜ddds 标签只定义 4 种尺寸，促销栏手写的 4/2/12 不是其中之一｜比商详 Figma 内边距多 2px、圆角多 1px、字号小 1px；加一档 Tag 尺寸即可恢复。
- P3-R14｜两处 ΔE 2.19、2.61 的浅粉色合并到已有变量（超出自动吸附阈值，人工判定）｜减少近似色变量｜颜色轻微偏移；可拆回独立变量。
- P3-R15｜促销栏、服务栏卡片改为整宽（修复阶段 1 的按钮收缩问题）｜此前卡片宽度随内容收缩｜相关截图按预期变化。
- P3-R16｜设计变量路径的存在性/类型校验只在 node 侧（校验器、测试），运行时只做语法校验｜避免把变量清单打进每个页面产物｜演示里写错路径由 node 侧检查发现。
- P3-R17｜设计变量构建生成按类型的路径联合类型（ColorTokenPath 等），Tag 的色调参数用它｜TSX 调用处写错路径编译期报错｜类型文件增大，运行时零成本。
- P3-R18｜弹窗自研而非封装 antd（总体方案 §5.3 退出条件）｜antd Dialog 缺焦点/无障碍/色调钩子；ddds 弹窗无动画、用 body overflow 锁滚动，自研 1:1；CenterPopup 会引入 ddds 没有的动画｜缺 iOS 感知的滚动锁，原型可接受，阶段 5 复评。
- P3-R19｜ddds 有 Figma 导出资产时逐字节搬运为组件自带资产（底部导航各 Tab 图形与 AI 位、定位福利中心），不以通用图标近似｜1:1 还原｜导出与文档体积增加（仅用到的页面）。
- P3-R20｜资产的图层位置作为资产内部比例（百分比 inset，px 精确换算并注明出处）放在资产旁的类型化模块里，不登记成逐层设计变量；不搬运 ddds 未渲染的资产；不优化资产｜不让设计变量膨胀；保真优先｜无。
- P3-R21｜Task 13 拆成 13a（输入框/多行输入/键盘）与 13b（轮播/图片查看器/无限滚动）两次派发与评审｜风险面不同｜无。
- P3-R22｜键盘的 Shift（描边/实心）与删除键图标按 ddds 路径派生为新图标族｜替代图标形状不符、状态无法区分｜图标 +3，列入回写 Figma 清单。
- P3-R23｜Cell 补齐阶段 1 延后的「开关」「单选按钮」右侧类型（开关、选择按钮已落地）｜阶段 1 延后的唯一原因已消失｜无。

## 已停放 / 移交的事项
- P3-PARK-1｜文档站入口包体积预算随每个组件增长（示例集中打包）｜建议阶段末修复波或阶段 4 前按组件拆分示例。
- P3-PARK-2｜分段筛选器"选中 + 可排序 + 默认顺序"状态无截图基准｜阶段末修复波补示例。
- P3-PARK-3｜status-bar.json 的错误结论｜已由用户启动的并行会话修复（8332b32、be6e091）。

<!-- 逐字引用结束 -->

**本任务（Task 15）新增的裁决**（不在上面逐字引用的范围内，单独列出）：

- **裁决 4 排查结论**｜`pnpm governance check` 结尾的孤立 `undefined` 不是 `tools/governance/src/cli.ts` 的缺陷，是 `pnpm --filter <pkg> exec` 对非零退出码的固定打印（三次独立复现，见 §1.8）｜无法在 cli.ts 里修，消除它需要改根 `package.json` 的 `governance` 脚本调用方式，超出裁决 4 字面指出的文件范围，本任务未做｜如果要做，把 `governance` 脚本换成不经过 `pnpm --filter ... exec` 的直接调用。
- `component.derivedIconFamilies`/`component.visualNormalizations`/`rules.antdWrappers`/`rules.componentStatus`/`rules.contractV2Migration`/`component.candidates`——六条新增的阶段 3 固定待确认项本身（§5.3），是把已经做出的裁决（P3-R8/13/14 等）与既有事实（衍生图标族、契约结构、antd 名单）登记为待设计负责人确认的条目，不是新的裁决。

## 8. 并行会话落地的提交

用户的多个并行会话在本阶段（尤其是 Task 14 执行期间）曾对本仓库主分支发起过修复，下面逐一核对**实际落到 `main` 分支**的提交（`git merge-base --is-ancestor <commit> main` 验证），不包含仍停留在独立分支/worktree、尚未合并的工作：

| 提交 | 说明 | 核对方式 |
|---|---|---|
| `8332b32` | fix(tokens)：状态栏时间文字补上字距 -0.41px，更正此前"typography 组合不支持该字段"的错误说明 | 已确认是 `main` 的直接祖先提交；Task 14 报告 Concerns 已记录，本任务未重复认领 |
| `be6e091` | fix(ui)：StatusBar 读取字距变量，与 ddds 状态栏一致；7 张基准图变化（StatusBar×4 + SecondaryTemplate×3） | reflog 显示为 `fix/status-bar-time-text-letter-spacing` 分支的 fast-forward 合并；即 P3-PARK-3 的解决 |

这两个提交对应 P3-PARK-3（已解决，见 §7 末尾），改动范围（`packages/tokens/src/component/status-bar.json`+`dist/`、`packages/ui/src/status-bar/StatusBar.tsx`、`packages/ui/test/components.test.tsx`、StatusBar/SecondaryTemplate 基准图）与本任务、Task 14 均无重叠。

**核对但未落地到 main 的其它并行工作**（本任务只做只读核对，未采纳、未认领其结论，如实记录供设计负责人知情）：

- Toast/Notification 背景模糊的 `-webkit-backdrop-filter` 前缀修复：存在**两个独立分支**各自的一次提交——`claude/jovial-herschel-e79b66`（`8551d90`，改文档站 BlurScale 演示）与 `claude/priceless-rosalind-46ecba`（`1156ce7`，改 `packages/ui` 的 Notification 组件本体）——都还没有合并进 `main`（`git merge-base --is-ancestor` 均为否）。两者要解决的是同一个 Safari/iOS 16.4–17.x 内联 style 缺 `-webkit-` 前缀的问题，尚未看到谁会被采纳/是否会冲突。
- 另有一个同主题分支 `fix/toast-backdrop-filter-guard`（工作树在另一会话的临时目录下），目前指向 `9ca36a1`（`main` 的祖先），没有任何独有提交（`git diff main...fix/toast-backdrop-filter-guard --stat` 为空），即尚无内容。
- `componentMap` 跟随弃用流程、覆盖率随之重算（`claude/wonderful-dijkstra-30f80d` 分支，提交 `2c0d27a`/`f76152e`/`924df19`）：同样未合并进 `main`。这个分支自己新增了 `governance/decisions/phase-3.json`（2 条例外：`exception.nav-bar-badge-normalized-to-badge-small`、`exception.promo-bar-art-text-simplified`）与 `governance/evidence/phase-3-exceptions.md`，并且**原地重写了 `governance/census/2026-09-26-proxy-5/coverage.json`/`coverage.md`**（该分支自己的提交说明：总体覆盖率仍是 99.7%／1813/1819，但内部构成变化——语义 1648→1646、阶段 1 组件值 32→29、阶段 2 起新登记组件值 92→94、例外 41→44）。这意味着：① 一旦合并，会与本任务新建的 `governance/pending/phase-3.json`（SEEDS[3] 六项）在同一批 `governance/*/phase-3.json` 文件上产生并发修改——不是内容冲突（写的是不同 id），但需要留意合并顺序，合并后应重跑 `pnpm governance check --phase 3` 确认两批条目都还在；② 本任务 §5.1 重新代为决定 5 条候选阶梯时引用的 `coverage.json` 精确命中/按规则归并/例外的**细分计数**（如颜色 261+13+3／277）是对着当前（该分支合并前）的 `coverage.json` 算的，如果该分支后续合并，这些细分计数可能随 componentMap 归属调整而小幅变化——总体覆盖率与「候选阶梯是否需要新增档位」这个决定本身按该分支自己的说明不受影响（总数不变），但设计负责人核对这 5 条决定时，如果那时 `coverage.json` 已经因为这个分支的合并而更新，看到的细分数字可能与本记录 §5.1 表格里的不完全一致，这是数据来源本身在这次验收之后可能继续演进导致的，不代表本次决定有误。
- **本任务简报点名、但未找到任何落地或未落地提交的三项**：Cyrillic 图标名（`packages/ui/src/icon/names.ts` 里 `"Сalculator 1"`/`"Сalculator 2"` 目前仍是西里尔字母 С，不是拉丁字母 C——核对过 `main` 与全部本地分支，没有任何一次提交修复过这处）、`packages/page` 测试临时目录清理（history 里能找到的两条同类提交 `8f2e805`/`fc4b333` 都是阶段 0/1 时期的旧提交，不是本阶段新触发的清理）、`design-context.ts` 祖先字重继承（同类修复 `fe4b780`/`d1915ca` 也是阶段 2 时期已经做过的旧工作）。这三项对应的并行会话看起来还没有产出任何可核对的提交（对应的 worktree 目录也已不在——`.claude/worktrees/` 下现存的三个分别是上面两个 Toast 修复分支与 `wonderful-dijkstra`），如实记录为「未找到证据」而不是编造它们已经完成。

## 9. 待阶段末修复波处理

- **P3-PARK-1**——文档站入口包体积预算随每个组件增长（示例集中打包，未按组件代码分割）。本次 `docs:build` 的 `TokensPage`（609.84 KB）、`ComponentPage`（504.90 KB）两个分包继续增长（§1.7），现象持续存在，建议阶段末修复波或阶段 4 开工前按组件拆分示例。
- **P3-PARK-2**——分段筛选器「选中 + 可排序 + 默认顺序」状态没有截图基准（只有 SSR 结构测试覆盖）。本任务未新增该状态的示例，仍待阶段末修复波补上。
- **P3-PARK-4**（task-14-report.md 记录，编号沿用其发现顺序）——Cell 的 `switch`/`select-button` 尾部类型的可点击热区低于 44px（继承自 Task 7 Switch/SelectButtonOption 的既有设计：Switch 24/32px 高、SelectButtonOption 24px），是扩大控件热区还是维持现状需要设计负责人做取舍，留待修复波处理。

（P3-PARK-3 已解决，见 §7 末尾与 §8。P3-PARK-1、P3-PARK-2、P3-PARK-4 已在修复波中解决，见 §11。）

## 10. 待设计负责人处理的事项汇总

- **Figma 令牌**——仍阻塞阶段 0 Task 13 真实普查，进而阻塞候选组件识别（§5.3）与本阶段全部覆盖率数字的最终确认。
- **阶段 0/1/2/3 待确认项**——见 §6，共 15 条真正待确认 + 22 条代为决定待追认（阶段 0 的 2 条 + 阶段 2 的 20 条，其中 5 条已用本任务的新证据重新确认）。
- **衍生图标族是否回写 Figma**（`component.derivedIconFamilies`）、**三处视觉归一化是否推翻**（`component.visualNormalizations`）、**antd 封装名单与退出条件是否认可**（`rules.antdWrappers`）、**组件 status 标注规则是否认可**（`rules.componentStatus`，尤其是"Pressable 这类没有视觉来源的抽象组件是否也要受此规则约束"）、**契约 v2 结构是否认可**（`rules.contractV2Migration`）——阶段 3 新增的 6 条待确认项，见 §5.3、§6。
- **`pnpm governance check` 结尾的 pnpm 自身提示**（§1.8「关于结尾的 undefined」）——是否要改根 `package.json` 的 `governance` 脚本调用方式来消除这行无害但容易让人误以为出错的输出，留待设计负责人/主控会话决定（不在裁决 4 字面指出的 cli.ts 范围内，本任务未擅自改动）。
- **P3-PARK-1/2/4**（§9）与并行会话尚未合并的工作（§8）——阶段末修复波处理范围。

## 11. 阶段收尾：最终评审、修复波与统一复审

### 11.1 最终评审（opus）
结论是「修完即可关闭」，没有 Critical，有 8 个 Important：

- I1：回调载荷模型不统一，有位置参数，与声明的 payload 不符。
- I2：文档站入口包体积的根因是导航引入了全部契约，P3-PARK-1 当初的诊断有误。
- I3：运行时包里带着编写期数据（完整契约、整份 `values`）。
- I4：token 路径的 node 端校验只写了文档，没有接入。
- I5：没有触控热区政策，热区算法复制了约 9 份。
- I6：值控件违反 P1-R11。
- I7：antd 全局 CSS 让各包的测试环境不一致。
- I8：截图清单靠手工维护。

精简版与各项的具体位置见证据归档 `2026-09-28-phase3-evidence/final-review.md`。

### 11.2 修复波（Track A–F，依次执行）

| 跑道 | 内容 | 提交 |
|---|---|---|
| A | 跨组件 API 约定 `packages/ui/CONVENTIONS.md`；回调改为对象载荷，`onChange` 一律可选；值控件遵守 P1-R11；命名与禁用态建模统一；徽标数据统一为 `badge`；回调签名的类型级测试 | `1827ba1` `2ba8084` `8add6ce` `6470afb` `6a69a36` |
| B | 纯 CSS 触控热区工具类 `hit-area-min/-y/-e/-s`，替换 9 份 JS 实现，补齐 CartButton/Stepper/QuantityControl/Switch/SelectButtonOption；Cell 值控件行包 `<label>`（PARK-4）；5 处无障碍名称改为可覆盖；`elementFromPoint` 探针测试 | `a0da762` `4517ad9` `dd0de5a` `31581fc` `6ceac8e` |
| C | 共享行为 hooks：`useRovingFocus`、`useOverlayFocus`、浮层栈 `useEscape`；Dialog/Menu/ImageViewer/Sheet 迁移；Dialog 锁住设备框里的滚动容器；移除 mock 默认值；共享分层图形 primitive | `78c437c` `54a1174` `05ae8de` `6812493` |
| 主会话 | Sheet 初始焦点改为标题（P3-R26），补设备滚动锁定和 `closeLabel` | `72fe356` |
| D | `tokenKind` 与校验器 `E_TOKEN_PATH`；清单给出 `enum`；`componentMap` 修正与守卫；徽标/键盘两处字面量改为别名；清理契约文案里的过程记录；TL_UNKNOWN 依赖钉死版本 | `1804b9b` `11ede06` `49647f7` `24e2efd` `4bd46ab` |
| E | `:root body` 统一测试环境，截图容器 `lineHeight: 0`；截图循环由契约推导并加完整性守卫；图标四尺寸测试；PARK-2 状态；`dialog-multi-actions` 定序 | `f1a5b1a` `310f398` `7830b1c` |
| F | `*.meta.ts` 拆分（组件不再引入完整契约）；`jsonSchema` 懒计算；`@ddmc-ds/tokens/numeric` 数值小模块；antd 封装名单改为从契约 `base` 推导；三个根节点补显式 `w-full`；文档站生成式导航索引，ComponentPage 按 source 懒加载；图标库从 680 个分包合成 1 个 | `381fd96` `2cc6f2a` `2b9804f` `0e6a5ff` `2f9a702` `ce9a3a1` |

### 11.3 收尾阶段新增的决定（补充到 §7 决定汇总）
- **P3-R24**｜不修改根目录的 governance 脚本：`check` 末尾那行孤立的 `undefined` 来自 pnpm 本身，只在 README 里说明｜原因在我们的代码之外｜噪音仍在，只影响观感。
- **P3-R25**｜`stable` 的定义：API 符合 CONVENTIONS、视觉经 ddds 对照且有证据、示例覆盖全部变体与状态、有点击和键盘测试；设计变量的 `provisional` 与组件状态无关｜最终评审指出 stable 同时承载了两种含义｜API 调整都在阶段 3 关闭前完成，所以不存在对 stable 组件的破坏性修改。
- **P3-R26**｜Sheet 打开时，有标题就聚焦标题（`tabIndex=-1`，无焦点环），否则聚焦内容里第一个可聚焦元素，再否则聚焦关闭按钮｜WAI-ARIA APG 允许把焦点放在浮层顶部的静态元素上；这样原型截图和导出页面的打开态不会出现焦点环，真机上也不会一打开就弹键盘｜键盘用户要多按一次 Tab 才到关闭按钮。

### 11.4 统一复审与最终结果
统一复审逐项核实了 I1–I8、PARK-2、范围内的次要项以及 P3-R25/R26。它做了几次「临时改动、验证、撤销」的实测，例如挪走一张基准图，确认完整性守卫会报错。结论：**阶段 3 可以关闭**，修复波没有引入新的 Critical 或 Important 问题。

| 命令 | 最终结果 |
|---|---|
| `pnpm -r run typecheck` | 11/11 通过 |
| `pnpm -r run test` | 全部通过，共 4004 个：tokens 133、governance 74、token-lint 124、ui 1633、figma 379、biz 103、blocks 167、structure 788、page 251、export 48、docs 304 |
| `pnpm lint:tokens` | 332 个文件，没有写死数值 |
| `pnpm check:pages` | 1 个页面，没有问题 |
| `pnpm manifest` | 设计变量 608、组件 39、楼层/骨架 10、页面 1 |
| `pnpm export product-detail` | 661 KB / 2048 KB（修复波之前 725 KB） |
| `pnpm docs:build` | 通过；文档站入口 663 KB（修复波之前 752 KB），ComponentPage 分包从 540 KB 降到 61–86 KB |

- 组件状态：ui 层 35 个契约，**21 stable / 14 draft**（以契约 `status` 字段为准）。
- 截图基准：206 张，其中 ui 175、biz 12、blocks 19。
- Track E 改动了 65 张 ui 基准图，经抽查和统一复审核实，只是截图容器的行盒支柱效应，组件像素没有变化；biz 和 blocks 的基准图没有变化。

### 11.5 带入交接的遗留（均已记录，风险低）
- 文档站 `PreviewComponent` 仍是一次性全量加载示例：非急切 glob 会触发 `@vitest/mocker` 的 `wrapDynamicImport` 限制，已写在文件头注释里。
- `componentMap` 的修正范围比未合并的并行分支 `claude/wonderful-dijkstra-30f80d` 窄，合并那个分支时需要手工协调，以它的超集逻辑为准。
- NoticeBar 关闭图标的热区略超出组件右内边距。这是 `rules.md` 里记录过的取舍，目前没有裁切祖先。
- LocationBar「消息」图标的无障碍名称仍然写死，与 ImageViewer、Keyboard 的例外同属一类，见 CONVENTIONS 第 5 节。
- `docs:build` 里 TokensPage 和全量图标懒加载分包超过 500 KB 的警告是之前就有的。
- 部分组件值的 `$description` 仍以「阶段 N 任务 X」作为出处引用。它们进 `tokens.json`，不进组件清单，属于出处说明而不是过程噪音。

### 11.6 证据归档
执行台账目录是 git 忽略的，收尾时已删除。其中的全部报告、裁决、评审、修复波报告和逐项 ddds 对照表归档在 `docs/superpowers/reports/2026-09-28-phase3-evidence/`。

