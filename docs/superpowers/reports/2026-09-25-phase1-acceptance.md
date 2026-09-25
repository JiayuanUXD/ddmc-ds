# 阶段 1 验收记录

> 日期：2026-09-25
> 依据：阶段方案 `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md` §8「检查与质量」；总体架构方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` §9「阶段路线与验收」阶段 1 一行。
> 范围：Task 1–12 全部完成后，在仓库根目录（`~/App/ddmc-ds`，分支 `main`）依次运行下面每条验收命令，原样贴出真实输出摘要，不做编造或美化。

## 1. 验收命令逐条结果

### 1.1 `pnpm lint:tokens` — 零写死数值

扫描范围（`tools/token-lint/exemptions.json` 的 `files.include`）：`packages/*/src/**/*.{ts,tsx,css}`、`apps/*/src/**/*.{ts,tsx,css}`、`content/pages/*/drafts/**/*.{ts,tsx,css}`，符合阶段方案 §8 的检查范围要求。

```
$ pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts
检查了 125 个文件，没有发现写死的数值。
```

**exit code：0**

### 1.2 `pnpm check:pages` — 零 `E_`

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts
检查了 1 个页面，没有发现问题。
```

**exit code：0**（当前 `content/pages/` 下只有 `product-detail` 一个页面配置，没有输出任何 `E_`/`W_` 编号）

### 1.3 `pnpm test && pnpm typecheck` — 全部通过

两条命令分别单独运行（便于各自记录完整摘要；结果等价于用 `&&` 连接——两条都以 0 退出）。

**`pnpm test`**（`pnpm -r run test`，10 个有测试脚本的工作区包）：

```
Scope: 10 of 11 workspace projects
tools/governance test:  Test Files  3 passed (3)  /  Tests  28 passed (28)
packages/tokens test:   Test Files  1 passed (1)  /  Tests   8 passed (8)
tools/token-lint test:  Test Files  5 passed (5)  /  Tests  53 passed (53)
tools/figma test:       Test Files 16 passed (16) /  Tests 136 passed (136)
packages/ui test:       Test Files 11 passed (11) /  Tests  84 passed (84)
packages/biz test:      Test Files  3 passed (3)  /  Tests  42 passed (42)
packages/blocks test:   Test Files  4 passed (4)  /  Tests  61 passed (61)
packages/page test:     Test Files 12 passed (12) /  Tests 149 passed (149)
apps/export test:       Test Files  3 passed (3)  /  Tests  20 passed (20)
apps/docs test:         Test Files  3 passed (3)  /  Tests  10 passed (10)
```

合计 **61 个测试文件、591 个用例，全部通过**。日志里出现的 `packages/page test: 出错：找不到设计变量清单：…`、`apps/docs test: Failed to resolve dependency: antd-mobile…`、`packages/ui test: … Attempted to synchronously unmount a root …` 等行，分别是 `manifest`/`check-pages` 缺清单报错路径、`Toast`/`Sheet` antd-mobile 封装浮层卸载时序、Vite 预打包在测试环境下的已知告警，均是被测代码/框架本身在覆盖异常分支或浏览器模式下打印的信息，不是用例失败（各包 `Test Files`/`Tests` 行都是 `passed`）。

**exit code：0**

**`pnpm typecheck`**（`pnpm -r run typecheck`，同样 10 个包）：

```
Scope: 10 of 11 workspace projects
packages/tokens typecheck: Done
tools/governance typecheck: Done
tools/token-lint typecheck: Done
tools/figma typecheck: Done
packages/ui typecheck: Done
packages/biz typecheck: Done
packages/blocks typecheck: Done
packages/page typecheck: Done
apps/export typecheck: Done
apps/docs typecheck: Done
```

**exit code：0**

### 1.4 `pnpm export product-detail` — 打印体积，小于 2 MB

```
$ pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts product-detail
✓ 1124 modules transformed.
✓ product-detail.html

预算检查：
  ✅ product-detail.html  671 KB / 2048 KB（余量 1377 KB）
     JS 577 KB · CSS 32 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个

✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/dist-html
```

**exit code：0**（671 KB，远低于 2 MB 预算；`dist-html/` 按仓库 `.gitignore` 不入库）

### 1.5 `pnpm docs:build` — 成功

```
$ pnpm --filter @ddmc-ds/docs build
✓ 2025 modules transformed.
dist/index.html                            0.43 kB │ gzip:   0.32 kB
dist/assets/index-DYefrgiY.css             38.57 kB │ gzip:   8.72 kB
dist/assets/index-DxT4OQ7D.js           1,668.34 kB │ gzip: 452.32 kB
(!) Some chunks are larger than 500 kB after minification. …
✓ built in 282ms
```

**exit code：0**。构建成功；Vite 提示主 JS chunk 超过 500 KB 建议代码分割，这是性能优化建议、不是构建失败，阶段方案没有把文档站体积列入阶段 1 验收指标，留作后续阶段的优化项。

### 1.6 `pnpm governance check --phase 1` —（预期）非零退出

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
| `rules.figmaWriteback` | 按 `docs/guides/figma-writeback.md` 在 Figma 桌面端实际安装插件、导入回写文件，并对照总体方案 §4.6 的四项条件验证（免费、按路径创建更新、更新时保留已有变量、支持别名） |
| `tokens.provisional` | 阶段 0 的真实普查需要设计负责人提供 Figma 令牌才能开始（阶段 0 Task 13–14 阻塞项）；普查完成后在阶段 2 用结果复核这 387 个暂定变量 |
| `conventions.namingRevision` | 确认阶段 1 对命名规范 v1 做的 dimension 分级修订（与阶段 0 待确认项 `conventions.naming` 一并确认） |

在设计负责人完成对应操作后，由工程侧执行 `pnpm governance resolve <id> --status accepted|rejected|modified --note <说明>` 记录决定，`pnpm governance check --phase 1` 才会转为 0 退出。

## 2. 阶段 1 决定汇总（设计负责人可推翻）

> 以下内容逐字复制自 `.superpowers/sdd/2026-09-25-phase1-pdp-slice/phase1-decisions-zh.md`，供设计负责人查阅、按需推翻。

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
| — | `OptionalPressable` 作为 `Pressable` 的变体记在同一份 rules.md，不单独建组件 | 它没有独立的 Figma 节点和视觉变体 | 以后补四样东西 |
| — | 主会话亲自改了两处一行级问题（截图测试不落盘、`@source` 路径校验测试），没有再开修复轮 | 比恢复一个上下文很大的实现代理便宜得多；均有测试证明 | 无 |

### 与 ddds 的已知视觉差异（已评审接受）

- 优惠券卡片：去掉了按钮列负外边距叠压的实现技巧（改为内容自适应宽度）。
- 商详页沉浸式标题栏只显示返回：任务书固定骨架参数为 `{ header: "immersive" }`；ddds 显示「搜索、分享」，新 `NavBar` 暂无搜索按钮，且页面配置暂不支持骨架级动作。
- `sheet` 骨架节点上的 `data-ddmc-version` 是 ui `Sheet` 组件的版本（两个标记共用一个节点）。

<!-- 逐字引用结束 -->

## 3. 阶段 1 产出一览

**包与应用**（`pnpm-workspace.yaml`：`packages/*`、`apps/*`、`tools/*`）：

| 目录 | 包名 | 内容 |
|---|---|---|
| `packages/tokens` | `@ddmc-ds/tokens` | 设计变量源文件（DTCG）、Style Dictionary 构建脚本、CSS 变量/Tailwind 主题/TS 常量/清单/Figma 回写文件（`dist/`） |
| `packages/ui` | `@ddmc-ds/ui` | 基础组件：`Icon`、`Squircle`、`Button`、`Tag`/`TitleTag`、`Cell`、`NavBar`、`StatusBar`/`HomeIndicator`、`Sheet`、`Toast`、`Pressable` 等 |
| `packages/biz` | `@ddmc-ds/biz` | 业务组件：`Price`、`MindBelt`、`CouponCard`、`AddToCartBar` |
| `packages/blocks` | `@ddmc-ds/blocks` | 楼层与骨架：`secondary`/`sheet` 骨架；`ProductGallery`、`ProductSummary`、`PromoBar`、`ServiceBar`、`BottomActionBar`、`PriceEstimate`、`PromoActivities`、`CouponList` |
| `packages/page` | `@ddmc-ds/page` | 页面引擎：页面配置格式、引用解析、动作、状态、校验器（`check:pages`）、渲染器（`PageView`）、清单生成（`manifest`） |
| `apps/export` | `@ddmc-ds/export` | 单文件 HTML 导出（按页打包、查看器、图标子集、体积预算） |
| `apps/docs` | `@ddmc-ds/docs` | 最小文档站：设计变量/组件/楼层/页面预览 |
| `tools/figma` | `@ddmc-ds/figma-tools` | Figma 普查工具链（阶段 0） |
| `tools/token-lint` | `@ddmc-ds/token-lint` | 写死数值检查（`lint:tokens`） |
| `tools/governance` | `@ddmc-ds/governance` | 治理待确认项/决策记录（`governance seed`/`list`/`check`/`resolve`） |
| `content/pages/product-detail` | — | 商详页面配置与模拟数据 |

**常用命令**：`pnpm install`、`pnpm test`、`pnpm typecheck`、`pnpm lint:tokens`、`pnpm tokens:build`、`pnpm check:pages`、`pnpm manifest`、`pnpm export <页面 id>`、`pnpm docs:dev`/`pnpm docs:build`、`pnpm census pages`/`pnpm census run`、`pnpm governance list`/`check`/`seed`/`resolve --phase <n>`（详见 `README.md`）。

**测试规模**（本次 `pnpm test` 真实输出，见 §1.3）：**10 个包、61 个测试文件、591 个用例，全部通过**。

**待设计负责人处理**（`pnpm governance check --phase 1` 当前列出的 3 项，见 §1.6）：`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`；另有阶段 0 Task 13–14（真实普查、候选阶梯确认）阻塞在同一个 Figma 令牌上。
