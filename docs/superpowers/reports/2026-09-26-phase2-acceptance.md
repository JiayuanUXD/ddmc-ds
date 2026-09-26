# 阶段 2 验收记录

> 日期：2026-09-26。依据：阶段方案 `docs/superpowers/specs/2026-09-26-phase2-tokens-design.md` §1「目标与验收」、§7「治理」；总体架构方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` §8「治理与变更流程」、§9「阶段路线与验收」阶段 2 一行。
> 范围：Task 1–8 全部完成后，在仓库根目录（`~/App/ddmc-ds`，分支 `main`）依次运行下面每条验收命令，原样贴出真实输出摘录（下文每条命令输出前都标注「摘录」二字），不做编造或美化。

## 0. 代理普查的范围局限（先说明）

**本阶段全部覆盖率数字都建立在「代理普查」而不是真实的 Figma REST 普查之上**——阶段 0 的 REST 普查（Task 13）依赖设计负责人的 Figma 个人访问令牌，令牌至今未到位。本阶段改用两个离线来源产出与 REST 普查同格式的数据：

1. **设计上下文**：2026-09-23 从 Figma 桌面 MCP 取得的 24 份真实设计上下文导出（`census/proxy/dc/`），以商详页下半部楼层与其中用到的业务组件、原子组件为主；
2. **旧仓库源码**：`~/App/ddds`（只读）的组件与楼层源码，这些组件当初就是按同一批设计上下文 1:1 还原实现的。

**取材范围偏商详与业务组件，不是全链路 54 屏的完整普查**；全链路页面里没有出现在这些楼层的取值不在本次覆盖范围内。设计负责人的 Figma 令牌到位后，应改用 REST 普查重新计算（`pnpm census run`，`pnpm tokens:coverage` 命令本身不变），届时覆盖率可能下降，差额会作为新的一批待确认项进入治理流程。下文出现的「99.67%」「≥95%」等数字，指的都是**代理普查口径**下的覆盖率，不是最终结论；这个数字是怎么算出来的（分层构成、计数颗粒度、跨来源重复计数、跳过值算未覆盖、排除的来源）见 §1.2，不要只看百分比。

## 1. 验收命令逐条结果

### 1.1 `pnpm census proxy` — 代理普查

摘录（Task 1–8 全部实现完成后重新运行；由于本任务随后写入的决策记录引用了当天已有的 `governance/census/2026-09-26-proxy/` 目录，普查工具按既定的可追溯性规则改写到一个新目录 `2026-09-26-proxy-2`，避免覆盖已被决策引用的报告）：

```
$ pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts proxy
读取「设计上下文」…
读取「旧仓库源码」…
提示：渐变写法无法解析，已跳过（src/blocks/促销栏/index.tsx:46）：linear-gradient(180deg, 
提示：渐变写法无法解析，已跳过（src/blocks/商品主图区/index.tsx:16）：linear-gradient(180deg, rgba(245,245,245,0) 31%, 
提示：渐变写法无法解析，已跳过（src/blocks/配料营养/index.tsx:85）：linear-gradient(to left, 
提示：渐变写法无法解析，已跳过（src/blocks/金刚位区/index.tsx:24）：linear-gradient(180deg, 
提示：渐变写法无法解析，已跳过（src/blocks/首屏信息区/index.tsx:108）：linear-gradient(to right, transparent, 
提示：渐变写法无法解析，已跳过（src/components/标题前标签/标题前标签.tsx:31）：linear-gradient(90deg, 
分析取值与结构…

代理普查完成：/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy-2
  来源：设计上下文、旧仓库源码；取值 1750 次；候选覆盖率 90.1%
  候选色 13 个；文字样式 28 个
  待确认项 12 条（governance/pending/phase-2.json）
```

**exit code：0**。「渐变写法无法解析，已跳过」是旧仓库源码适配器对不认识的 `linear-gradient` 写法（多色标简写等）的既有提示，不是本次改动引入的问题，跳过的渐变不计入取值，也不影响覆盖率结论。待确认项从写入本次治理决策前的 20 条（16 条候选阶梯/例外/占位项 + 本任务新增的 4 条 `SEEDS[2]` 固定项）降到 12 条，正是本任务把 8 条候选阶梯（`scale.*`）代为决定后的预期结果（§4）。

核对后发现新目录 `2026-09-26-proxy-2/` 除生成时间外与既有的 `2026-09-26-proxy/` 逐字节相同（`diff` 两边的 `report.md`、`values.json` 排除时间戳行后无差异），不带来任何新证据，为避免仓库里出现两份内容相同的普查目录，已删除这份重复目录；仓库里保留的仍是 `governance/census/2026-09-26-proxy/`，本任务（Task 8）引用的普查证据都指向这个目录。

**final-fix E 补充说明（不重跑 `census proxy`，只核对现状）**：本任务之后，final-fix Track B/C/D/D2 依次用修复后的普查适配器重跑过 `pnpm census proxy`（每次都发现自己要改写的目录已被决策引用，于是新开 `-proxy-3`、`-proxy-4`、`-proxy-5`），当前 `governance/census/` 下实际有 `2026-09-26-proxy`、`-proxy-3`、`-proxy-5` 三份目录（`-proxy-4` 是重跑过程中的中间产物，没有任何决定/待确认项/例外引用它，final-fix E 已 `git rm` 清理，历史提交里仍能找到；规则见 `census/proxy/README.md`）。按本任务的范围要求（E3），这一步**不重新执行 `pnpm census proxy`**，只核对：`governance/census/2026-09-26-proxy-5/` 是当前普查证据里最新、且被 `governance/pending/phase-2.json` 多条候选阶梯待确认项引用的目录（见 §1.8），其 `values.json`/`report.html` 等产物已随 final-fix D2 提交，本任务未改动；下面 §1.2 的覆盖率数字就是对着这个目录重新算出来的。

### 1.2 `pnpm tokens:coverage` — 设计变量覆盖率（验收目标 ≥95%）

摘录（final-fix E 重新运行，对着当前最新的 `governance/census/2026-09-26-proxy-5/`；命令本身不重新普查，只是重算比对）：

```
$ pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts coverage
覆盖率报告已写入：/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy-5/coverage.json、/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy-5/coverage.md

覆盖率计算完成：/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy-5
  总体覆盖率 99.7%（1813/1819 次）
  color：100.0%（277/277 次）
  gradient：85.4%（35/41 次）
  typography：100.0%（313/313 次）
  spacing：100.0%（950/950 次）
  radius：100.0%（179/179 次）
  stroke：100.0%（50/50 次）
  shadow：100.0%（5/5 次）
  opacity：100.0%（4/4 次）
  blur：100.0%（0/0 次）
```

**exit code：0**。总体 1813/1819=**99.67%**（命令行按 1 位小数四舍五入显示成「99.7%」）≥ 95%，达标。这份数字比 Task 8 当时（1745/1750＝99.7%）出现次数多了 69 次——final-fix Track A–D2 修复了两个普查适配器的多处漏记/误记（祖先字重/字族继承、按边描边、行内边框、间距、`as const` 样式对象、无法解析的渐变写法从"静默丢弃"改成"记一次未覆盖"等，见对应 track 报告），普查到的取值本身变多、更准了，覆盖率结论随之刷新，不是本任务重新普查所致（本任务没有跑 `pnpm census proxy`，见 §1.1 的补充说明）。

**唯一低于 95% 的单类目现在是「渐变」（85.4%，41 次里 6 次未覆盖）**，不是 Task 8 时的「透明度」——透明度那 1 次未覆盖（`src/blocks/评价区/index.tsx` 遮罩 `opacity: 0.3`）已经在 final-fix C 被登记为例外 `exception.component-scoped-values-outside-category-matching`（归并到组件层变量 `review-area.star-empty-opacity`，见 §1.8），透明度回到 100%。渐变的 6 次未覆盖，都是同一类已知局限——渐变写法本身写成模板字符串插值、扫描时括号无法闭合而解析失败（`促销栏/index.tsx:46`、`商品主图区/index.tsx:16`、`配料营养/index.tsx:85`、`金刚位区/index.tsx:24`、`首屏信息区/index.tsx:108`、`标题前标签/标题前标签.tsx:31`，即 §1.1 普查日志里那 6 条"渐变写法无法解析，已跳过"提示对应的取值）——这 6 次现在**计入渐变类目的分母、按未覆盖处理**，不是被悄悄排除在统计之外（final-fix D5 的修正：跳过的取值不再从统计里消失，而是如实记一次"未覆盖"，比此前"跳过=不算"的口径更保守也更诚实，见下方"计数口径"）。阶段方案 §1 的验收指标是按出现次数计的**总体**覆盖率，不要求每个类目单独达标，渐变的这个缺口不阻塞总体验收。

**这个数字是怎么算出来的**（E1，real numbers 均来自上面命令刚生成的 `governance/census/2026-09-26-proxy-5/coverage.json`）：

- **按层级（归属）拆分**已覆盖的 1813 次：语义变量 1652 次、阶段 1 已有的组件层变量 24 次、**阶段 2 新增的组件层变量 84 次**、已登记例外 53 次（1652+24+84+53=1813，与总覆盖次数一致）。
- **`coverageWithoutPhase2Components`（排除阶段 2 新增组件层变量后的覆盖率）＝95.05%**（1729/1819）——阶段 2 新增的组件层变量还没有对应的真实组件实现（组件实现留给阶段 3/4），这个数字回答"如果暂不计入这批变量的归属，覆盖率还有多少"，比总覆盖率更保守，同样 ≥95%。
- **计数颗粒度**：出现次数按"代码位置"计，不是按"不同取值"计——设计上下文遇到复用的组件/楼层结构时同一处只记一次记录，不按视觉上重复渲染的次数展开；旧仓库 ddds 源码按静态扫描到的"行"计，同一行只算一次，不区分这一行在运行时会渲染多少次。
- **跨来源重复计数**：设计上下文与 ddds 源码是两个独立来源（阶段方案 §2），同一个真实设计决策如果两边都能扫到，会被各计一次，即两份来源共同覆盖的节点计两次——这是代理普查固有的重复，等设计负责人的 Figma 令牌到位、改用单一的 REST 普查后才会消失。
- **跳过/无法解析的取值算未覆盖**：省略角度或写法本身无法识别的渐变（如上面渐变类目的 6 次）在扫描阶段就跳过、不写进 `values.json`，但**计入对应类别的分母**，`status` 固定记 `uncovered`（`tools/figma/src/coverage.ts` 的 `SkippedStat` 处理逻辑）——不会因为"解析不了"就被排除在覆盖率统计之外。**已知的文档不一致（本任务未改代码，如实记录）**：`tools/figma/src/report-coverage.ts`「计数口径」小节生成的文字（`governance/census/2026-09-26-proxy-5/coverage.md`、文档站 `/coverage` 页面「计数口径」都引用同一份文字）仍写着跳过的取值"不计入下面「按类别」的分母"——这句话是 final-fix D5 改变计数方式之前写的，没有跟着 D5 的代码改动同步更新，与 `coverage.ts` 现在的真实行为（计入分母、记未覆盖）不一致；本报告以上面命令的真实输出（渐变 41 次分母含那 6 次跳过）为准。
- **排除的来源**：候选组件清单、页面配置等不产出设计变量取值的产物不在普查范围内；节点宽高（`size.width`/`size.height`）与圆角平滑度（`smoothing`）不计入覆盖率比对（阶段方案 §3）；普查本身在扫描旧仓库源码时就排除了 ddds 的 `_draft` 草稿楼层与 iOS 系统组件 mockup（状态栏、HomeIndicator、键盘，见 `census/proxy/README.md`），这些从未进入过普查取值，不是"覆盖率工具排除"，是"普查范围本来就不包含"。

### 1.3 `pnpm test && pnpm typecheck` — 全部通过

两条命令分别单独运行（便于各自记录完整摘录；结果等价于用 `&&` 连接——两条都以 0 退出）。

**`pnpm test`**（`pnpm -r run test`）摘录（final-fix E 重新运行，按包整理）：

```
Scope: 11 of 12 workspace projects
packages/tokens test:    Test Files  4 passed (4)   /  Tests   96 passed (96)
tools/governance test:   Test Files  4 passed (4)   /  Tests   70 passed (70)
tools/token-lint test:   Test Files  5 passed (5)   /  Tests   90 passed (90)
packages/ui test:        Test Files 17 passed (17)  /  Tests  259 passed (259)
tools/figma test:        Test Files 21 passed (21)  /  Tests  348 passed (348)
packages/biz test:       Test Files  4 passed (4)   /  Tests   77 passed (77)
packages/blocks test:    Test Files  7 passed (7)   /  Tests  127 passed (127)
tools/structure test:    Test Files  2 passed (2)   /  Tests  393 passed (393)
packages/page test:      Test Files 12 passed (12)  /  Tests  214 passed (214)
apps/export test:        Test Files  6 passed (6)   /  Tests   48 passed (48)
apps/docs test:          Test Files 11 passed (11)  /  Tests   77 passed (77)
```

合计 **11 个有测试脚本的工作区包、93 个测试文件、1799 个用例，全部通过**（Task 8 验收时是 93 个文件、1668 个用例；final-fix Track A–D2 五条修复跑道净增 131 个用例，文件数不变——主要来自 `tools/figma`（普查适配器 D 系列修复、字族/字重继承等，281→348）、`packages/tokens`（A 系列 `$description` 补全、A3/A4/A5 构建修复，78→96）、`tools/token-lint`（TL_VALUES 命名空间导入等 A6，84→90）、`tools/governance`（C 系列 `resolve` 委托路径、`prune`、seed 漂移检测，44→70）、`apps/docs`（B/D 系列文档站修复，63→77）；`packages/ui`/`packages/biz`/`packages/blocks`/`tools/structure`/`packages/page`/`apps/export` 用例数未变）。

日志里仍会出现几类信息行，都是被测代码自己在覆盖"错误路径"分支时按设计打印的，不是用例失败（各包 `Test Files`/`Tests` 行都是 `passed`）：

- `packages/ui test: [console.warn] [Icon] 未找到图标：name="__demo_unknown__" size=24`——Icon 组件示例故意用一个不存在的图标名，验证"未知图标不抛错、只打印告警并渲染占位元素"这条安全网（阶段 1 起就有）。
- `packages/page test: 共 N 个错误、0 个警告…`、`出错：找不到设计变量清单：…`——`check-pages`/`manifest` 的错误路径测试（缺清单文件、页面配置格式错误等）故意构造异常输入，断言脚本报出中文错误而不是让原始堆栈冒出去（阶段 1 起就有）。
- `tools/figma test`：代理普查适配器对无法解析的渐变写法打印中文提示（同 1.1 节），是其测试夹具故意包含的用例。

**exit code：0**

**`pnpm typecheck`**（`pnpm -r run typecheck`）摘录：

```
Scope: 11 of 12 workspace projects
packages/tokens typecheck: Done
tools/token-lint typecheck: Done
packages/ui typecheck: Done
tools/governance typecheck: Done
packages/biz typecheck: Done
tools/figma typecheck: Done
packages/blocks typecheck: Done
tools/structure typecheck: Done
packages/page typecheck: Done
apps/export typecheck: Done
apps/docs typecheck: Done
```

**exit code：0**

### 1.4 `pnpm lint:tokens` — 零写死数值

摘录（final-fix E 重新运行）：

```
$ pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts
检查了 203 个文件，没有发现写死的数值。
```

**exit code：0**（阶段 1 完成时是 126 个文件）。**final-fix E 更正**：这里的文件数是两个独立扫描范围的并集——主范围 `files.include`（`packages/*/src`、`apps/*/src`、`content/pages/*/drafts` 下的 `.ts`/`.tsx`/`.css`，供 TL_ARBITRARY/TL_COLOR/TL_LENGTH/TL_PRIMITIVE/TL_APP/TL_DEPRECATED 六条规则使用）现在是 143 个文件；`valuesCheck.include`（阶段 2 任务 4 需求 3 为 `TL_VALUES` 单独放宽的范围，主范围之外再加 `tools/**/*.{ts,tsx}`、`apps/*/scripts/**/*.{ts,tsx}`）是 198 个文件，两者并集 203 个。文件数从阶段 1 的 126 增至 203，**主要是 `TL_VALUES` 这条阶段 2 新规则单独放宽的扫描范围带来的**：仅存在于 `valuesCheck.include`、从未进入主范围的文件有 60 个（`tools/figma` 34、`tools/governance` 10、`tools/token-lint` 8、`apps/export/scripts` 4、`tools/structure` 4），这些目录里的代码从来没有被要求过"零写死数值"，是 `TL_VALUES` 一条规则单独去检查"是否从 `@ddmc-ds/tokens` 导入了 `values`"，不受其它规则约束；主范围自身也从 126 增至 143（+17，本阶段新增的组件/页面源码，合乎预期），但**不是**因为"组件值文件"或"代理普查产物"——`packages/tokens/**`（含全部组件值 JSON 文件）整体在 `files.exclude`/`valuesCheck.exclude` 里被排除，`governance/census/**` 的代理普查产物是 JSON/HTML/Markdown，既不在 include 的目录范围内、也不是 `.ts`/`.tsx`/`.css` 后缀，两者都从未被 `lint:tokens` 扫描过；Task 8 当时的这句说明把"文件数为什么变多"归因到了这两处，是不准确的，本次已更正。规则本身仍未新增豁免（`exemptions.json` 的 `ruleExemptions` 条目数与用途不变）。

### 1.5 `pnpm check:pages` — 零 `E_`

摘录（final-fix E 重新运行，结果与 Task 8 时一致）：

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts
检查了 1 个页面，没有发现问题。
```

**exit code：0**（当前 `content/pages/` 下仍只有 `product-detail` 一个页面配置，本阶段没有新增页面；页面引擎、契约与设计变量清单读取的改动——`@ddmc-ds/tokens/manifest`、`app` 级别分层——都没有引入回归）。

### 1.6 `pnpm export product-detail` — 打印体积，小于 2 MB

摘录（final-fix E 重新运行）：

```
$ pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts product-detail
✓ 1123 modules transformed.
✓ product-detail.html

预算检查：
  ✅ product-detail.html  696 KB / 2048 KB（余量 1352 KB）
     JS 586 KB · CSS 48 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个

✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/dist-html
```

**exit code：0**（696 KB，远低于 2 MB 预算；阶段 1 完成时是 666 KB，Task 8 验收时是 692 KB，final-fix 五条跑道又增长约 4 KB，量级与新增内容（文字/描边等取舍规则调整、少量组件值补充）相符，未出现异常膨胀。`dist-html/` 按仓库 `.gitignore` 不入库）。

### 1.7 `pnpm docs:build` — 成功

摘录（final-fix E 重新运行）：

```
$ pnpm --filter @ddmc-ds/docs build
✓ 2059 modules transformed.
dist/index.html                          0.51 kB │ gzip:   0.34 kB
dist/preview.html                        0.74 kB │ gzip:   0.39 kB
dist/assets/ai-3W96Odlr.svg              7.45 kB │ gzip:   2.40 kB
dist/assets/logo-CEoGwZeN.svg            7.99 kB │ gzip:   3.44 kB
dist/assets/expand-arrow-BOSfvQTL.svg    8.92 kB │ gzip:   3.30 kB
dist/assets/radish-main-yN7THfiy.jpg    70.32 kB
dist/assets/TokensPage-CNDCLLTH.css      3.48 kB │ gzip:   0.95 kB
dist/assets/message-3L88fTd0.css         6.10 kB │ gzip:   1.79 kB
dist/assets/docs-CeTGPz5I.css           45.78 kB │ gzip:  13.51 kB
dist/assets/PagePreview-DfZ-UMds.js      1.35 kB │ gzip:   0.75 kB
dist/assets/main-888pg4TZ.js             5.41 kB │ gzip:   1.97 kB
dist/assets/preview-CKyQ8R70.js          8.13 kB │ gzip:   3.47 kB
dist/assets/manifest-B6UOia_r.js        75.14 kB │ gzip:  16.22 kB
dist/assets/message-DjbbRZLV.js        162.74 kB │ gzip:  58.14 kB
dist/assets/ComponentPage-PToICqIP.js  195.97 kB │ gzip:  62.67 kB
dist/assets/docs-B6HkrOgo.js           461.87 kB │ gzip: 133.66 kB
dist/assets/TokensPage-Cn1Ui9Re.js     535.35 kB │ gzip:  87.43 kB
dist/assets/Pressable-CbDbQ9Em.js      692.66 kB │ gzip: 166.87 kB

(!) Some chunks are larger than 500 kB after minification. …
✓ built in 285ms
```

**exit code：0**。构建成功；`index.html`/`preview.html` 分离与按路由懒加载（阶段 1 遗留、Task 7 完成）生效：首屏入口 `docs-*.js` 约 462 KB（gzip 134 KB），设计变量页 `TokensPage`、组件页 `ComponentPage` 等各自单独分包按需加载。`TokensPage-*.js` 从 Task 8 验收时的 305 KB 增长到 535 KB（gzip 从 57 KB 增到 87 KB）——这一页把「普查与覆盖」子页也打进了同一个路由分包，`coverage.json` 里 1819 条 `values[]` 明细（含每条的 `samples` 出处）现在随页面代码一起打包；`Pressable-*.js`（693 KB）是多个路由共享的基础组件代码块，体量未变。Vite 提示这两个分包超过 500 KB 建议再拆分，属性能优化建议、不是构建失败，阶段方案没有把文档站体积列入阶段 2 验收指标，留作后续优化项（与阶段 1 验收记录的说明一致）。

### 1.8 `pnpm governance check --phase 0/1/2` —（预期）非零退出

**final-fix E 更正**：Task 8 当时只贴了 `--phase 2` 的输出，`--phase 0`/`--phase 1` 只在文末带过一句话；三条命令都是阶段方案 §7「治理」列的验收命令，本次三条都重新跑、都贴摘录。另外 final-fix Track C（C 系列）给 `check` 加了一种新的分类：**待确认列表现在分两类**——`open`（真正没做过任何决定）与 `delegatedAwaitingRatification`（已经有一条「主会话（代为决定）」的决定，等设计负责人本人追认或推翻；即使这条决定后来又被主会话自己修改/推翻过，只要最新一条仍是「主会话（代为决定）」而不是「设计负责人」，就还会出现在这一类里）——Task 8 当时的版本还没有这个区分，下面按当前真实输出重新整理。

**`--phase 0`** 摘录：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 0
阶段 0 还有 1 条待确认：
  - conventions.naming  命名规范 v1：代码标识用英文、中文作显示名；设计变量路径「类别.用途.变体.状态」；各平台名字转换；色阶、语义用途词与字重名称表。（见 docs/conventions/naming.md）
阶段 0 有 2 条代为决定、待设计负责人追认：
  - rules.snap  取舍规则：颜色色差 < 2 且透明度一致时自动归并；间距、控件尺寸、圆角、行高相差 ≤ 1px 自动归并；…（见 tools/figma/snap-rules.json）
  - rules.lintExemptions  写死数值检查的豁免清单：允许百分比、0、auto 等关键字，以及 flex、order、aspectRatio 等无单位属性；…（见 tools/token-lint/exemptions.json）
undefined
/Users/liujiayuan/App/ddmc-ds/tools/governance:
[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL] Command failed with exit code 1: tsx src/cli.ts check --phase 0
[ELIFECYCLE] Command failed with exit code 1.
```

**exit code：1（符合预期）**。真正待确认的只有命名规范 v1 一项（未代为决定，见 §4）；`rules.snap`/`rules.lintExemptions` 是本任务（Task 8）代为决定的，等设计负责人追认或推翻。

**`--phase 1`** 摘录：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 1
阶段 1 还有 3 条待确认：
  - conventions.namingRevision  命名规范 dimension 修订：阶段 1 对命名规范 v1…与总体方案 §4.1 的示例不一致，需要设计负责人与 conventions.naming 一并确认。（见 docs/conventions/naming.md）
  - rules.figmaWriteback  Figma 回写插件验证：回写文件…只能由设计负责人在 Figma 桌面端操作；…（见 docs/guides/figma-writeback.md）
  - tokens.provisional  暂定设计变量：…当前 packages/tokens 共 512 个设计变量标记为 provisional: true。…该标记留待设计负责人本人确认后再清除，本阶段不清除；…（见 packages/tokens/dist/tokens.json）
undefined
/Users/liujiayuan/App/ddmc-ds/tools/governance:
[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL] Command failed with exit code 1: tsx src/cli.ts check --phase 1
[ELIFECYCLE] Command failed with exit code 1.
```

**exit code：1（符合预期）**。阶段 1 没有 `governance/decisions/phase-1.json`（没有任何代为决定），这 3 条从阶段 1 完成起就是真正未决的待确认项，本任务未触碰（详见阶段 1 验收记录 `reports/2026-09-25-phase1-acceptance.md` 末尾）。`tokens.provisional` 的「512 个」是排除 `app` 级别（7 个）后的当前设计变量总数（519−7＝512，与 §3「设计变量数量」一致），底层数据变化后这条固定项的内容摘要会跟着变，本次重新运行没有出现"摘要漂移"提示，说明它与当前 `packages/tokens/dist/tokens.json` 的真实状态一致，不需要重新 `seed`。

**`--phase 2`** 摘录：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 2
阶段 2 还有 10 条待确认：
  - conventions.modes  模式结构确认：…（见 packages/tokens/README.md）
  - rules.deprecationFlow  弃用流程确认：…（见 packages/tokens/README.md）
  - rules.figmaCompare  Figma 变量核对的实际核对：…（见 docs/guides/figma-writeback.md）
  - rules.phase2Exceptions  例外清单确认：final-fix-C（C7）按 Track B 修复适配器后重跑的普查核对过一遍…现存 5 组例外（跨 17 个取值、共 33 次出现）：…（见 governance/evidence/phase-2-exceptions.md）
  - scale.color  候选色板：12 个候选色，低频 31 个；候选覆盖率 85.9%（见 governance/census/2026-09-26-proxy-5/report.html#color）
  - scale.radius  候选圆角阶梯：候选：1.69/2/3/4/6/8/9/12/14/100；以 3 为基数覆盖 64.0%；候选覆盖率 95.5%（见 governance/census/2026-09-26-proxy-5/report.html#radius）
  - scale.size.strokeWeight  候选描边宽度阶梯：候选：0.5/0.6/1；候选覆盖率 94.0%（见 governance/census/2026-09-26-proxy-5/report.html#size-strokeWeight）
  - scale.spacing  候选间距阶梯：候选：1/1.5/2/2.5/3/3.5/4/5/6/8/9/10/11/12/14/15/16/18/24；以 3 为基数覆盖 75.0%；候选覆盖率 99.2%（见 governance/census/2026-09-26-proxy-5/report.html#spacing）
  - scale.textStyles  候选文字样式：22 个组合；字号 9/10/11/12/13/14/16/20/24；字重 400/500/600/700；行高 auto/8/10/11/12/14/16/18/22；候选覆盖率 81.5%（见 governance/census/2026-09-26-proxy-5/report.html#typography）
  - tokens.yellow50Placeholder  color.yellow.50 是推算值，不是普查取样，等待设计负责人核对：…（见 packages/tokens/src/primitive/color.json）
阶段 2 有 20 条代为决定、待设计负责人追认：
  - exception.typography-auto-line-height  文字样式行高为 auto 的取值登记为例外：…（见 governance/evidence/phase-2-exceptions.md#typography-auto-line-height）
  - exception.radius-full-round  归并到 radius.full：有限数值实现全圆角：…（见 governance/evidence/phase-2-exceptions.md#radius-full-round）
  - exception.spacing-space-between-artifact  227px 间距是 Figma 自动布局 space-between 的派生值：…（见 governance/evidence/phase-2-exceptions.md#spacing-space-between-artifact）
  - exception.opacity-binary-visibility  透明度 0 是二元可见性开关，非需要标准化的取值：…（见 governance/evidence/phase-2-exceptions.md#opacity-binary-visibility）
  - exception.soul-recipe-illustration-colors  灵魂菜谱食材插画色登记为例外：…（见 governance/evidence/phase-2-exceptions.md#soul-recipe-illustration-colors）
  - exception.snap-frenzy-price-tag-bg-to-red-50  归并到 color.red.50：ΔE2000=2.19，略高于自动归并阈值：…（见 governance/evidence/phase-2-exceptions.md#snap-frenzy-price-tag-bg-to-red-50）
  - scale.color  候选色板：13 个候选色，低频 29 个；候选覆盖率 86.1%（见 governance/census/2026-09-26-proxy/report.html#color）
  - scale.gradient  候选渐变：0 个候选，低频 29 个；候选覆盖率 0.0%（见 governance/census/2026-09-26-proxy/report.html#gradient）
  - scale.opacity  候选图层透明度阶梯：候选：无；候选覆盖率 0.0%（见 governance/census/2026-09-26-proxy/report.html#opacity）
  - scale.radius  候选圆角阶梯：候选：1.69/2/3/4/6/8/9/12/14/100；以 2 为基数覆盖 65.0%；候选覆盖率 95.1%（见 governance/census/2026-09-26-proxy/report.html#radius）
  - scale.shadow  候选阴影：0 个候选，低频 4 个；候选覆盖率 0.0%（见 governance/census/2026-09-26-proxy/report.html#shadow）
  - scale.size.strokeWeight  候选描边宽度阶梯：候选：0.5/1；候选覆盖率 95.7%（见 governance/census/2026-09-26-proxy/report.html#size-strokeWeight）
  - scale.spacing  候选间距阶梯：…以 3 为基数覆盖 74.0%；候选覆盖率 99.1%（见 governance/census/2026-09-26-proxy/report.html#spacing）
  - scale.textStyles  候选文字样式：28 个组合；…候选覆盖率 72.7%（见 governance/census/2026-09-26-proxy/report.html#typography）
  - exception.approximate-or-missing-font-family  近似或缺失字族替换，归并到已有组件变量：…（见 governance/evidence/phase-2-exceptions.md#approximate-or-missing-font-family）
  - exception.component-scoped-values-outside-category-matching  组件专有取值已有对应变量，但覆盖率工具的类别比对规则不含组件层：…（见 governance/evidence/phase-2-exceptions.md#component-scoped-values-outside-category-matching）
  - exception.fzcuyuan-decorative-one-off-font  FZCuYuan 手写体，商品卡片图片角标一次性装饰字体：…（见 governance/evidence/phase-2-exceptions.md#fzcuyuan-decorative-one-off-font）
  - exception.insufficient-attribution-evidence  出处证据不足，暂不新增变量：…（见 governance/evidence/phase-2-exceptions.md#insufficient-attribution-evidence）
  - exception.menu-triangle-border-css-hack  Menu 三角箭头的 CSS border 三角形技巧，不是描边设计取值：…（见 governance/evidence/phase-2-exceptions.md#menu-triangle-border-css-hack）
  - exception.review-area-rate-label-tracking-glyph  评价区好评率标签单字符异常字距，Figma 导出的单字符怪异现象：…（见 governance/evidence/phase-2-exceptions.md#review-area-rate-label-tracking-glyph）
undefined
/Users/liujiayuan/App/ddmc-ds/tools/governance:
[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL] Command failed with exit code 1: tsx src/cli.ts check --phase 2
[ELIFECYCLE] Command failed with exit code 1.
```

**exit code：1（符合预期）**。每一条摘要都因为过长被中间省略为「…」，完整文案见 `governance/pending/phase-2.json`、`governance/decisions/phase-2.json`；12 条例外的中文证据见 `governance/evidence/phase-2-exceptions.md`（final-fix C 把 `ref` 从未提交的临时文档改指向了这里，上面摘录已按当前真实的 `ref` 字段更新，不再是 Task 8 时指向 `.superpowers/sdd/.../task-5*.md` 的旧链接——那些文件从来不在 git 里，链接从写下起就没法解析，见 §4「产出一览」）。命令输出末尾的 `undefined` 与 `[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]`/`[ELIFECYCLE]` 三行是 pnpm 11.7 本身在**根级脚本**（`package.json` 的 `governance` 别名）代理执行的子命令以非零码退出时打印的固定提示，不是治理工具的输出——三个阶段都有这三行，是 pnpm 版本本身的固定行为，与本次改动无关。

**发现但未修复的问题（本任务范围是文档，不改代码，如实记录）**：`rules.phase2Exceptions` 这条固定项的正文（`tools/governance/src/seeds-phase2.ts` 里硬编码的字符串，没有 `digest` 字段）是 final-fix C 写的，当时准确——那时候确实"现存 5 组例外"；final-fix D 之后又新登记了 6 条例外（见上面"20 条代为决定"表格第三行），但这条固定项的文字从来没有跟着改，现在读到的仍然是"现存 5 组例外"，少了后面新增的 6 条。因为它没有 `digest`，`detectSeedDrift` 的漂移检测覆盖不到这类纯文字的固定项（只能检测像 `tokens.provisional` 那样按数据动态算出摘要的固定项），所以 `check` 不会对这条内容变旧发出提示，需要人工留意——final-fix C 自己的报告里已经预告过这个机制缺口（"该条目也可能存在类似的计数漂移…是本次机制没有覆盖到的一类漂移"）。设计负责人复核这一项时，应该按上面 §1.8"20 条代为决定"表格里实际列出的 12 条例外来核对，而不是按这条固定项文字里的"5 组"。

**10 条真正待确认（`open`）**：

| 类别 | id | 等待设计负责人做什么 |
|---|---|---|
| 阶段 2 固定项 | `rules.phase2Exceptions` | 复核当前 12 条例外决定（6 条阶段 2 早前的，含 1 条已被 final-fix C 自己推翻的；6 条 final-fix D 新增的）是否符合设计意图 |
| 阶段 2 固定项 | `rules.deprecationFlow` | 确认弃用流程机制（本阶段未实际弃用任何变量，机制先就位） |
| 阶段 2 固定项 | `conventions.modes` | 确认模式结构（本阶段只有浅色，机制先就位） |
| 阶段 2 固定项 | `rules.figmaCompare` | 从 Figma 导出真实变量，交工程侧跑 `pnpm tokens:compare-figma` 实际核对一次 |
| 候选阶梯（重新提请确认） | `scale.color`、`scale.radius`、`scale.size.strokeWeight`、`scale.spacing`、`scale.textStyles`（5 条） | final-fix Track B–D2 用修复后的普查适配器重跑过 `pnpm census proxy`（本任务未再重跑，见 §1.1），新算出的候选统计与 Task 8 当时"代为决定"依据的旧统计不完全一致，治理工具按"内容摘要变了"的规则把这 5 条自动重新放回待确认列表——这是每次重跑代理普查的例行副作用（`scale.gradient`/`scale.opacity`/`scale.shadow` 三条没有重新出现，是因为它们的候选阶梯本来就是空的，重跑后内容没变）。设计负责人可以按 `governance/census/2026-09-26-proxy-5/` 的新统计重新确认，也可以维持下面"代为决定、待追认"里那条旧决定不变（旧决定引用的 `governance/census/2026-09-26-proxy/` 目录仍然保留在仓库里，见 §1.1、E4） |
| 占位值 | `tokens.yellow50Placeholder` | 核对推算出的 `color.yellow.50`（`#FFF9E5`）是否符合设计意图，或直接给出真实取值 |

**20 条代为决定、待设计负责人追认（`delegatedAwaitingRatification`）**：

| 类别 | id | 说明 |
|---|---|---|
| 候选阶梯（阶段 2 早前的决定，8 条） | `scale.color`/`scale.gradient`/`scale.opacity`/`scale.radius`/`scale.shadow`/`scale.size.strokeWeight`/`scale.spacing`/`scale.textStyles` | `ref` 都还指向最早的 `governance/census/2026-09-26-proxy/` 目录；其中 5 条同时也出现在上表"真正待确认"里——是同一个决策位的两个不同版本同时可见（pending 里是重跑后的新统计，这里是当时那条旧决定），设计负责人只需要对着新证据做**一次** `resolve`，旧的这条会继续留在决策历史里，不会被删除 |
| 例外（阶段 2 早前的决定，6 条） | `exception.typography-auto-line-height`、`exception.radius-full-round`、`exception.spacing-space-between-artifact`、`exception.opacity-binary-visibility`、`exception.soul-recipe-illustration-colors`、`exception.snap-frenzy-price-tag-bg-to-red-50` | `exception.soul-recipe-illustration-colors` 的最新状态其实已经是 `rejected`——final-fix C 自己重新核对后发现这 4 个取值是界面 UI 颜色、不是插画画面颜色，判断有误，已经推翻并改登记为 `soul-recipe.*` 组件变量（final-fix D 落地）；但 `check` 的这一行只打印 `id`/标题/摘要，不打印最新的 `status`，摘要文字仍是**推翻前**「登记为例外，不纳入色板」的措辞——要看到"已经被推翻、推翻理由是什么"，需要另外打开 `governance/decisions/phase-2.json` 看这个 id 最后一条记录的 `note`，或看 `governance/evidence/phase-2-exceptions.md` 里对应小节的"已推翻"说明（这是 `check` 输出的一个已知局限，本任务按范围要求未改代码，如实记录在这里和 §6） |
| 例外（final-fix D 新增，6 条） | `exception.approximate-or-missing-font-family`、`exception.component-scoped-values-outside-category-matching`、`exception.fzcuyuan-decorative-one-off-font`、`exception.insufficient-attribution-evidence`、`exception.menu-triangle-border-css-hack`、`exception.review-area-rate-label-tracking-glyph` | 均有 `governance/evidence/phase-2-exceptions.md` 对应小节 |

设计负责人如何用 `pnpm governance resolve` 追认或推翻上面两类条目、`check` 的这套分类具体是什么意思，见 §6。

## 2. 阶段方案 §1 验收项逐条对照

阶段方案 `2026-09-26-phase2-tokens-design.md` §1 列了 5 条验收标准，其中第 5 条就是上面的命令验收，其余 4 条对照如下：

1. **普查取值 ≥95% 落到设计变量上，或属于已登记例外**——见 1.2，代理普查口径下 99.67%（命令行显示为「99.7%」，1813/1819 次），达标；真实 REST 普查到位后需重算（§0）。
2. **总体方案 §4.3 的十个类别都有设计变量，每个变量有中文名与说明**——十个类别（颜色、文字、间距、尺寸、圆角、阴影、透明度、层级、动效、版式）在当前 `packages/tokens/dist/tokens.json` 里对应的顶层路径段 `color`（109 个）、`font`+`text`（41+38 个）、`space`（37 个）、`size`+`dimension`（34+28 个）、`radius`（29 个）、`shadow`（4 个）、`opacity`（3 个）、`z`（6 个）、`motion`（6 个）、`layout`（4 个）均非空；抽查 `dimension.9`：这个清单文件（`@ddmc-ds/tokens/manifest` 读出来的扁平结构）里它直接带 `label`（`"像素·9"`）与 `description`（"间距/尺寸/圆角共用的像素阶梯，取值 9px；供 space.9/size.9/radius.9 三个语义别名引用"）两个字段——**final-fix E 更正**：Task 8 当时写的 `$extensions["com.ddmc"].label` 这个路径不对，`dist/tokens.json` 从来不是那种嵌套 DTCG 结构；带 `$extensions["com.ddmc"].label`/`$description` 嵌套结构的是 Figma 回写文件 `dist/figma/{primitive,semantic,component}.json`（`dimension.9` 在 `primitive.json` 里能查到同样内容）。另外这条说明本身（连同其它 191 个变量的说明）是 final-fix Track A（A2）才补上的——Task 8 写这条验收结论时，`dimension.9` 等 192 个变量其实还没有 `description`（`pnpm tokens:build` 会直接报错），这条验收项当时的表述并不成立，A2 之后才是真的。
3. **提供「Figma 变量与代码一致」的核对工具；实际核对由设计负责人操作**——`pnpm tokens:compare-figma` 已实现并有测试覆盖（支持嵌套 DTCG／Tokens Studio 原生／扁平映射，见 §3「新增命令」），对应待确认项 `rules.figmaCompare`（见 1.8）留给设计负责人用真实 Figma 导出实际核对一次。
4. **文档站「设计变量」栏目覆盖全部类别，每个变量可查到使用它的组件/楼层与普查证据**——`pnpm docs:build` 通过（见 1.7）；栏目内容由 Task 7 及其修复轮完成：11 个类别页 + 组件值页（按组件分组，未迁移组件标注阶段）+ 普查与覆盖页 + 全量搜索，Task 8 验收时是 487 个非 `app` 级别变量、0 个「孤儿」（查不到出处或用途）；当前非 `app` 级别变量增至 512 个（519−7，见 §3），这个数字本任务只是按 §3 的口径重新算了一遍，「0 个孤儿」这个结论本身没有重新逐条核对（不在本任务范围内），细节见 `.superpowers/sdd/2026-09-26-phase2-tokens/task-7-report.md`、`task-7-fix1.md`。

## 3. 阶段 2 产出一览

**本阶段做了什么**（按包/工具）：

| 目录 | 包名 | 本阶段改动 |
|---|---|---|
| `packages/tokens` | `@ddmc-ds/tokens` | 按覆盖率补全十类设计变量（功能色浅底/描边、渐变角度色标、字间距、动效、安全区等）；新增弃用机制（`deprecated`/`replacedBy`）；语义颜色改按模式命名（`color.light.json`），构建支持追加模式文件；新增 `app` 级别（`docs.*`/`viewer.*`）；预注册 21 个未迁移组件的组件值（阶段 3 七个、阶段 4 十四个） |
| `tools/figma` | `@ddmc-ds/figma-tools` | 新增代理普查（`census proxy`，两个离线适配器：设计上下文、旧仓库源码）；新增覆盖率命令（`tokens:coverage`）；新增 Figma 变量核对工具（`tokens:compare-figma`，含复合类型清单） |
| `tools/token-lint` | `@ddmc-ds/token-lint` | 新增 `TL_APP`、`TL_VALUES`、`TL_DEPRECATED` 三条规则，配合 `app` 级别分层与弃用机制（**final-fix E 更正**：`TL_PRIMITIVE`——禁止直接引用原始值——不是本阶段新增的，它在阶段 0 就已经存在，commit `bbec070`「写死数值检查——Tailwind 任意值、颜色字面量、长度与样式数字、引用原始值」，早于阶段 1 启动的 commit `b3ffb4a`；Task 8 当时把它跟另外三条一起写进了"新增"，是不准确的） |
| `tools/governance` | `@ddmc-ds/governance` | 待确认项新增 `kind: 'exception'`（可带 `values`）；决策记录新增 `decidedBy`；`resolve` 命令新增 `--by` 选项（本任务，TDD）；新增 `SEEDS[2]`（`seeds-phase2.ts`，本任务） |
| `packages/tokens`（新增入口） | `@ddmc-ds/tokens/manifest` | 带校验的清单读取入口，替换 governance/page/文档站里重复的读取代码 |
| `apps/docs` | `@ddmc-ds/docs` | 设计变量栏目全量：11 个类别页、组件值页、普查与覆盖页、全量搜索、按路由懒加载 |
| `governance/` | — | `pending/phase-0.json`（本任务新建）、`pending/phase-2.json`、`decisions/phase-0.json`（本任务新建）、`decisions/phase-2.json`、`census/2026-09-26-proxy/`（代理普查产物，Task 8 时唯一一份；final-fix Track B/C/D/D2 陆续重跑，现有 `-proxy-3`、`-proxy-5` 两份新增目录，`-proxy-4` 已被 final-fix E 当无引用的中间目录清理，规则见 `census/proxy/README.md`、E4） |

**覆盖率变化**（代理普查口径，按出现次数；**final-fix E 更正**：「本次验收」列不再是 Task 8 当时的数字——final-fix Track A–D2 修好了普查适配器的多处漏记/误记，覆盖率随之刷新，见 §1.2）：

| 类别 | 阶段 2 开工时（真实测算，commit `6a3b16a`） | Task 8 验收时（1745/1750） | final-fix 后（1.2，1813/1819） |
|---|---|---|---|
| 总体 | 91.5%（1601/1750） | 99.7% | **99.67%** |
| 颜色 color | 86.5% | 100.0% | 100.0% |
| 渐变 gradient | 25.7% | 100.0% | **85.4%**（41 次分母含 6 次跳过未解析，见 §1.2） |
| 文字 typography | 77.5% | 100.0% | 100.0% |
| 间距 spacing | 99.4% | 99.6% | 100.0% |
| 圆角 radius | 92.9% | 100.0% | 100.0% |
| 描边宽度 stroke | 100.0% | 100.0% | 100.0% |
| 阴影 shadow | 0.0% | 100.0% | 100.0% |
| 透明度 opacity | 25.0% | 75.0% | **100.0%**（评价区遮罩 0.3 已归并为 `review-area.star-empty-opacity` 组件值，见 §1.8 例外 `exception.component-scoped-values-outside-category-matching`） |

**设计变量数量**：阶段 1 完成时（commit `ffc882a`，即阶段 2 开工前）`packages/tokens/dist/tokens.json` 共 **394** 个设计变量（全部标记 `provisional: true`）；Task 8 验收时共 **494** 个；final-fix Track A–D2 后（本次重新统计）共 **519** 个（比 Task 8 时再净增 25 个，主要是 D2「灵魂菜谱」4 个 UI 颜色、D3 补的语义/组件层变量、A2 之外没有再新建整类变量），按层级分：语义 213、组件层 164、原始值 135、`app` 级别 7；全部仍标记 `provisional: true`（519/519，阶段方案 §7 的决定：代理普查不能替代设计负责人确认，本阶段不清除该标记），其中 0 个标记 `deprecated`（未实际弃用任何变量，机制已就位）。

**新增命令**（详见根 `README.md`「常用命令」）：`pnpm census proxy`、`pnpm tokens:coverage`、`pnpm tokens:migrate`、`pnpm tokens:compare-figma`；治理命令 `pnpm governance resolve` 新增 `--by` 选项，用于标注决定人（`设计负责人` 或 `主会话（代为决定）`）。

## 4. 阶段 2 决定汇总（主会话代为决定，本任务新增部分）

以下是**本任务（Task 8）新做的代为决定**，均已写入 `governance/decisions/phase-0.json`、`governance/decisions/phase-2.json`，`decidedBy` 字段为 `主会话（代为决定）`，设计负责人可用 `pnpm governance resolve <id> --status rejected --note <理由>` 逐条推翻（推翻后需要设计负责人给出真实取值或调整规则）。授权依据同下方 §5：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。

### 4.1 阶段 0 Task 14（与设计变量有关的评审项）

| id | 决定 | 依据（摘要，完整文案见 `governance/decisions/phase-0.json`） |
|---|---|---|
| `rules.snap` | accepted | 用这套取舍规则跑代理普查，最终覆盖率 99.7%；八个类别里六个 100%、间距 99.6%，只有透明度因取值太少（4 次）未能自动聚类；唯一一处 ΔE2000=2.19 的归并已判断为取样精度差异，登记为例外，规则阈值本身未见误判 |
| `rules.lintExemptions` | accepted | 阶段 2 Task 4 已按这份豁免清单实际跑通 `pnpm lint:tokens`（新增 `TL_APP`/`TL_VALUES`，`TL_DEPRECATED` 随后由 Task 4b 新增；`TL_PRIMITIVE` 阶段 0 就有，见 §3 的更正），豁免范围都对应真实用途，本阶段新增/迁移的代码未发现需要新增豁免或收紧的场景 |
| `conventions.naming`（命名规范 v1） | **未代为决定** | 仍待设计负责人：它是通用命名规范，不是设计变量专属评审项，本任务按范围要求不碰 |
| 候选组件清单 | **未代为决定** | 阶段方案 §7 明确留给阶段 3，且阶段 0 的真实普查（Task 13）尚未产出候选组件数据 |

### 4.2 阶段 2 候选阶梯（`governance/pending/phase-2.json` 里普查生成的 `scale.*`）

| id | 决定 | 依据（摘要，完整文案见 `governance/decisions/phase-2.json`） |
|---|---|---|
| `scale.color` | accepted | 候选覆盖率 86.1%→最终 100%（231 精确 + 16 归并 + 5 例外／252）；候选色已落地为原始色板/语义色阶，低频色按例外处理 |
| `scale.gradient` | accepted | 候选阶梯为空（29 个低频取值均未达最低候选出现次数 3）→最终 100%（35/35 精确命中）；渐变按方案 §4.1 逐个登记，不需要通用阶梯 |
| `scale.opacity` | **modified** | 候选阶梯为空（仅 4 次取值）→最终 75%（3/4，1 次未覆盖：评价区遮罩 0.3）；不创建通用阶梯，剩余缺口如实记录、留待下一批普查或设计负责人处理，不阻塞总体验收 |
| `scale.radius` | accepted | 候选覆盖率 95.1%→最终 100%（155 精确 + 15 归并 + 13 例外／183）；候选阶梯并入 `dimension.*` 共用像素阶梯，100px 一档按已登记例外归并到 `radius.full`；候选值 1.69 按 ≤1px 归并规则就近落到 `radius.1-5`（1.5px，差 0.19px）——**final-fix E 更正**：`governance/decisions/phase-2.json` 里这条决定的 `note` 原来误写成"落到 `radius.2`"（2px，差 0.31px，比 1.5px 更远），已在 note 原地更正文字，`digest`（`eebc49cc33b2`）不变，最终覆盖率数字与判定本身没有错 |
| `scale.shadow` | accepted | 候选阶梯为空（仅 5 次取值）→最终 100%（5/5 精确命中），沿用现有 4 级阴影并按个案核对 |
| `scale.size.strokeWeight` | accepted | 候选覆盖率 95.7%→最终 100%（22 精确 + 1 归并／23），对应 `size.*` 下已有描边宽度变量，不新增档位 |
| `scale.spacing` | accepted | 候选覆盖率 99.1%→最终 99.6%（942 精确 + 26 归并 + 1 例外／973，剩余 4 次未覆盖如实记录）；候选阶梯并入 `dimension.*` 共用像素阶梯 |
| `scale.textStyles` | accepted | 候选覆盖率 72.7%→最终 100%（247 精确 + 3 归并 + 25 例外／275）；候选组合已落地为文字样式变量，低频组合按 P2-R6 分类规则处理 |
| 7 条 `exception.*`（沿用阶段 2 早前的决定） | 不变 | 这些例外的决定已经存在（`governance/decisions/phase-2.json`，均标 `主会话（代为决定）`），本任务未重新决定，避免产生重复的决策记录 |
| `tokens.yellow50Placeholder` | **保留待确认** | 占位取值需要设计负责人核对是否符合设计意图，不代为决定 |

## 5. 阶段 2 决定汇总（逐字引用控制会话提供的版本）

> 以下内容逐字复制自 `.superpowers/sdd/2026-09-26-phase2-tokens/phase2-decisions-zh-v2.md`（final-fix E 按 controller notes 替换的版本，取代原先引用的 `phase2-decisions-zh.md`——v2 补充了 final-fix Track A–D2 期间新做的、影响判断依据的决定，如 P2-R8/P2-R9、`resolve`/`check` 的追认与推翻机制、例外集合的更正等），供设计负责人查阅、按需推翻。§4 是本任务（Task 8）新增的代为决定，不在这份文件里，已在上面单独列出。

<!-- 逐字引用开始 -->

## 阶段 2 决定汇总（主会话代为决定，可集中推翻）

授权依据：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。每条写明决定、理由、推翻代价。

| 编号 | 决定 | 理由 | 如果推翻的代价 |
|---|---|---|---|
| 方案 | 令牌未到位期间改用离线「代理普查」：24 份 Figma 设计上下文（2026-09-23 取得）+ 旧仓库 ddds 组件与楼层源码；令牌到位后用 `pnpm census run` 重跑、`pnpm tokens:coverage` 重算 | 比空等更能推进；两份资料都直接来自 Figma | 覆盖面偏商详与业务组件；REST 普查后覆盖率可能下降，差额进入下一批待确认 |
| 方案 | 节点宽高不计入覆盖率 | 节点宽高多是布局结果，不是设计变量取值 | 尺寸类遗漏靠组件迁移时发现 |
| 方案 | 阶梯调整走「弃用 + 替代 + 迁移命令」，不直接改名 | 保持像素命名，同时让调整可控 | 弃用变量保留一个阶段 |
| 方案 | 文档站/查看器变量移到独立的 `app` 级别，不进 Figma 回写、暂定清单与覆盖率 | 它们是应用界面的取值，不是设计系统的取值 | 无 |
| 方案 | 语义颜色按模式组织（`color.light.json`），本阶段只有浅色 | 总体方案要求结构上支持多套模式 | 一次文件改名 |
| 方案 | 代理普查不清除「暂定」标记；普查证据由文档站从覆盖率报告读取展示，不写进设计变量清单 | 代理普查不能替代设计负责人确认；设计变量构建不依赖普查产物 | 无 |
| P2-R1 | Task 4 拆成两次依次派发（4a：`app` 级别、清单读取入口、字族变量命名、构建修复；4b：弃用、`TL_VALUES`、模式结构） | 7 项改动跨 5 个包，一次派发负担过重 | 多一轮评审 |
| P2-R2 | 覆盖率计算提前排除 `app` 级别、已弃用变量与原始值 | 避免 Task 4 之后返工 | 无 |
| P2-R3 | 实现与评审默认 sonnet，最终评审 opus | 设计负责人的额度要求 | 个别任务多一轮修复 |
| P2-R4 | 覆盖率里「渐变」「描边宽度」单独成类；描边宽度按 `size.*` 尺寸变量比对 | 渐变是本阶段要重点补的缺口，单列才看得见；描边宽度是设计取值 | 多两个类别 |
| P2-R6 | 未覆盖取值的归类规则：①两个以上组件用到或有明确用途 → 语义值；②只有一个尚未迁移的 ddds 组件用到 → 以该组件未来的英文名预先登记组件值（说明里写阶段 3/4）；③装饰性、一次性取值 → 例外；④与已有变量只差一点、属于 Figma 不严谨 → 例外「归并到某变量」；普查适配器的 bug 产物一律修适配器，不登记为例外 | 在不虚构平行阶梯的前提下把覆盖率做到 ≥ 95% | 阶段 3/4 迁移这些组件时，预先登记的组件值可能需要改名 |
| P2-R7 | 文档站里除 `app` 级别外的每个设计变量都能查到：原始值阶梯在相应类别页单列「原始值」，新增「组件值」页（按组件分组，未迁移组件标注阶段），搜索覆盖所有级别 | 阶段验收「每个变量可查到」 | 文档站页面更长 |
| P2-R8 | 最终评审后的修复分 5 条跑道依次执行（设计变量 → 普查适配器 → 覆盖率与治理 → 设计变量补充与文档站 → 文档与验收），整轮结束后做一次统一复核 | 修复项跨多个包且有先后依赖（适配器修正后才能清理例外） | 多几轮评审 |
| P2-R9 | 覆盖率的「归属」规则：优先角色匹配的语义值（文字/填充/描边），组件值只能归属到它自己的组件（按 `census/proxy/config.json` 的 `componentMap` 判定），所有等值候选都列出；覆盖率总数必须同时给出分层明细（语义值 / 阶段 1 组件值 / 阶段 2 新登记组件值 / 例外）与「不计阶段 2 新登记组件值」的数字 | 不披露构成的高覆盖率会误导；组件值不应替别的组件「覆盖」取值 | 报告里的数字比之前低 |
| — | 覆盖率比对补上字族（普查里未知字族视为通配）、字间距（±0.01）两项，描边宽度按取舍规则精确比对 | 之前三者被忽略，产生假匹配 | 覆盖率下降 |
| — | 普查排除 ddds 的 `_draft` 楼层与 iOS mockup 组件（状态栏、横条、键盘）；两个适配器补齐文字上下文继承、按边描边、行内边框、间距、`as const` 样式对象等 | 这些不是产品界面的设计取值；适配器漏记与误记会让普查失真 | 无 |
| — | 例外清理：删除「0 号字」与三处自动行高的适配器产物；「灵魂菜谱插画色」其实是标签与文字颜色，改登记为 `soul-recipe.*` 组件值；例外的证据改为提交在 `governance/evidence/phase-2-exceptions.md` | 例外只能记录真正的设计例外，证据必须能在仓库里查到 | 无 |
| — | 治理流程：`resolve` 可以追认或推翻「代为决定」的条目；各处只认每个条目的最新决定；`check` 把「代为决定、待设计负责人追认」与真正未决的项分开列出 | 设计负责人需要可用的推翻路径，推翻后必须生效 | 无 |
| — | 模式（深浅色）按层级联：深色覆盖语义值后，引用它的别名与组件值一起切换 | 否则深色模式只改了一半 | 无 |
| — | 每个非 app 设计变量都必须有中文说明，构建时检查 | 阶段方案 §1 验收要求 | 无 |
| — | 迁移命令按完整类名匹配，不再误改共享前缀的类名（如 `rounded-1-5`） | 之前会损坏阶梯改名时的代码 | 无 |
| — | 回写 Figma 时，渐变色标位置超出 0–1 的按规范截断（CSS 保持原值），三个「单色渐变」改为颜色变量 | DTCG 规范要求色标位置在 0–1 | 无 |
| — | 普查只采用 133 份资料中真正的 24 份设计上下文，其余是同一会话早先保存的其他子代理输出，按数据对待 | 资料目录是本会话的临时目录，混有无关文件 | 无 |
| — | 行内样式里无单位的 `lineHeight` 按字号倍数换算；负外边距不计入间距；ddds 源码里的 `linear-gradient(...)` 字面量计入渐变 | 保证普查取值与设计取值同义 | 无 |
| — | 两个普查适配器都补上字重工具类与祖先字重继承，删掉此前为掩盖这个 bug 登记的例外与组件值 | 适配器 bug 不应以例外形式留在治理记录里 | 无 |
| — | 例外以 `governance/decisions/phase-2.json` 中的最新决定为准（最终修复轮清理后的清单见验收记录与证据文件） | 均为装饰性、一次性或 Figma 导出特性 | 设计负责人可逐条推翻，推翻的取值转为设计变量 |
| — | 预先登记 21 个尚未迁移组件的组件值（阶段 3 七个、阶段 4 十四个），均有普查证据 | 迁移时直接使用，不再临时取值 | 迁移时可能改名 |
| — | `color.yellow.50` 是推算的占位原始色（无 Figma 取样），供「警示」浅底使用，已列入待确认项 | 功能色需要成套的浅底与描边 | 设计负责人给出真实取值后替换 |
| — | 文字样式支持字间距 `letterSpacing` | 普查里有字间距取值 | 无 |
| — | 新增动效（时长 100/200/250ms，缓动三种）、下拉菜单层级、按压透明度、成功/警示/信息的浅底与描边 | 总体方案 §4.3 的类别要求 | 取值随普查复核调整 |
| — | `tokens:compare-figma` 支持多文件、集合名外层、Tokens Studio 原生格式，数值与 `rgba()` 归一化；相对路径按执行命令的目录解析 | 真实插件导出的常见形态 | 无 |
| — | 本机 `~/Library/Fonts/` 装有同名系统字体 DdmcSans：价格字体测试改用「探针字体」验证 `@font-face`；阶段 1 验收记录中「截图工具限制」的说法已更正 | 同名系统字体让按名字测字体的方法失效 | 无 |

<!-- 逐字引用结束 -->

## 6. 待设计负责人处理的事项汇总

### 6.1 怎么用 `check`/`resolve`（final-fix E 补充，E3）

`pnpm governance check --phase <0|1|2>` 现在会把结果分成三种，退出码非零只代表"这三种里至少有一种不是空的"，不代表出了错：

1. **真正待确认**（`open`）——这个 id 从来没有过任何决定。
2. **代为决定、待您追认或推翻**（`delegatedAwaitingRatification`）——已经有一条 `decidedBy: "主会话（代为决定）"` 的决定，等您本人确认。**即使这条决定后来又被主会话自己修改/推翻过**（比如下面 `exception.soul-recipe-illustration-colors` 那种情况），只要最新一条仍然是"主会话（代为决定）"而不是"设计负责人"，它就还会出现在这一类里——这条会在您做出一次您自己的决定之前一直显示。
3. **提示"内容已经漂移"**——阶段里某个固定项（比如阶段 1 的 `tokens.provisional`）依赖的底层数据（如设计变量总数）变了，但还没有人重新跑过 `pnpm governance seed --phase <N>`，需要先重新 `seed` 才能看到最新内容再确认。

处理任何一条（不管它属于上面第 1 类还是第 2 类，命令写法一样）：

```
pnpm governance resolve <id 或 id 前缀*> --status accepted|rejected|modified [--note "说明"] [--by 设计负责人]
```

- 驳回（`rejected`）或修改（`modified`）必须带 `--note` 说明理由；批准（`accepted`）可以不写。
- 即使这个 id 已经不在"真正待确认"列表里（比如已经被主会话代为决定过），只要它最新一条决定是"主会话（代为决定）"，同一条 `resolve` 命令仍然找得到它、可以追认或推翻——这条能力是 final-fix Track C 补上的，本次重新验证过仍然有效（governance 测试里有对应用例）；这条路径下如果不传 `--by`，落地的决定会自动记成"设计负责人"（因为这条能力本来就是给您追认/推翻代为决定用的）。
- 推翻或修改都是**新增**一条决定，不会改写/删除原来那条"主会话（代为决定）"的记录——历史决定永远保留在 `governance/decisions/phase-<N>.json` 里，各处只认每个 id 最新一条。

**已知局限（本任务未改代码，如实记录，供您使用时留意）**：`check` 打印第 2 类时，每一行只有 `id`、标题、摘要、出处（`ref`），**不会**告诉您这条决定当前的 `status` 是 `accepted` 还是 `rejected`/`modified`，摘要文字也是那条决定自己的原文，不会说"这条后来被改过"。举例：`exception.soul-recipe-illustration-colors` 现在最新一条记录其实是 `rejected`（final-fix C 自己发现判断有误，已经推翻，见 §1.8），但 `check --phase 2` 打印它时用的仍是**推翻前**的摘要文字（"登记为例外，不纳入色板"），单看这一行会以为它还是"接受"状态。要看到真实的最新状态，需要另外打开 `governance/decisions/phase-2.json` 找这个 id 最后一条记录，或者看 `governance/evidence/phase-2-exceptions.md` 里有没有"已推翻"字样的对应小节。

### 6.2 各阶段待处理事项

- **Figma 令牌**（阻塞阶段 0 Task 13 真实普查，进而阻塞本阶段所有覆盖率数字的最终确认）。
- **`pnpm governance check --phase 0`**（见 §1.8）：1 条真正待确认（`conventions.naming`，命名规范 v1）+ 2 条代为决定待追认（`rules.snap`、`rules.lintExemptions`）。
- **`pnpm governance check --phase 1`**（见 §1.8）：3 条真正待确认（`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`，阶段 1 遗留，本任务未触碰，没有代为决定的条目）。
- **`pnpm governance check --phase 2`**（见 §1.8）：**final-fix E 更正**——不是 Task 8 时的"12 条待确认分三类"，现在是 **10 条真正待确认 + 20 条代为决定待追认**（两类分开列，同一个 id 可能同时出现在两类里，见 §1.8 的两张表）；其中 5 条候选阶梯（`scale.color`/`scale.radius`/`scale.size.strokeWeight`/`scale.spacing`/`scale.textStyles`）是 final-fix Track B–D2 重跑代理普查后被自动重新提请确认的，不是新出现的问题，也不需要您重新决定除非您想用新证据代替旧证据。
