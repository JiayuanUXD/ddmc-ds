# 组件暗黑模式验收记录（待设计负责人认可）

> 日期：2026-10-13 ｜ 执行：Claude Code（计划 D6 实现方）｜ 分支 `feat/dark-mode`（工作树 `.claude/worktrees/dark-mode`；起点 main `a699c45` + 计划提交 `4dba85e3`，开工前合入 main → `5c3f70b3`）
> 依据：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Global Constraints、D1–D6、Review Focus）；主会话补充说明与台账、各任务评审（复制入库在 `EVI/process/`）；各任务报告 `EVI/D1/README.md` … `EVI/D5/README.md`。
> 证据：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/`（下称 `EVI`）。本任务的在 `final/`（门禁脚本 `p1-gates.sh`、每条命令的原始输出 `gates/`、`commit.txt`；第一轮 `4fd97eb0` 的输出留在 `gates-4fd97eb0/`）、`process/`（派发说明、台账、评审，含整体评审 `final-review.md`）、`D6/`（指南的 RED/GREEN、逐条待认可表；`fix1/` 是整体评审修复的 RED 与内存复测）。
> 本记录的数字取自干净检出 `0e05c346`（整体评审修复之后）上的命令输出（`git bundle` 克隆到会话 scratchpad，跑完删除）。`0e05c346` 之后的提交只有证据与本记录，不改代码。整体评审的结论与修复见 §10。

## 1. 结论

**组件暗黑模式 D1–D6 完成；干净检出上 P1 全套门禁通过；夜间取值里推不出的、设计稿之间说法不一的，按「最接近的规则」实现并标暂定，提请设计负责人逐条认可（§7）。**

- 门禁（§4）：install、tokens:build、typecheck、manifest、全部测试（246 个测试文件、8,192 条用例：8,188 条通过、4 条按页跳过、0 条失败）、lint:tokens、check:pages、导出、docs:build 都是 exit 0；
  治理阶段 0–6 都没有漂移，阶段 6 是 2 条待确认项；覆盖率 99.5%（1810/1819）、例外 41，与暗黑模式之前相同；跑完工作区干净（只还原了只有时间戳变化的文件），没有失败截图。
- 浅色外观不变（Review Focus 1）：自 `5c3f70b3` 起没有改过、删过任何一个 png，只新增（§5）；暗黑模式之前已有的 286 张浅色基准一张没变。
- 截图基准：浅色 287、暗色 287、页面整页暗色 7（§5；比暗黑模式之前多的那张浅色是整体评审 Minor 8 给横条补的「跟随页面主题」示例）。
- 整体评审（§10）：Important 1 条（预览 iframe 在外壳上的观察者不断开，iframe 移除后整个预览环境回收不掉）已修，修后进 10 个组件页再进指南页，文档数回到 1、JS 堆 20.7 MB，与暗黑模式之前相同；Minor 9 条都已处理。
- 预算：导出 7 页都在 2253 KB 以内，首页 2,284,410 字节、余量 22,457 字节；文档站首屏 307,959 字节（预算 600,000）（§6）。
- 合入 main 并推送是计划 D6 的最后一步，由主会话做：本地 main 仍是 `0e863707`（就是本分支的合并基础），目前可以快进。

## 2. 范围

按 Figma「暗黑模式」文件（`J8ggVhfJYKHceGctw21hOo`）的配色方案（`7256:28010`「配色方案及规范」：白天/夜间颜色对照表与规则），让下面这些支持暗黑模式：

| 范围 | 做法 | 任务 |
|---|---|---|
| 设计变量 | 原始色补齐（新登记 41 个，其中 40 个只给夜间用、1 个是浅色用的全透明黑）；53 个语义颜色写夜间取值（`semantic/color.dark.json`）；203 个颜色类组件值每个都有着落（19 个浅色改引用语义颜色、184 个写进 `<组件>.dark.json`）；`tokens.css` 产出显式深色、跟随系统、显式浅色三块覆盖规则 | D1、D2 |
| 运行时 | 主题入口 `data-theme`（`PageView`/`DeviceProvider` 的 `theme`）；页面骨架整屏 16% 黑蒙层（`NightDim`）；背景图 60% 压暗（`ImageDim`、`withImageDim`）；状态栏、横条跟随主题；图标走 `currentColor` | D3 |
| 组件 | ui、biz、blocks 与骨架每个示例的暗色截图基准 286 张（整体评审修复后 287 张），逐张看过；修了 14 个组件与示例衬底；单色切图夜间着色（`TintedImg`、`LayerImg` 的 `tint`）；11 个重点组件对照夜间稿各 ≥3 条计算样式断言 | D4 |
| 页面、文档站、导出 | 7 个页面暗色渲染与采样、7 张整页暗色基准；文档站预览跟随外壳、设备画布跟随主题、取值按主题、暗色缩略图一套；导出查看器「主题」三态、只内联用到的 CSS 变量 | D5 |
| 收尾 | 指南 `docs/guides/dark-mode.md`；README 三份补暗黑模式一节；本验收记录；干净检出全套门禁 | D6 |

Figma 节点：已核对清单 `tools/structure/test/fixtures/figma-verified-nodes.json` 新增「暗黑模式」文件 207 个节点（D1–D5 用 Figma API 核对的 200 个，加整体评审修复时按已提交的 API 读数登记的 7 个，见 §10），另有 DDMC APP UI Kits 文件（`AJikPirZmrpaP59L6Gqhnn`）1 个（D4，账号图标 15974:24340），basis 都是 figma-api。

## 3. 各任务的提交与评审结论

评审原文在 `EVI/process/review-D1.md` … `review-D5.md`，主会话的裁定与台账在 `EVI/process/D*-notes.md`、`progress.md`。

| 任务 | 提交 | 评审结论 | 修复与收口 |
|---|---|---|---|
| D1 设计变量的暗色模式 | `207dfe54` 实现、`4d72f9ec` 报告；修复轮 1 `8e6f177d`、`028b00cd`（对照表的夜间值一律按原值登记，不按 ΔE<2 复用——主会话裁定）；评审修复 `73c436ae`、`50ee73bf` | Spec ✅（51 个夜间值与对照表逐条一致）；Needs fixes：I1 嵌套 `data-theme="light"` 压不住深色，Minor 5 | 加显式浅色块 `[data-theme="light"]`、嵌套 8 条浏览器用例；对比度数字更正；`darkSpecOverride`；浅色不许引用暗色原始色的守卫。主会话核对后接受，不另派复审 |
| D2 组件值的暗色取值 | `0418b49b` 实现、`fd55b070` 报告；评审修复 `5a6df835`、`6717163d` | Spec ❌：守卫漏 `string` 类型颜色值、分割线取舍顺序与裁定相反；Needs fixes：I1 金/绿角标夜间对比度 1.7–2.5:1、I2 4 条分割线取 `#515151`、I3 守卫；Minor 9 | 取舍顺序改为「对照表与规则 → 夜间稿 → 推不出」，4 条分割线按规则取 `#2D2D2D` 并记 `darkDesignOverride`；深金底上的棕字按同文件夜间稿换浅字；守卫按取值认颜色类；成对「字/底」夜间 ≥3:1 的断言；节点原始取值表入库。主会话核对后接受 |
| D3 运行时 | `f419075b` 实现、`24b8587b` 报告 | Spec ✅、Approved；Minor 6 | Minor 1–5 交 D4、Minor 6（设备容器 isolation）交 D5，都已处理 |
| D4 组件核对与暗色基准 | `7797777e`（D3 遗留）、`5ee8d99f` 组件修复、`cabd17e0` 暗色基准 286 张、`e15da11e` 报告；评审修复 `05c647f7`、`87c69d51` | Spec ❌：底部导航「榜单」图标夜间看不见、4 个示例浅色衬底；Needs fixes：Important 2、Minor 8 | 榜单着色并加对比度断言；示例衬底改设计变量并加示例颜色守卫（`tools/structure/test/demo-colors.test.ts`）；保持原样的切图 7 张进治理项。主会话核对后接受 |
| D5 页面、文档站与导出 | `d2d2eab8`、`1c7a33e8`、`2fa48c9b`、`1cbb4648`、`b97b12c8`、`dba47bc9`、`a0f78098`；评审修复 `7029dba8`、`06c084d1`、`ad770504`、`f5610ce4`、`2b51e485`、`0b7ebba2` | Spec ✅；Needs fixes：I1 导出剪枝依赖「运行时不拼变量名」不成立（Tag 按设计变量路径取色），Minor 9 | 剪枝把 JS 里的设计变量路径换算成变量名一起当作用到并加守卫；深色设备画布改页面底；isolation 挪进 ui 共用；system-dark 测试项目；清单插件启动即监听。全量并行 3 次通过，主会话核对后接受 |
| D6 收尾 | `4fd97eb0` 指南与 README、`27dfb61b` 验收记录与证据；整体评审修复 `f67d6fd8`（I1）、`0e05c346`（Minor）；本记录更新与证据的提交 | 整体评审（全分支，含 D6）：Needs fixes，Important 1、Minor 9 | 见 §8、§10 |

## 4. 门禁（干净检出 `0e05c346`）

执行 `bash EVI/final/p1-gates.sh <检出> <日志目录>`。脚本沿用接手计划的 P1 脚本（g00–g12b），治理检查扩到阶段 0–6，另加 g13–g16 四项测量；g17 是同一个克隆切到 `5c3f70b3` 后的对照测量。
环境：arm64、Node v24.14.0、pnpm 11.7.0（`gates/arch.txt`）；不用 timeout 包装，不运行 playwright install，依次执行。每条日志末行是 `exit=`。

| 日志 | exit | 命令 | 关键输出 |
|---|---|---|---|
| `g00-install` | 0 | `pnpm install --frozen-lockfile` | — |
| `g01-tokens-build` / `g01b` | 0 / 0 | `pnpm tokens:build`；核对变化 | 只有 `tokens.json`、`tokens-lite.json` 的时间戳变化（提交的 dist 是最新的） |
| `g02-typecheck` | 0 | `pnpm -r run typecheck` | — |
| `g02b-manifest-before-test` | 0 | `pnpm manifest` | — |
| `g03-test` | 0 | `pnpm -r --no-bail run test` | 见下表 |
| `g04-lint-tokens` | 0 | `pnpm lint:tokens` | 检查了 543 个文件，没有发现写死的数值 |
| `g05-check-pages` | 0 | `pnpm check:pages` | 检查了 7 个页面，没有发现问题 |
| `g06-manifest` | 0 | `pnpm manifest` | 962 个设计变量、49 个组件、46 个楼层/骨架、7 个页面 |
| `g07-export-pd` / `g08-export-all` | 0 / 0 | `pnpm export product-detail`；`pnpm export` | 7 页都在 2253 KB 以内（字节见 §6） |
| `g09-docs-build` | 0 | `pnpm docs:build` | 首屏见 `g13` |
| `g10-governance-check-p0…p6` | 1,1,1,1,0,0,1 | `pnpm governance check --phase N` | 阶段 0–3 是原有的待确认项；4、5 没有；6 是 `tokens.darkDerived`、`tokens.darkPalette` 两条。7 份日志里都没有「漂移」「尚未写入」 |
| `g11-tokens-coverage` / `g11b` | 0 / 0 | `pnpm tokens:coverage`；核对变化 | 总体 99.5%（1810/1819），已登记例外 41 次；普查目录的 coverage.json/md 只有时间戳变化 |
| `g12-git-status` | 0 | 还原只有时间戳变化的 4 个文件后 `git status --short` | 输出为空 |
| `g12b-failure-screenshots` | 0 | 找 `*-数字.png` | 没有失败截图 |
| `g13-first-screen` | 0 | 首屏字节（与 `build-lazy.test.ts` 同一算法） | 307,959 字节（3 个文件） |
| `g14-screenshots` | 0 | 截图基准计数；`git diff --name-status 5c3f70b3..HEAD -- '*.png'` | 浅色 287、暗色 287、页面暗色 7；png 只有新增（297 个） |
| `g15-export-bytes` | 0 | `dist-html/*.html` 字节 | 见 §6 |
| `g16-thumbnail-bytes` | 0 | 缩略图字节 | 见 §6 |
| `g17-baseline-5c3f70b3` | 0 | 克隆切到 `5c3f70b3`，install、export、docs:build（第一轮跑的，日志在 `final/gates-4fd97eb0/`） | 暗黑模式之前的导出与首屏字节（§6） |

`g03-test` 各包（日志里的原始行）：

| 包 | 测试文件 | 用例 |
|---|---|---|
| packages/tokens | 10 | 389 |
| tools/token-lint | 6 | 125 |
| tools/governance | 8 | 118 |
| packages/ui | 52 | 2,115（含浅色 180、暗色 180 张截图） |
| tools/figma | 24 | 346（含覆盖率重算与提交的 coverage.json 一致） |
| packages/biz | 17 | 454（34 + 34） |
| packages/blocks | 23 | 1,350（73 + 73） |
| tools/structure | 8 | 1,380（现行内容不出现旧仓库名、Figma 节点、示例颜色守卫） |
| packages/page | 32 | 495（含 7 张页面暗色基准） |
| apps/export | 8 | 105（101 通过、4 条按页跳过：checkout 专用的守卫在另 4 组跳过，设计如此） |
| apps/docs | 58 | 1,315（含 system-dark 4 条、首屏预算、缩略图新鲜度、清单监听、本任务新增的指南 4 条与预览断开监听 2 条） |
| 合计 | 246 | 8,192 |

D5 评审提过两处偶发失败：「我的」页头部浅色基准偶发差 1 个像素、文档站清单监听用例。两次干净检出（`4fd97eb0`、`0e05c346`）的全量都一次通过，两处都没有出现。

## 5. 截图基准

| 包 | 浅色 | 暗色 | 位置 |
|---|---|---|---|
| ui | 180 | 180 | `packages/ui/test/browser/__screenshots__/`（components、overlays、swiper、infinite-scroll） |
| biz | 34 | 34 | `packages/biz/test/browser/__screenshots__/components.test.tsx/` |
| blocks | 73 | 73 | `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/` |
| page | — | 7 | `packages/page/test/browser/__screenshots__/page-dark.test.tsx/`（整页，页面级没有浅色基准） |
| 合计 | **287** | **287 + 7** | |

- 暗色基准名是浅色名加 `-dark`，与浅色放在同一个目录；`g14` 按「去掉 `-dark` 后浅色孪生存在」数暗色（`home-indicator-dark`、`status-bar-dark` 两张是名叫 dark 的示例的浅色基准，不算暗色）。
- 浅色不变：`5c3f70b3..0e05c346` 的 png 改动全是新增（297 个 = 暗色 287 + 页面暗色 7 + 新示例 `home-indicator-follow-theme` 的浅色 1 张 + D5 证据里的 2 张 AI 离线兜底页对照图），没有修改、没有删除；暗黑模式之前已有的 286 张浅色基准一张没变。
  整体评审在 HEAD 上把 13 处浅色截图临时改成阈值 0、计入抗锯齿重比了一次，结果与 D4 的严格比对逐张相同（`process/final-review.md` Strengths 1）。
  D3、D4 另用阈值 0 的严格比较器核对过浅色像素（`EVI/D3/strict-screenshots.txt`、`EVI/D4/strict-screenshots.txt`）；D5 逐像素比过导出 7 页的浅色手机框（`EVI/D5/fix1/export-pixels-vs-round1.txt`，第一轮已与 D5 之前逐像素相同）。
- 完整性守卫：三个包的 `screenshot-completeness.test.ts` 要求每个契约的每个示例都有浅色与暗色基准，暗色名不与别的浅色名撞车。

## 6. 导出与总览图片字节

导出 7 页（`g15`；暗黑模式之前取 `g17`，同一份克隆切到 `5c3f70b3`）。预算是 `apps/export/scripts/export.ts` 的 `MAX_BYTES` = 2.2 × 1024 × 1024 ≈ 2,306,867 字节（CLI 显示 2253 KB）：

| 页面 | 暗黑模式之前 | 现在 | 变化 | 余量 |
|---|---|---|---|---|
| home.html | 2,265,182 | 2,284,410 | +19,228 | **22,457** |
| category.html | 1,573,627 | 1,592,618 | +18,991 | 714,249 |
| profile.html | 1,071,045 | 1,090,253 | +19,208 | 1,216,614 |
| cart.html | 880,371 | 899,444 | +19,073 | 1,407,423 |
| product-detail.html | 1,134,283 | 1,152,935 | +18,652 | 1,153,932 |
| order-detail.html | 919,419 | 937,972 | +18,553 | 1,368,895 |
| checkout.html | 627,383 | 645,837 | +18,454 | 1,661,030 |

每页多约 18–19 KB：`tokens.css` 的深色、跟随系统、显式浅色三块（组件值夜间取值变了的 100 个、语义颜色），运行时脚本（蒙层、压暗层、单色切图图层、查看器的主题下拉），D5 的剪枝每页又省回 1.3–1.6 KB。没有新增图片。
首页余量从 41,685 字节降到 22,457 字节，是之后最紧的约束；再省的方向（把 app 层的 `docs.*` 从组件用的 `vars` 里拆出去，`--docs-*` 每页约 5.5 KB）记在 D5 报告 §9。

文档站：

- 首屏（`g13`/`g17`）：307,959 字节，暗黑模式之前 307,648 字节（+311，变化都在入口的 `main` chunk，另两个文件字节不变），预算 `ENTRY_BUDGET_BYTES` 600,000 未改。
- 组件总览缩略图（`g16`）：浅色 95 张 2,323,932 字节（与 `5c3f70b3` 逐字节相同）；暗色 95 张 2,238,742 字节（`src/thumbnails/dark/`）。总览按外壳当前主题只加载一套。
  其中 16 张深浅逐字节相同（第一个示例本身不随主题变，或显式写了浅色），构建时 Vite 按内容哈希合并成同一个文件，不会重复下载；D5 评审在生产构建上实测深色打开总览传输 2,216,490 字节。

## 7. 待设计负责人认可清单

全部都已按「最接近的规则」实现、标暂定、取值经设计变量：定下来以后只改设计变量（或换切图），不改组件代码。
查看方式：`pnpm governance list --phase 6`（`governance/pending/phase-6.json` 的 `tokens.darkDerived`、`tokens.darkPalette` 两条，summary 是概述、detail 是逐行清单）；逐条表（推不出 48 条、`darkDesignOverride` 7 条、`darkSpecOverride` 23 条）在 `EVI/D6/pending-tokens.md`，由同目录脚本从设计变量源文件生成。

### 7.1 设计变量的取值（治理阶段 6）

| # | 内容 | 现在的做法 | 证据位置 |
|---|---|---|---|
| 1 | **分割线夜间是 6 号色 `#2D2D2D` 还是 `#515151`**（头号问题：牵动语义描边 `color.border.subtle` 与 9 条组件分割线） | 按对照表规则「所有分割线在暗黑模式下都替换为6号色」取 `#2D2D2D`；夜间稿给 `#515151` 的 4 条记 `darkDesignOverride`。**设计负责人 2026-10-14 已决定分割线夜间取 `#515151`（依据业务页走查标注 5834:21145、5834:23918）：描边·浅 `color.border.subtle` 与 9 条组件分割线（改引用描边·浅）都是 `#515151`；描边·默认 `color.border.default` 不在决定里，单元格、页签、底部导航上边线等用它画的分割线夜间仍是 `#2D2D2D`，见 `2026-10-14-dark-decisions-evidence/README.md` 疑虑 1（实现提交 `eb631341`）。主会话随后裁定这是全部分割线：新登记语义 描边·分割线 `color.border.divider`（浅色同为 `#E6E6E6`，夜间 `#515151`），单元格、页签、分段筛选、底部导航上边线（组件值 `tab-bar.top-border`，夜间稿 `#2D2D2D` 记反向证据）等用描边·默认画的分割线都改用它，描边·默认只管外框描边（实现提交 `31756d48`）** | 优惠券夜间稿 4755:14969、4755:14957、4755:15487，订单详情 6009:20832；业务页走查标注「全局分割线均替换为5号色（即515151）」（订单页 5862:21682 等 5 条带 ✅，走查认为稿里已改）；色板对比「5 Black20%-分割线」→ `#515151`。`tokens.darkDerived` summary；`EVI/D2/README.md` §10.3；`EVI/D4/README.md` §5；`process/review-D2.md` 疑虑 2、`review-D4.md` Minor 7 |
| 2 | **金色标签描边**：对照表 `#735520` 还是夜间稿 `#7B5A1F`（色差 ΔE2000 2.38） | 按对照表 `#735520`（`promo-bar.gold-chip-border`、`surge-border`，`product-card.green-cashback-border` 是对照表写明的用途）。**设计负责人 2026-10-14 已决定按夜间稿取 `#7B5A1F`：新登记原始色 `color.rank-gold.810`，三条组件值改按夜间稿取、记 `darkSpecOverride`；`#735520`（`color.rank-gold.850`）保留，状态·警示·描边仍借用它（实现提交 `eb631341`）** | 夜间稿 4 处深金标签（6105:6064、3777:76557、3777:66965、4953:44772）与色板对比 gold (yyy) 都是 `#7B5A1F`。`tokens.darkPalette`；`EVI/D2/README.md` §1 冲突表 |
| 3 | **会员文字夜间对比度**：`color.member.text` 深绿 `#006600` 在夜间卡片底 `#1F1F1F` 上只有 2.28:1（会员绿 `#218F47` 也只有 3.99:1，都不到 4.5:1） | 推不出，按「彩色不变」暂保留 `#006600`。**设计负责人 2026-10-14 已决定会员文字夜间对比度不低于 4.5:1：会员·文字与价格·会员夜间取会员绿 `#5EBC79`（`color.member-green.300`，卡片底 7.02:1、页面底 8.33:1）；「我的」页子卡的会员价从 会员·默认 改用 价格·会员（浅色同值），会员·默认 不变（会员年限角标的字在不随主题变的浅金底上）（实现提交 `eb631341`）** | `packages/tokens/src/semantic/color.dark.json` 的说明；`tokens.darkDerived`；`EVI/D1/README.md` §10 M1 |
| 4 | **半屏面板的遮罩与面板底**：遮罩 50% 还是夜间稿的 60%；面板底卡片底 `#1F1F1F` 还是 `#2D2D2D` | `color.overlay.mask`、`color.bg.mask` 暂保留黑色 50%（推不出）；Sheet 用卡片底 `#1F1F1F` | 分类页底部弹框遮罩 2102:33452 是 60%、面板底 2102:33453 是 `#2D2D2D`；购物车、订单 60%，我的优惠券 70%，深色模式开关 50%；订单页、疯抢页弹窗底 `#1F1F1F`。`tokens.darkDerived`；`EVI/D4/README.md` §1 #2 |
| 5 | **背景图压暗比例**：统一 60% 还是按位置（夜间稿 54%–80%） | 按规则「背景图叠加60%的黑色」统一 60%（`color.overlay.image-dim`） | 分类页头部 514:43092 是 80%（我们的头部比设计稿亮一倍，目测看得出）、提单页 6105:5784 是 54%，购物车与提单页走查标注写 54%；首页-新版头图夜间只叠了 16%。`tokens.darkDerived`；`EVI/D3/README.md` §4、§10；`process/review-D3.md` 疑虑 1 |
| 6 | **横条夜间** `#FFFFFF`（对照表）还是 `#F9F9F9`（夜间稿） | 按对照表 `#000000 → #FFFFFF` 取白条 | 夜间稿 2102:33438 是 `#F9F9F9`（`darkDesignOverride`）。`tokens.darkPalette` |
| 7 | **键盘**：要不要出深色键盘稿 | 整套键盘夜间保持浅色（字母键底固定白、黑字 21:1） | 夜间稿只有浅色系统键盘（895:38585）。`keyboard.dark.json` 的说明；`tokens.darkDerived` |
| 8 | **业务页走查标注的其余几条**：次要按钮描边与提示条底 `#515151`；弹窗底 `#2D2D2D`（另一处写 `#1F1F1F`）；输入框底 6 号色 | 按对照表与规则：弹窗与卡片底 `#1F1F1F`、输入框底按页面底 `#0C0C0C` | 订单页 5834:21113、5834:21153、5834:23108、5834:21941，购物车 2310:69916，选择收货地址 6887:86373。`tokens.darkDerived` summary；`EVI/D4/dark-review.md` 末尾 |
| 9 | **其余推不出、先取最接近一行的取值**（共 48 条：语义 7、组件值 41）：黄色描边与浅底借棕色描边、橙色浅底；会员深绿、会员金两个渐变保留浅色；绿卡单选未选中 `#8A650F` 40%；「我的」页子卡光晕 `#1F723C`；品控溯源标题字取品牌绿；TOP 字样白天就低于 3:1 等 | 都标 `unresolved`、写了理由；暂保留浅色的写「暂保留浅色取值」 | 逐条：`EVI/D6/pending-tokens.md`「推不出」一节；`tokens.darkDerived` detail |
| 10 | **新登记的暗色原始色的命名与档位**（40 个，如 `blue.900 #146498` 与 `blue.800` 明度几乎相同；与已有原始色色差小于 2 的 `#F9F9F9`、`#515151`、`#1F1F1F`、`#0C0C0C`、`#272727` 等按原值登记、不复用——主会话裁定） | 选项 A（现状） | `tokens.darkPalette`；`packages/tokens/README.md`「原始色补齐」；`EVI/D1/README.md` §9 |

### 7.2 设计变量以外的未还原项

| # | 内容 | 现在的做法 | 证据位置 |
|---|---|---|---|
| 11 | **保持原样的 7 张切图**：榜单选中图标 `rank-selected.svg`、展开箭头 `tag-expand.svg`、今日疯抢翻牌卡 `flip-card.svg`、会员年限徽章 `member-years-badge.svg`、「免配送费」子卡底图 `subcard-delivery.png`、广告位占位图 `placeholder.png`、真诚卡 `sincerity-card.png`。其中**「免配送费」子卡底图**（夜间是一块 `#666666` 中灰）与**翻牌卡**（夜间是一块白色方块）需要夜间版或透明底切图 | 原样显示（彩色、渐变或白底画在图里，没有夜间稿；换成单色图层会染掉渐变） | `tokens.darkDerived` detail「保持原样的切图」；`EVI/D4/README.md` §11 M1、M2；`EVI/D4/dark-review.md` |
| 12 | 写死颜色的图标 `like-filled`、`Dislike-filled`（大拇指中间的白色描边） | 保留（组件里没用到，Figma 里没有夜间版） | `tokens.darkDerived` detail；`EVI/D3/README.md` §5 |
| 13 | **分类页「头部配置氛围图时，顶部区域屏蔽暗黑模式」**（分类页夜间稿上的一句文字标注；D3 记的节点号 2308:60006 没有已提交的 API 读数，未登记进已核对节点清单，以标注原文为准） | 没做：楼层没有对应参数，要不要加等设计负责人定 | `EVI/D3/README.md` §9；`EVI/D5/README.md` §11；`process/review-D5.md` 疑虑判定 5 |
| 14 | 文档站深色下的设备画布取组件的页面底 `#0C0C0C`（舞台 `#1A1A1A` 不动） | D5 评审裁定、代为决定（第一轮取卡片底 `#1F1F1F`，与舞台几乎分不开）。**设计负责人 2026-10-13 已决定去掉深色画布的黑色底，画布与舞台同色（`#1A1A1A`，`docs.color.preview-canvas` 引用 `docs.color.preview-stage`），取代这条裁定，不再待认可；提交 `ee7e3616`** | `docs.color.preview-canvas` 的说明；`EVI/D5/README.md` §11「疑虑判定 1」 |
| 15 | AI 离线兜底页的浅灰占位图在深色下是大块亮块 | 按「内容图片不压暗」原样显示（它们是兜底时的占位图，不是真实内容） | `EVI/D5/ai-offline/offline-fruit-light-dark.png` |

另：计划里写的商卡夜间实例 `7256:27710` 用 API 读出来是白天帧里的商卡，D4 用成对的夜间商卡 `7256:27749` 核对（两个节点都已登记）。这条不需要决定，只是计划的笔误。

## 8. D6 本身的改动

提交 `4fd97eb0`：

- 新指南 `docs/guides/dark-mode.md`（文档站「指南」栏目第 4 篇，`apps/docs/src/data/guides-order.ts` 登记在「写页面配置」之后）：怎么开启（`data-theme`、跟随系统、嵌套与优先级）、整屏蒙层与背景图压暗、状态栏与横条、在哪里切换（`PageView`、文档站、导出）、写新组件的规则 7 条、截图基准与缩略图、待设计负责人确认的事项。
- 「快速上手」的「深浅色」一节原来写「只影响文档站本身。组件预览始终是浅色，因为组件目前只有浅色」——D5 起不成立，改写成预览跟着外壳、跟随系统时预览也跟随系统，并链到新指南。
- 根 README、`apps/docs/README.md`、`packages/tokens/README.md` 补暗黑模式一节，并改正过时的说法：「组件和页面预览在 iframe 里永远是浅色」「指南 4 篇」、`docs.color.stage` 还是设备画布、「保持原样的 6 张切图」（D4 评审修复后是 7 张）；根 README 常用命令补 `pnpm docs:thumbnails`、治理检查写到阶段 6。
- `packages/tokens/src/app/docs.dark.json` 舞台说明里「画布深色 #1F1F1F」改正为 `#0C0C0C`（只改说明；暗色说明不进产物，`pnpm tokens:build` 后 dist 只有时间戳变化，`g01b` 也核对过）。

测试（先 RED：`EVI/D6/red/guides-red.txt`，11 条失败；GREEN：`EVI/D6/green-guides.txt`）：

- `apps/docs/test/guides.test.ts` 新增「暗黑模式指南」3 条：登记与标题；小节覆盖计划要求的 7 件事；指南点名的写法与命令都写到了，而且代码里真的有（`@ddmc-ds/ui` 导出 `ImageDim`、`NightDim`、`withImageDim`、`TintedImg`，`PageView` 的 `theme?: 'light' | 'dark'`，`docs:thumbnails` 命令，`tokens.css` 的三种覆盖选择器）。
- **对既有断言的改动 1 处**：同一文件「指南里对深浅色切换的描述与控件一致」里原来断言「快速上手」那一节**包含**「组件预览始终是浅色」。这句话 D5 起不再成立，改成单独一条断言新的事实：不再说「始终是浅色」「只有浅色」，写明组件预览跟着外壳、跟随系统，并链到 `/guides/dark-mode`。同一条里其余断言（三个图标、不写悬停提示）不变。不是放宽：旧断言要求的是一句已经不实的话。

本次的门禁（§4）跑在整体评审修复之后的 `0e05c346` 上；第一轮 `4fd97eb0` 的门禁同样全部通过（`final/gates-4fd97eb0/`，246 个文件、8,183 条用例）。

## 9. 疑虑与已知局限

1. 导出首页余量只剩 22,457 字节，之后任何往 `tokens.css` 或页面脚本里加内容的改动都要先量。
2. 导出提单页手机框在暗黑模式下因 isolation 与不加时差 4,910 个通道值，暗色导出没有截图基准守着（测试截图覆盖不到查看器外层），只有取值层面的用例（D5 §11 Minor 4）。
3. 导出剪枝只认「设计变量路径 → 变量名」这一种运行时拼法，以后有别的拼法（如直接 `'--' + name`）被删的声明会悄悄失效；守卫只覆盖 Tag 的 tone（D5 §11 疑虑 1）。
4. 「我的」页头部浅色基准偶发差 1 个像素的根因没查出来（D5 复现不了）；本次全量没有出现。`toast-basic` 在严格比较器下有既有抖动，不要把它换成严格比较器。
5. 缩略图的过期判断不覆盖示例引入的组件实现（只写明了局限）；页面暗色采样只取格点，小于格距的浅色小块会漏。
6. 待确认项多数靠「最接近的规则」：§7 第 1 条（分割线）牵动的设计变量最多，评审与实现方都建议合入 main 之前先请设计负责人定；如果要等，合入后改值也只动设计变量。
7. I1 的用例看的是「预览盯外壳的观察者在 pagehide 时被断开」，没法在测试里强制垃圾回收、直接证明 iframe 环境被回收；回收与否靠 §10 的内存复测（生产构建、CDP 强制回收后读文档数与堆），这项复测没有进自动化测试。

## 10. 整体评审与修复（`EVI/process/final-review.md`）

整体评审覆盖全分支（含没有单独评审过的 D6），结论 **Needs fixes**：Important 1 条（合入前必修）、Minor 9 条。评审复核了本记录的 32 项数字与说法，只有 1 处不实（Minor 5）。Review Focus 1–5 都判定满足。

### 10.1 Important 1：预览 iframe 在外壳上的观察者从不断开（`f67d6fd8`）

- 问题：D5 让预览 iframe 盯外壳 `<html>` 的 `data-theme`、`data-theme-mode`（`apps/docs/src/preview/preview-theme.ts` 的 `syncPreviewTheme`，`main-preview.tsx` 在模块顶层调用，停止函数丢掉了）。观察者登记在父文档的节点上、回调属于预览自己的 JS 环境，父文档一直引用着它，iframe 被移除后预览的 window、文档、React 树都回收不掉。组件示例、用法预览、页面预览、页面总览的实时缩略都是这种 iframe。
- 修法：`syncPreviewTheme` 在预览 pagehide（iframe 被移除、页面离开都会触发）时断开；从往返缓存恢复（pageshow 且 persisted）时按外壳当前的属性重写一次、重新盯上。pagehide/pageshow 的监听登记在预览自己的 window 上，随预览一起回收。
  同类排查：预览代码里登记在外壳上的只有这一个观察者——别处对外壳只有读根节点（`hostRootOf`）与 `postMessage` 发示例高度；外壳自己接收高度的 `message` 监听在示例卸载时移除；预览里没有媒体查询监听。
- 测试（`apps/docs/test/browser/preview-theme.test.tsx` 新增 2 条，先 RED：`EVI/D6/fix1/red-i1.txt`，2 条失败）：移除预览 iframe 时预览里触发 pagehide、盯外壳的观察者被断开（在预览 window 的 `MutationObserver.prototype.disconnect` 上盯）；pagehide 之后不再跟着外壳变、pageshow persisted 之后重新跟上。
  第一版用例写的是「iframe 移除后外壳再切换，已脱离的预览文档不被改写」，修前也通过——Chromium 对已脱离的文档不再执行这个回调，看不出泄漏——所以改成直接看断开。
- 内存复测（`EVI/D6/fix1/run-memory.sh` + `preview-memory.mjs`，同一份干净检出依次构建三个提交、`vite preview` 起服务；单页应用里点左侧目录依次进 10 个组件页，再进指南页；每步等预览加载完、CDP 强制回收两次后读数，日志 `EVI/D6/fix1/memory-*.log`）：

| 构建 | 第 1 个组件页 | 第 10 个组件页 | 进指南页（没有预览 iframe） |
|---|---|---|---|
| `27dfb61b`（修前） | 文档 4、堆 24.1 MB | 文档 30、堆 126.6 MB | **文档 30、堆 120.9 MB**（不回落） |
| `0e05c346`（修后） | 文档 4、堆 24.1 MB | 文档 4、堆 34.3 MB | **文档 1、堆 20.7 MB** |
| `5c3f70b3`（暗黑模式之前） | 文档 4、堆 24.1 MB | 文档 4、堆 29.6 MB | 文档 1、堆 20.7 MB |

  修后与暗黑模式之前一致：10 个组件页里文档数不超过 5、堆 24–34 MB，离开后回到 1 个文档。评审在 HEAD 上量的是文档 42、136 MB（页面与等待方式不同，趋势相同）。首屏不受影响（预览入口不在首屏，`g13` 仍是 307,959 字节）。

### 10.2 Minor 1–9

| # | 评审意见 | 处理 |
|---|---|---|
| 1 | 指南说 `pnpm governance list --phase 6` 能看「全部内容」，实际只打印概述；「两张白底切图」不准 | 改成「list 看概述，逐条清单在 `governance/pending/phase-6.json` 的 `detail` 字段或 `EVI/D6/pending-tokens.md`」；切图照 §7 第 11 条写（「免配送费」子卡夜间是中灰、翻牌卡是白色）（`0e05c346`） |
| 2 | 「组件页设计变量一节，夜间不同的括号里写另一个」不属实 | 改文档：括号里写另一个主题取值的只有设计变量页与设计变量搜索结果（`tokenValueText`），组件页「设计变量」一节只写当前主题的取值；指南、`apps/docs/README.md` 两处（`0e05c346`） |
| 3 | 指南说 `tokens.css`「三块覆盖规则」，实际四块 | 改成：组件与语义颜色有三块、对应三种选择器，另有一块 `[data-theme="dark"]` 只放 `docs.*`，一共四块（`0e05c346`） |
| 4 | 对比度守卫只核对手工名单 | 规则里写明只检查 `TEXT_ON_BG` 登记的组合，新组件要自己加进名单（`0e05c346`） |
| 5 | 多登记的 1 个节点不在「组件库文件」 | §2 改为 DDMC APP UI Kits 文件（`AJikPirZmrpaP59L6Gqhnn`）的 15974:24340（本记录） |
| 6 | 验收记录与证据引用了未登记的节点 | 没有调用 Figma API。按已提交的 API 读数核对、登记 7 个：商详白天/夜间帧 3722:5690「Light」、3722:6142「Dark」，首页白天帧 540:82079「方案1」，深色模式开关白天帧 578:52828「通用设置」（`EVI/D2/figma/pairs.md`），首页夜间金刚位楼层底 1119:29282、提单页渐变页头 6105:5782（`EVI/D2/figma/node-values.md`），分类页夜间帧 2102:58015「火锅」（`EVI/D3/figma/global-mask.md`）（`0e05c346`）。证据里没有 API 读数的 10 个（2308:60006、2835:7906、6105:5780、3864:33186、5834:18325、5834:21145、5834:21157、5834:23918、5862:42025、6105:5793）不登记：D3、D4、D5 的报告与 dark-review 在引用处标「未经 API 核对」、文件开头加补注；本记录 §7 第 13 条改写成以标注原文为准。〔主会话补记：这 10 个节点随后由主会话用 Figma API 逐个核对存在（含 5834:21145、5834:23918 两条「分割线统一改为5号色（即515151）✅」走查标注），已登记进已核对节点清单；D3–D5 报告里的「未经 API 核对」标注以本补记为准。〕各报告 `figma/` 目录下的 API 读数文件本身列的子图层节点不是「引用」，不登记 |
| 7 | 导出剪枝注释的数字过时 | `apps/export/scripts/css-variables.ts` 改为每页 29–30 个、1,297–1,615 字节（`0e05c346`） |
| 8 | HomeIndicator 推荐的默认用法没有示例 | 补示例 `follow-theme`（不传 `mode`，衬底页面底，放在数组末尾，第一个示例与总览缩略图不变）；新增浅色、暗色截图基准各 1 张；断言浅色黑条、暗色白条（`packages/ui/test/browser/dark-review.test.tsx`，先 RED：`EVI/D6/fix1/red-m8.txt`）。已有的截图基准一张没变（`27dfb61b..0e05c346` 的 png 只有这两张新增）（`0e05c346`） |
| 9 | 根 README 的状态行合入后会过时 | 去掉「分支 `feat/dark-mode`」「D1–D6 完成」，改写成不随合入过时的说法；截图数改为各 287（`0e05c346`） |

评审的「观察」两条没有改动：分割线一问是否等设计负责人答复再合入，由主会话或用户决定；Tailwind 自动扫描读到测试文件里的 `--font-price`、由剪枝兜住，记在这里，以后可以考虑用 `@source not` 排除测试目录。
