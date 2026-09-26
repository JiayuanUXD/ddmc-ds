# 阶段 1 验收记录

> 首次日期：2026-09-25；本次刷新：2026-09-26（final-fix Track E，收尾整个最终修复波次后重新跑一遍全部验收命令并更新本记录）。
> 依据：阶段方案 `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md` §8「检查与质量」；总体架构方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` §9「阶段路线与验收」阶段 1 一行。
> 范围：Task 1–12，以及最终评审后的修复波次（final-fix Track A 设计变量、Track B 基础组件、Track C 楼层与导出、Track D/D2 页面引擎、Track E 目录级检查与文档）全部完成后，在仓库根目录（`~/App/ddmc-ds`，分支 `main`）依次重新运行下面每条验收命令，原样贴出真实输出摘录（下文每条命令输出前都标注「摘录」二字），不做编造或美化。

## 1. 验收命令逐条结果

### 1.1 `pnpm lint:tokens` — 零写死数值

扫描范围（`tools/token-lint/exemptions.json` 的 `files`）：

- `include`：`packages/*/src/**/*.{ts,tsx,css}`、`apps/*/src/**/*.{ts,tsx,css}`、`content/pages/*/drafts/**/*.{ts,tsx,css}`
- `exclude`：`packages/tokens/**`（设计变量源文件自己就是原始值/别名的登记处，不适用"不能写字面量"这条规则）、`**/*.test.{ts,tsx}`、`**/*.demos.tsx`、`**/*.stories.tsx`、`**/node_modules/**`、`**/dist/**`

符合阶段方案 §8 的检查范围要求：只查组件/楼层/页面草稿的**实现代码**，示例、测试、构建产物不检查。

摘录：

```
$ pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts
检查了 126 个文件，没有发现写死的数值。
```

**exit code：0**

### 1.2 `pnpm check:pages` — 零 `E_`

摘录：

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts
检查了 1 个页面，没有发现问题。
```

**exit code：0**（当前 `content/pages/` 下只有 `product-detail` 一个页面配置，没有输出任何 `E_`/`W_` 编号。`check:pages` 具体检查哪些项、每个错误编号的含义，见 `packages/page/README.md`「错误编号」一节——它和 `pnpm manifest` 各自独立读取契约与页面内容，manifest 的产物不参与这条命令的校验，见 README.md 的命令说明。）

### 1.3 `pnpm test && pnpm typecheck` — 全部通过

两条命令分别单独运行（便于各自记录完整摘录；结果等价于用 `&&` 连接——两条都以 0 退出）。

**`pnpm test`**（`pnpm -r run test`）摘录：

```
Scope: 11 of 12 workspace projects
tools/governance test:  Test Files  4 passed (4)   /  Tests   30 passed (30)
packages/tokens test:   Test Files  2 passed (2)   /  Tests   26 passed (26)
tools/token-lint test:  Test Files  5 passed (5)   /  Tests   56 passed (56)
tools/figma test:       Test Files 16 passed (16)  /  Tests  136 passed (136)
packages/ui test:       Test Files 17 passed (17)  /  Tests  258 passed (258)
packages/biz test:      Test Files  4 passed (4)   /  Tests   77 passed (77)
packages/blocks test:   Test Files  7 passed (7)   /  Tests  127 passed (127)
tools/structure test:   Test Files  2 passed (2)   /  Tests  355 passed (355)
packages/page test:     Test Files 12 passed (12)  /  Tests  214 passed (214)
apps/export test:       Test Files  6 passed (6)   /  Tests   48 passed (48)
apps/docs test:         Test Files  3 passed (3)   /  Tests   11 passed (11)
```

合计 **11 个有测试脚本的工作区包（第 12 个是新增的 `tools/structure`，同样有测试脚本，已计入上面）、78 个测试文件、1338 个用例，全部通过**。

日志里仍会出现两类信息行，都是被测代码自己在覆盖"错误路径"分支时按设计打印的，不是用例失败（各包 `Test Files`/`Tests` 行都是 `passed`）：

- `packages/ui test: [console.warn] [Icon] 未找到图标：name="__demo_unknown__" size=24`——Icon 组件示例故意用一个不存在的图标名，验证"未知图标不抛错、只打印告警并渲染占位元素"这条安全网。
- `packages/page test: 出错：找不到设计变量清单：…`、`共 N 个错误、0 个警告，涉及 1 个页面中的 1 个。`——`check-pages`/`manifest` 的错误路径测试（缺清单文件、页面配置格式错误等）故意构造异常输入，断言脚本报出中文错误而不是让原始堆栈冒出去。

final-fix Track B 已经修好了此前 `packages/ui` 测试日志里出现的 React"试图同步卸载一个根"告警（`Attempted to synchronously unmount a root`，`DeviceProvider` 的卸载时序问题）——本次重新运行没有再出现这条告警，之前记录里"这是良性噪音，不是失败"的说明本身已经不再需要（问题已修，不是"噪音可以忽略"）。

**exit code：0**

**`pnpm typecheck`**（`pnpm -r run typecheck`）摘录：

```
Scope: 11 of 12 workspace projects
packages/tokens typecheck: Done
tools/token-lint typecheck: Done
tools/governance typecheck: Done
tools/figma typecheck: Done
packages/ui typecheck: Done
packages/biz typecheck: Done
packages/blocks typecheck: Done
tools/structure typecheck: Done
packages/page typecheck: Done
apps/export typecheck: Done
apps/docs typecheck: Done
```

**exit code：0**

### 1.4 `pnpm export product-detail` — 打印体积，小于 2 MB

摘录：

```
$ pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts product-detail
✓ 1123 modules transformed.
✓ product-detail.html

预算检查：
  ✅ product-detail.html  666 KB / 2048 KB（余量 1382 KB）
     JS 564 KB · CSS 41 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个

✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/dist-html
```

**exit code：0**（666 KB，远低于 2 MB 预算；`dist-html/` 按仓库 `.gitignore` 不入库。体积比 Task 1–12 完成时的 671 KB 又小了一点，final-fix 各条轨道净增净减互相抵消，没有明显膨胀。）

### 1.5 `pnpm docs:build` — 成功

摘录：

```
$ pnpm --filter @ddmc-ds/docs build
✓ 2036 modules transformed.
dist/index.html                            0.43 kB │ gzip:   0.32 kB
dist/assets/index-CQiIRod7.css             47.37 kB │ gzip:  14.00 kB
dist/assets/index-CBwIzpHl.js           1,692.48 kB │ gzip: 457.50 kB
(!) Some chunks are larger than 500 kB after minification. …
✓ built in 334ms
```

**exit code：0**。构建成功；Vite 提示主 JS chunk 超过 500 KB 建议代码分割，这是性能优化建议、不是构建失败，阶段方案没有把文档站体积列入阶段 1 验收指标，留作后续阶段的优化项。

### 1.6 `pnpm governance check --phase 1` —（预期）非零退出

摘录：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 1
阶段 1 还有 3 条待确认：
  - conventions.namingRevision  命名规范 dimension 修订：…（见 docs/conventions/naming.md）
  - rules.figmaWriteback  Figma 回写插件验证：…（见 docs/guides/figma-writeback.md）
  - tokens.provisional  暂定设计变量：…当前 packages/tokens 共 387 个设计变量标记为 provisional: true。…（见 packages/tokens/dist/tokens.json）
```

**exit code：1（符合预期）**。三条都需要设计负责人处理，本任务不代为决定：

| id | 等待设计负责人做什么 |
|---|---|
| `rules.figmaWriteback` | 按 `docs/guides/figma-writeback.md` 在 Figma 桌面端实际安装插件、导入回写文件（Track A 起格式已改为按 DTCG 嵌套分组的 `{primitive,semantic,component,composite}.json` 四个文件），并对照总体方案 §4.6 的四项条件验证（免费、按路径创建更新、更新时保留已有变量、支持别名） |
| `tokens.provisional` | 阶段 0 的真实普查需要设计负责人提供 Figma 令牌才能开始（阶段 0 Task 13–14 阻塞项）；普查完成后在阶段 2 用结果复核这 387 个暂定变量 |
| `conventions.namingRevision` | 确认阶段 1 对命名规范 v1 做的 dimension 分级修订（与阶段 0 待确认项 `conventions.naming` 一并确认） |

在设计负责人完成对应操作后，由工程侧执行 `pnpm governance resolve <id> --status accepted|rejected|modified --note <说明>` 记录决定，`pnpm governance check --phase 1` 才会转为 0 退出。这一条与 Task 1–12 完成时相比没有变化（3 条待确认项、387 个暂定变量，数字相同——final-fix 各条轨道没有新增设计变量，也没有解决 Figma 令牌阻塞）。

## 2. 阶段 1 决定汇总（设计负责人可推翻）

> 以下内容逐字复制自 `.superpowers/sdd/2026-09-25-phase1-pdp-slice/phase1-decisions-zh-v2.md`（final-fix 全部轨道完成后，由控制会话更新的版本，取代此前的 `phase1-decisions-zh.md`），供设计负责人查阅、按需推翻。

<!-- 逐字引用开始 -->

## 阶段 1 决定汇总（主会话代为决定，可集中推翻）

授权依据：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。每条写明决定、理由、推翻代价。

| 编号 | 决定 | 理由 | 如果推翻的代价 |
|---|---|---|---|
| P1-R1 | 阶段 0 的真实普查等令牌期间先做阶段 1，设计变量全部标「暂定」 | 除此之外只能空等；授权允许继续 | 阶段 2 用普查结果复核取值（组件只引用变量，不用改组件） |
| P1-R2 | 楼层契约定义参数形状，模拟数据按契约写 | 契约是架构里的唯一来源 | 无 |
| P1-R3 | 实现与评审默认用 sonnet，只在修复第 4–5 轮或最终评审升级 | 设计负责人要求节省额度 | 个别任务多一轮修复 |
| P1-R4 | 先做 Task 8（楼层）再做 Task 7（页面引擎） | 页面引擎要用楼层包定义的类型，楼层包不依赖页面引擎 | 无（只是顺序） |
| P1-R5 | 纯 node 工具（页面校验、清单生成，以后的 AI 生成）只通过各包的 `contracts` 入口读契约；每个楼层拆成节点安全的 `<name>.contract.ts` 与带渲染的 `index.tsx`；校验器只接受契约注册表 | antd-mobile 的 CJS 入口会 `require` CSS，node 里直接导入主入口会崩溃；契约是数据，应放在不含界面代码的模块里 | 每个楼层多一个文件 |
| P1-R6 | 所有可点区域统一用 ui 的 `Pressable`（原生 button），必须可聚焦、可用键盘操作 | 总体方案 §5.5「保留基本语义（可聚焦）」，键盘交互测试是拦截项 | 无 |
| P1-R7 | 修正截图缩放（测试页面把 iframe 缩到约 0.888 倍），基准图统一为 1:1 | 楼层会新增大量基准图；以后与 Figma 对比需要 CSS 像素等于图片像素 | 一次性重生成基准图 |
| P1-R8 | 骨架注册键与 `data-ddmc-template` 取 `secondary`/`sheet`；骨架契约名取 `SecondaryTemplate`/`SheetTemplate` | 契约名必须是 PascalCase；避免与 ui 的 `Sheet` 组件在文档站和清单里撞名 | 改名 |
| P1-R9 | 状态指向不存在的浮层用独立错误编号 `E_STATE_OVERLAY` | 任务书的编号表是「至少包括」；`E_STATE_PATCH` 专指 patch，`E_ACTION_TARGET` 专指动作 | 改一个编号 |
| P1-R10 | 楼层/骨架类型的 `render` 改为方法写法，注册表直接用 `Record<string, Block<any>>` | 从根上解决 TypeScript 逆变问题，不需要每个调用方做类型转换；运行时安全不变（渲染前都经过契约校验） | 无 |
| P1-R11 | 禁止「点了没反应」的假按钮：组件没传回调时渲染为不可交互元素；楼层把每个可交互元素都接到声明过的事件上 | 同一缺陷在 3 个任务的评审里反复出现；§5.5 | 无 |
| P1-R12 | 导出时按页生成图标子集（补上计划遗漏的规格要求） | 总体方案 §10 与阶段方案 §9 都把「图标子集」列在阶段 1 | 无（导出体积 1326 KB → 671 KB） |
| P1-R13 | 有真实透明的图片保留 PNG，完全不透明的转 JPEG（质量 80），不再统一垫白底 | 垫底色需要猜容器背景，猜错会出白边 | PNG 略大 |
| P1-R14 | 最终评审后的修复分 5 条跑道依次执行（设计变量 → 基础组件 → 楼层与导出 → 页面引擎 → 目录级检查与文档），每条单独派发、单独复核 | 修复项约 40 条，一次派发会超出单个实现代理的承载；顺序保证所有视觉改动在「全部示例截图」之前完成 | 多几轮复核 |
| P1-R15 | 最终评审的 11 条重要问题全部在阶段 1 修掉；其余小问题按「现在修 / 归到指定阶段 / 放弃」逐条裁定（见阶段 1 台账） | 这些问题会被阶段 2–5 复制放大；便宜的现在修 | 阶段 1 收尾时间变长 |
| — | Toast 背景模糊只写标准 `backdrop-filter` | Vite 8 默认的 CSS 压缩器（Lightning CSS）遇到手写的同值「带前缀 + 标准」一对时只保留 `-webkit-` 版本，Chromium 因此丢失模糊 | 无 |
| — | Toast 覆盖样式用复合选择器 `.adm-toast-mask.ddmc-toast` | 特异性高于 antd 自身选择器，不依赖样式表加载顺序（与半屏面板的做法一致） | 无 |
| — | 价格字体 DdmcSans 随 ui 样式一起加载，单文件导出内嵌字体 | 之前从未加载，价格一直显示为后备字体 | 导出体积约 +9 KB |
| — | 渐变变量带角度与多色标（DTCG 色标数组 + 角度扩展字段），按 ddds 复原促销栏与优惠券卡片的渐变 | 之前一律输出为 90° 两色渐变，视觉错误 | 无 |
| — | Figma 回写改为标准嵌套 DTCG，每个集合一个文件，复合类型（文字、阴影、渐变）单列 `composite.json` | 之前的扁平路径键无法被 DTCG 解析器按别名解析；复合类型不能成为 Figma 变量 | 插件兼容性仍待设计负责人验证 |
| — | 页面里写了契约没有的参数时报「警告」`W_PROP_UNKNOWN`，不报错误 | 渲染时本来就会忽略多余参数；警告足以提醒 AI 或作者拼错了参数名，又不阻断预览 | 若要更严，改为错误即可 |
| — | 楼层把事件接到 `ctx.handler(事件名)`：页面没有绑定的事件，对应控件渲染成不可交互元素；商详页绑定了收藏、购物车、AI、养护手册、腰封、规格、服务、查看全部、领券、适用范围等事件（多数用「将跳转到…」提示） | 原型里不应出现「点了没反应」的按钮；绑定后原型可演示 | 无 |
| — | 楼层实例 id 必须是 camelCase；页面 `id` 必须与所在目录同名（`E_PAGE_ID`） | 与命名规范一致，避免 AI 生成的页面出现两套写法 | 已有页面改一次 id |
| — | `OptionalPressable` 作为 `Pressable` 的变体记在同一份 rules.md，不单独建组件 | 它没有独立的 Figma 节点和视觉变体 | 以后补四样东西 |
| — | 主会话亲自改了两处一行级问题（截图测试不落盘、`@source` 路径校验测试），没有再开修复轮 | 比恢复一个上下文很大的实现代理便宜得多；均有测试证明 | 无 |

### 与 ddds 的已知视觉差异（已评审接受）

- 优惠券卡片：去掉了按钮列负外边距叠压的实现技巧（改为内容自适应宽度）。
- 加购栏：收藏是新增的图标颜色切换（ddds 无收藏态）；购物车角标不带白色描边（与 ddds 加购栏一致，区别于标题栏的角标）。
- 商详页沉浸式标题栏只显示返回：ddds 显示「搜索、分享」，新 `NavBar` 暂无搜索按钮，且页面配置暂不支持骨架级动作（阶段 4/5 的页面模型扩展）。
- 商品主图区的图片锚点（视频/图片/营养）在商详页未绑定动作，渲染为不可点的样式元素（阶段 4 随图片切换一起做）。
- `sheet` 骨架节点上的 `data-ddmc-version` 是 ui `Sheet` 组件的版本（两个标记共用一个节点）。
- 7 个语义渐变（`gradient.promo-*`、`gradient.member-*`）在 ddds 里从未被任何组件使用，没有可复原的角度，保留默认 90° 两色，待普查确认。
- 截图基准无法区分价格字体是否由 `@font-face` 加载：本机 `~/Library/Fonts/` 装有同名的系统级 DdmcSans，截图里总会用到它（阶段 2 Task 4 查明，此前误记为 Vitest 截图的限制）。`@font-face` 是否生效改由 `packages/ui/test/browser/fonts.test.tsx` 的探针字体断言验证；单文件导出中字体已内嵌并生效。

<!-- 逐字引用结束 -->

## 3. 阶段 1 产出一览

**包与应用**（`pnpm-workspace.yaml`：`packages/*`、`apps/*`、`tools/*`，final-fix Track E 新增 `tools/structure`）：

| 目录 | 包名 | 内容 |
|---|---|---|
| `packages/tokens` | `@ddmc-ds/tokens` | 设计变量源文件（DTCG）、Style Dictionary 构建脚本、CSS 变量/Tailwind 主题/TS 常量/清单/Figma 回写文件（`dist/`） |
| `packages/ui` | `@ddmc-ds/ui` | 基础组件：`Icon`、`Squircle`、`Button`、`Tag`/`TitleTag`、`Cell`、`NavBar`、`StatusBar`/`HomeIndicator`、`Sheet`、`Toast`、`Pressable`（含 `OptionalPressable`）等 |
| `packages/biz` | `@ddmc-ds/biz` | 业务组件：`Price`、`MindBelt`、`CouponCard`、`AddToCartBar` |
| `packages/blocks` | `@ddmc-ds/blocks` | 楼层与骨架：`secondary`/`sheet` 骨架；`ProductGallery`、`ProductSummary`、`PromoBar`、`ServiceBar`、`BottomActionBar`、`PriceEstimate`、`PromoActivities`、`CouponList` |
| `packages/page` | `@ddmc-ds/page` | 页面引擎：页面配置格式、引用解析（含跨文件 `$mock` 链）、动作、状态、校验器（`check:pages`）、渲染器（`PageView`）、清单生成（`manifest`） |
| `apps/export` | `@ddmc-ds/export` | 单文件 HTML 导出（按页打包、查看器、图标子集、体积预算、跟随跨文件 `$mock` 链收集资源） |
| `apps/docs` | `@ddmc-ds/docs` | 最小文档站：设计变量/组件/楼层/页面预览 |
| `tools/figma` | `@ddmc-ds/figma-tools` | Figma 普查工具链（阶段 0） |
| `tools/token-lint` | `@ddmc-ds/token-lint` | 写死数值检查（`lint:tokens`） |
| `tools/governance` | `@ddmc-ds/governance` | 治理待确认项/决策记录（`governance seed`/`list`/`check`/`resolve`），阶段 1 种子懒加载（访问 `SEEDS[1]` 才读 `tokens.json`） |
| `tools/structure` | `@ddmc-ds/structure`（final-fix Track E 新增） | 仓库级结构检查：契约目录文件集齐全、`@ddmc-ds/*` 依赖方向单向、antd-mobile 只在 `packages/ui`、契约名全局唯一；随根目录 `pnpm test` 自动运行，不需要单独命令 |
| `content/pages/product-detail` | — | 商详页面配置与模拟数据 |

**常用命令**：`pnpm install`、`pnpm test`、`pnpm typecheck`、`pnpm lint:tokens`、`pnpm tokens:build`、`pnpm check:pages`、`pnpm manifest`、`pnpm export <页面 id>`、`pnpm docs:dev`/`pnpm docs:build`、`pnpm census pages`/`pnpm census run`、`pnpm governance list`/`check`/`seed`/`resolve --phase <n>`（详见 `README.md`）。

**测试规模**（本次 `pnpm test` 真实输出，见 §1.3）：**11 个有测试脚本的工作区包、78 个测试文件、1338 个用例，全部通过**（Task 1–12 完成时是 10 个包、61 个文件、591 个用例；final-fix 五条轨道新增了大量目录级检查、催化测试与「每个示例都截图」的基准，用例数增长主要来自这里，不是功能范围膨胀）。

**待设计负责人处理**（`pnpm governance check --phase 1` 当前列出的 3 项，见 §1.6）：`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`；另有阶段 0 Task 13–14（真实普查、候选阶梯确认）阻塞在同一个 Figma 令牌上。
