# 组件暗黑模式：整体评审（final）

- 评审对象：`feat/dark-mode` 的 `a699c45f..27dfb61b`（first-parent 35 个提交；开工前合入 main 得到 `5c3f70b3`，D1–D6 是 `5c3f70b3..27dfb61b` 的 33 个提交）。
- 依据：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D1–D6、Review Focus）；验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md`；证据 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/`；台账与各任务评审。
- D6（指南、README、验收记录）没有做过任务评审，本次一并评审。
- 做法：工作树只读。用 `git bundle` 克隆到会话 scratchpad：HEAD 一份，`5c3f70b3` 一份（作对照）。在克隆里跑了下列命令，跑完删除。
  - 门禁：`tokens:build`、`typecheck`、`manifest`、`lint:tokens`、`check:pages`、`governance check --phase 0..6`、`tokens:coverage`、`export`、`docs:build`。
  - 有针对性的测试：tools/structure、tools/governance、packages/tokens 三个包的全部用例；apps/docs 的 guides、theme、docs-tokens、thumbnails；apps/export 的 css-variables；ui 的 dark-mode-tokens 与 dark-runtime；docs 的 system-dark project。
  - 浅色截图在阈值 0 下的严格比对，方法与 D4 相同。
  - 预览 iframe 的内存实验（见 I1）。
  - 没有跑全仓测试，没有派子代理，没有调用 Figma API，没有读 `.env.local`。

## 结论

**Needs fixes。** 设计变量、运行时、组件、页面、导出这几层做得扎实，验收记录的数字经得起复核。但 D5 在文档站预览里引入了一个跨 frame 的内存泄漏：每个预览 iframe 被移除后，它的整套 JS 环境都留在内存里，浏览文档站时内存只涨不降（I1）。这是本分支引入的回归，修起来只要一两行，**合入前必须修**。另有 Minor 9 条，多数是指南与验收记录的措辞，可以和 I1 一起改。

## Strengths

1. **浅色确实没变（Review Focus 1）**
   - `git diff --name-status 5c3f70b3..HEAD -- '*.png'` 是 295 个 `A`，没有 `M`、`D`。webp 是 95 个 `A`，全在 `dark/` 下。
   - `:root` 块与 `5c3f70b3` 相比只多了新变量，原有取值一个没改。
   - 我在 HEAD 上把 13 处浅色 `toMatchScreenshot` 临时改成阈值 0、计入抗锯齿，结果与 D4 的记录完全一致：
     - ui 574 条里只有既有抖动的 `toast-basic`（5,374 像素）；
     - biz 80 条全部通过；
     - blocks 是 D3 以前就有差别的那 7 张，像素数逐张相同（806、244、17,764、398、80、14,961、11,395）。
   - 也就是说，D4 评审修复之后和 D5 的改动，都没有改变浅色像素。
2. **优先级设计正确（Review Focus 2）**
   - 显式深色、跟随系统、显式浅色三块的取值完全对称。我用脚本核对了产物：显式浅色块 124 行与 `:root` 逐行相同；深色块与跟随系统块逐行相同；深色块里没有一行与浅色相同。
   - 嵌套靠 `[data-theme="light"]` 块；app 层的 `docs.*` 只进 `[data-theme]` 块，不进媒体查询，所以文档站外壳不受系统深色影响。
   - 外壳只用 `docs.*`：grep 外壳源码，没有用到组件或语义变量。
   - `dark-mode-tokens`、`dark-runtime`、system-dark 三组用例在我这里重跑全部通过。
3. **蒙层实现得干净（Review Focus 3）**
   - 显示开关是 CSS 变量，与颜色变量用同一组选择器，主题完全由 CSS 决定、不读 JS。
   - 蒙层不接收指针、`aria-hidden`、没有内容。设备容器用计数，只画一层。
   - 设备容器只在暗黑模式下才建层叠上下文，所以浅色像素不受影响。
4. **没有编造取值（Review Focus 4）**
   - 每一条夜间取值都带 `darkBasis`（依据），偏离对照表或夜间稿的另有 `darkSpecOverride`、`darkDesignOverride` 记录。
   - 推不出的 48 条照实写了「推不出」，治理项与 `D6/pending-tokens.md` 都由源文件生成。
   - 抽查了 3 处按夜间稿取的值，都能在已提交的节点取值表里找到：tab-bar.bg ← 2102:33437 `#1F1F1F`；member-accent ← 4755:14956 `#FFF4CB`；gold-chip ← 6105:6064。
5. **治理阶段 6 没破坏 0–5（Review Focus 5）**
   - 我重跑了 `governance check --phase 0..6`，退出码是 1,1,1,1,0,0,1，与验收记录相同，没有「漂移」或「尚未写入」的提示。
   - `repo-drift.test.ts` 已经扩到阶段 6，通过。
6. **导出剪枝收得住**：I1 修复后，按设计变量路径换算出的变量名也算作用到，并有守卫；7 页的字节与验收记录逐字节一致。
7. **验收记录可信**：抽查 30 余项数字与说法，只有 1 处不实（M5）。下表列出复核过的条目。

## 复核记录

| # | 验收记录的说法 | 复核方式 | 结果 |
|---|---|---|---|
| 1 | 246 个测试文件、8,183 条，其中 8,179 通过、4 条跳过 | 逐包加总 `final/gates/g03-test.log` | ✅ |
| 2 | 各包文件数与用例数（11 行） | 同上 | ✅ |
| 3 | `lint:tokens` 检查了 543 个文件，没有写死的数值 | 重跑 | ✅ |
| 4 | `check:pages` 检查了 7 个页面 | 重跑 | ✅ |
| 5 | 962 个设计变量、49 个组件、46 个楼层与骨架、7 个页面 | 重跑 `manifest` | ✅ |
| 6 | 覆盖率 99.5%（1810/1819） | 重跑 `tokens:coverage` | ✅ |
| 7 | 已登记例外 41 次 | 看 coverage.md | ✅ |
| 8 | 治理检查退出码 1,1,1,1,0,0,1，没有漂移 | 重跑 | ✅ |
| 9 | 导出 7 页的精确字节 | 重跑 `export` | ✅（首页 2,284,410） |
| 10 | 各页余量（首页 22,457） | 用 MAX_BYTES 计算 | ✅ |
| 11 | 暗黑模式之前 7 页的字节（`g17`） | 在 `5c3f70b3` 克隆上重跑 export | ✅（逐页一致） |
| 12 | 首页余量从 41,685 降到 22,457 | 计算 | ✅ |
| 13 | 首屏 307,959 字节（之前 307,648，增量 +311 全在 main chunk） | 两边都重跑 docs:build | ✅ |
| 14 | 缩略图 95 + 95 张，2,323,932 与 2,238,742 字节，16 张深浅相同 | 计算与 cmp 比对 | ✅ |
| 15 | png 只有新增，共 295 个 | git diff | ✅ |
| 16 | 浅色 286、暗色 286、页面暗色 7；ui 179、biz 34、blocks 73 | git ls-tree 计数 | ✅ |
| 17 | 新登记原始色 41 个：40 个只给夜间用，1 个浅色用（`neutral.1000-a0`） | 源文件 diff 与引用扫描 | ✅ |
| 18 | 语义颜色 53 个；组件值 203 = 19 + 184 | 叶子计数 | ✅ |
| 19 | 推不出 48、`darkDesignOverride` 7、`darkSpecOverride` 23（20 + 3） | 测试常量与 pending-tokens | ✅ |
| 20 | 分割线 9 条 | `DIVIDERS` 常量 | ✅ |
| 21 | 节点清单新增「暗黑模式」文件 200 个，都是 figma-api | fixture diff | ✅ |
| 22 | 另有 1 个节点在「组件库文件」 | fixture diff | ❌ 实际在 UI Kits 文件，见 M5 |
| 23 | §3 列出的 32 个提交都在分支上 | `merge-base --is-ancestor` | ✅ |
| 24 | 各任务评审的结论与 Minor 条数 | 对照 process/review-D*.md | ✅ |
| 25 | 本地 main 仍是 `0e863707`，可以快进 | git | ✅ |
| 26 | D6 的 RED 有 11 条失败，GREEN 通过 | D6/red 与 green 日志 | ✅ |
| 27 | Node v24.14.0、pnpm 11.7.0 | arch.txt | ✅ |
| 28 | 没有新增图片 | 对比两边 export 输出的图片张数 | ✅ |
| 29 | 每页多 18–19 KB；剪枝每页省 1.3–1.6 KB | 计算与 export 输出 | ✅ |
| 30 | 跑完工作区干净，只还原了时间戳 | 重跑后 `git status` | ✅（只有 4 个时间戳文件） |
| 31 | 现行内容不出现「ddds」 | 本分支新增行与 independent-repo 测试 | ✅ |
| 32 | 现行内容里引用的暗黑模式文件节点都已登记 | figma-nodes 测试，加上我对本分支全部新增行的扫描 | ✅（验收记录与证据里有遗漏，见 M6） |

## Issues

### Critical

无。

### Important

**I1：预览 iframe 在外壳 `<html>` 上挂了 MutationObserver 却从不断开，iframe 移除后整个预览 JS 环境泄漏（必须在合入前修）**

- **位置**：`apps/docs/src/main-preview.tsx:20`；`apps/docs/src/preview/preview-theme.ts:48-56`（`syncPreviewTheme`）。
- **问题**
  - `main-preview.tsx` 在模块顶层调用 `syncPreviewTheme()`，返回的停止函数直接丢掉了。
  - 这个观察者注册在**父文档**的 `<html>` 上，回调属于 iframe 自己的 JS 环境。父文档的节点一直持有这次注册，于是 iframe 被移除后，它的 window、文档、React 树和全部模块都回收不掉。
  - 外壳每次切换主题，观察者还会对已经脱离的文档执行一次回调。
- **实测**（Playwright Chromium，`--expose-gc`，每步之后 gc 并读 CDP `Memory.getDOMCounters`）
  - **最小复现**：在 `srcdoc` iframe 里对 `parent.document.documentElement` 注册观察者，然后移除 iframe 并强制 GC，看 iframe 里一个对象的 WeakRef 还在不在。
    - 不注册：被回收；
    - 注册：**仍然存活**；
    - 注册并在 `pagehide` 时断开：被回收。
  - **真实构建**：用 HEAD 的 `apps/docs/dist`，在单页应用里依次进入 10 个组件页，再进入一个没有 iframe 的指南页。
    - documents 从 1 涨到 42，JS 堆从 1.7 MB 涨到 136 MB，进入指南页后仍是 42 个文档、135 MB；
    - 同样的流程在 `5c3f70b3` 的构建上：documents 不超过 9、堆 25–32 MB，进入指南页后回到 6 个文档、20 MB；
    - 按下面的修法改完再构建：数字与 `5c3f70b3` 基本相同（最后 6 个文档、20.6 MB）。
  - 结论：每进入一个组件页大约泄漏 11 MB。示例、用法预览、页面预览、页面总览的实时缩略都是这种 iframe，都会泄漏。
- **为什么要合入前修**：这是本分支引入的回归，越用越慢，任务评审与门禁都没有覆盖到；修法很小。
- **修法**
  - 在 `main-preview.tsx` 里改成：`const stop = syncPreviewTheme(); addEventListener('pagehide', stop, { once: true })`。也可以把 `pagehide` 的注册写进 `syncPreviewTheme` 本身。我在 scratch 克隆里按这个改过并验证有效。
  - 另一种做法：反过来由外壳把主题推给各个 iframe，iframe 不在父文档上注册任何东西。
  - 加一条测试：在 iframe 的 window 上派发 `pagehide` 之后，改外壳的 `data-theme`，预览根节点不再跟着变（证明已经断开）。
  - 修完重跑 apps/docs 的测试与 `docs:build`。首屏不受影响，因为预览入口不在首屏里。

### Minor

- **M1：指南说 `pnpm governance list --phase 6` 能看「全部内容」，实际只打印概述**
  - 位置：`docs/guides/dark-mode.md:111`。
  - 问题：`list` 只打印每条待确认项的概述（共约 12 KB）；逐条清单（推不出 48 条等）只在 `governance/pending/phase-6.json` 的 detail 字段，或证据 `D6/pending-tokens.md` 里，CLI 不打印。
  - 同一段的「两张白底切图」也不准：按验收记录 §7 第 11 条，「免配送费」子卡底图在夜间是一块中灰 `#666666`，不是白底。
  - 修法：改成「概述用 list 看，逐条清单见 phase-6.json 的 detail 字段，或验收记录的证据 `D6/pending-tokens.md`」，切图的描述照验收记录写。
- **M2：「组件页设计变量一节，夜间不同的括号里写另一个」不属实**
  - 位置：`docs/guides/dark-mode.md:81`；`apps/docs/README.md:56`、`:82`。
  - 问题：只有设计变量页（`TokenRow`）和搜索结果用了 `tokenValueText`。组件页的 `TokensTable`（`apps/docs/src/pages/components/TokensTable.tsx:11-31`）从 CSS 读出当前主题的取值，没有括号里的另一个取值。
  - 修法：改文档，或者给 `TokensTable` 也补上另一个主题的取值。
- **M3：指南说 `tokens.css`「一共有三块覆盖规则」，实际是四块**
  - 位置：`docs/guides/dark-mode.md:34`。
  - 问题：实际有两个 `[data-theme="dark"]` 块（文档站外壳的 `docs.*` 一块、组件与语义一块），再加跟随系统块和显式浅色块。
  - 修法：改成「三种选择器」，或者点明组件与语义变量用这三块。
- **M4：指南让读者以为对比度有自动守卫，其实只核对手工列出的组合**
  - 位置：`docs/guides/dark-mode.md:91`。
  - 问题：「字 / 底夜间对比度不低于 3:1」只核对 `packages/tokens/test/dark-components.test.ts:136` 的 `TEXT_ON_BG`。这是手工维护的名单，新组件里成对的字与底不会被自动检查。
  - 修法：在规则里写明「把成对的字 / 底加进 `TEXT_ON_BG`」。
- **M5：验收记录说多登记的 1 个节点属于「组件库文件」，实际不是**
  - 位置：`docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md:31`。
  - 问题：那个节点是 15974:24340，fixture 里它属于 `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）。fixture 里叫「组件库」的是 `An7YbG0EWIpL2ha3r1Wd0B`。
  - 修法：改成「另有 DDMC APP UI Kits 文件 1 个」。
- **M6：验收记录与证据引用了未登记的节点**
  - 位置：`docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md:156`（§7 第 13 条）。
  - 问题：这一条写的依据「夜间稿标注 2308:60006」不在 `figma-verified-nodes.json` 里，已提交的 Figma 证据里也没有这个节点的 API 读数。D3 README、D4 dark-review、D5 README 也引用了它。
  - 同类情况：证据 README 里还有约 20 个节点没登记——D2 README 6 个，D3 README 3 个，D4 README 2 个，D4 dark-review 10 个。证据属于历史记录，测试不查，但计划要求「用到的节点要加进清单」。
  - 修法：至少把作为待确认项依据的 2308:60006 用 API 核对后登记；其余的或者登记，或者在证据里注明「未经 API 核对」。
- **M7：导出剪枝的注释数字过时**
  - 位置：`apps/export/scripts/css-variables.ts:16`。
  - 问题：注释写每页删掉「28–29 个、1,249–1,564 字节」，这是 D5 第一轮的数字。现在实际是 29–30 个、1,297–1,615 字节，与 D5 README 第 335 行和我的重跑结果一致。
- **M8：HomeIndicator 推荐的默认用法没有示例**
  - 位置：`packages/ui/src/home-indicator/home-indicator.contract.ts:20-23`，以及同目录的 demos。
  - 问题：`rules.md` 把「不传，跟随页面主题」列为普通页面的默认用法，但契约的变体和 4 个示例都显式传了 `mode`。文档站组件页与截图基准都展示不到推荐用法；只有 `dark-runtime` 测试和 TabBar、二级页骨架的示例间接覆盖了它。
  - 修法（选做）：加一个不传 `mode` 的示例，同时补上浅色、暗色两张截图基准。
- **M9：根 README 的状态行合入后会过时**
  - 位置：`README.md:12`。
  - 问题：这一行写「分支 `feat/dark-mode`」「D1–D6 完成」。合入 main 之后应改成已合入，并写上合并提交，免得读者以为还在分支上。

### 观察（不算问题）

- 验收记录 §9 第 6 条与台账都建议：合入 main 之前，先请设计负责人定「分割线夜间用 `#2D2D2D` 还是 `#515151`」。这是流程上的决定，不是代码阻塞：取值都经设计变量，合入后再改也只动设计变量。是否等答复，由主会话或用户决定。
- D5 README 第 335 行提到：Tailwind 的自动扫描会读到测试文件里的 `--font-price`，于是导出 CSS 里多了这个变量，随后被剪枝删掉。剪枝兜住了，但这说明测试文件会影响产物；以后可以考虑用 `@source not` 排除测试目录。
- 浅色严格比对只在 D3、D4 第一轮做过。本次在 HEAD 上补做的结果与 D4 一致，可以作为验收记录 §5「浅色不变」的最终佐证引用。

## 合并结论

**Needs fixes。** 先修 I1（必须），顺手改 M1–M7；M8、M9 可以合入时一起处理，也可以之后再做。I1 修完重跑 apps/docs 的测试与 `docs:build`，并复测一次「浏览 10 个组件页后文档数回落」，之后可以合入。
