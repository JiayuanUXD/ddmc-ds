# 阶段 2 验收记录

> 日期：2026-09-26。依据：阶段方案 `docs/superpowers/specs/2026-09-26-phase2-tokens-design.md` §1「目标与验收」、§7「治理」；总体架构方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` §8「治理与变更流程」、§9「阶段路线与验收」阶段 2 一行。
> 范围：Task 1–8 全部完成后，在仓库根目录（`~/App/ddmc-ds`，分支 `main`）依次运行下面每条验收命令，原样贴出真实输出摘录（下文每条命令输出前都标注「摘录」二字），不做编造或美化。

## 0. 代理普查的范围局限（先说明）

**本阶段全部覆盖率数字都建立在「代理普查」而不是真实的 Figma REST 普查之上**——阶段 0 的 REST 普查（Task 13）依赖设计负责人的 Figma 个人访问令牌，令牌至今未到位。本阶段改用两个离线来源产出与 REST 普查同格式的数据：

1. **设计上下文**：2026-09-23 从 Figma 桌面 MCP 取得的 24 份真实设计上下文导出（`census/proxy/dc/`），以商详页下半部楼层与其中用到的业务组件、原子组件为主；
2. **旧仓库源码**：`~/App/ddds`（只读）的组件与楼层源码，这些组件当初就是按同一批设计上下文 1:1 还原实现的。

**取材范围偏商详与业务组件，不是全链路 54 屏的完整普查**；全链路页面里没有出现在这些楼层的取值不在本次覆盖范围内。设计负责人的 Figma 令牌到位后，应改用 REST 普查重新计算（`pnpm census run`，`pnpm tokens:coverage` 命令本身不变），届时覆盖率可能下降，差额会作为新的一批待确认项进入治理流程。下文出现的「99.7%」「≥95%」等数字，指的都是**代理普查口径**下的覆盖率，不是最终结论。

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

核对后发现新目录 `2026-09-26-proxy-2/` 除生成时间外与既有的 `2026-09-26-proxy/` 逐字节相同（`diff` 两边的 `report.md`、`values.json` 排除时间戳行后无差异），不带来任何新证据，为避免仓库里出现两份内容相同的普查目录，已删除这份重复目录；仓库里保留的仍是 `governance/census/2026-09-26-proxy/`，本任务引用的普查证据都指向这个目录。

### 1.2 `pnpm tokens:coverage` — 设计变量覆盖率（验收目标 ≥95%）

摘录：

```
$ pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts coverage
覆盖率报告已写入：/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy/coverage.json、/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy/coverage.md

覆盖率计算完成：/Users/liujiayuan/App/ddmc-ds/governance/census/2026-09-26-proxy
  总体覆盖率 99.7%（1745/1750 次）
  color：100.0%（252/252 次）
  gradient：100.0%（35/35 次）
  typography：100.0%（275/275 次）
  spacing：99.6%（969/973 次）
  radius：100.0%（183/183 次）
  stroke：100.0%（23/23 次）
  shadow：100.0%（5/5 次）
  opacity：75.0%（3/4 次）
  blur：100.0%（0/0 次）
```

**exit code：0**。总体 99.7% ≥ 95%，达标。唯一低于 95% 的单类目是「透明度」（75%，1 次未覆盖：`src/blocks/评价区/index.tsx` 第 106 行的遮罩 `opacity: 0.3`），阶段方案 §1 的验收指标是按出现次数计的**总体**覆盖率，不要求每个类目单独达标；这一个类目的缺口已在 §4「代为决定」的 `scale.opacity` 决定里如实记录，留给下一批普查或设计负责人处理。

### 1.3 `pnpm test && pnpm typecheck` — 全部通过

两条命令分别单独运行（便于各自记录完整摘录；结果等价于用 `&&` 连接——两条都以 0 退出）。

**`pnpm test`**（`pnpm -r run test`）摘录（按包整理）：

```
Scope: 11 of 12 workspace projects
packages/tokens test:    Test Files  4 passed (4)   /  Tests   78 passed (78)
tools/governance test:   Test Files  4 passed (4)   /  Tests   44 passed (44)
tools/token-lint test:   Test Files  5 passed (5)   /  Tests   84 passed (84)
packages/ui test:        Test Files 17 passed (17)  /  Tests  259 passed (259)
tools/figma test:        Test Files 21 passed (21)  /  Tests  281 passed (281)
packages/biz test:       Test Files  4 passed (4)   /  Tests   77 passed (77)
packages/blocks test:    Test Files  7 passed (7)   /  Tests  127 passed (127)
tools/structure test:    Test Files  2 passed (2)   /  Tests  393 passed (393)
packages/page test:      Test Files 12 passed (12)  /  Tests  214 passed (214)
apps/export test:        Test Files  6 passed (6)   /  Tests   48 passed (48)
apps/docs test:          Test Files 11 passed (11)  /  Tests   63 passed (63)
```

合计 **11 个有测试脚本的工作区包、93 个测试文件、1668 个用例，全部通过**（阶段 1 完成时是 11 个包、78 个文件、1338 个用例；本阶段新增/调整的用例主要来自 `tools/governance`（`--by` 选项与 `SEEDS[2]`，30→44）、`tools/figma`（代理普查适配器、覆盖率、`compare-figma`，136→281）、`packages/tokens`（弃用、模式、字族命名，26→78）与 `apps/docs`（设计变量栏目全量，11→63）；`tools/structure` 是阶段 1 末期新增的目录级检查包，本阶段用例从 355 增至 393）。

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

摘录：

```
$ pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts
检查了 202 个文件，没有发现写死的数值。
```

**exit code：0**（阶段 1 完成时是 126 个文件；本阶段新增的组件值文件、`app` 级别分层、代理普查产物等都在检查范围内，文件数增长符合预期，规则本身未新增豁免）。

### 1.5 `pnpm check:pages` — 零 `E_`

摘录：

```
$ pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts
检查了 1 个页面，没有发现问题。
```

**exit code：0**（当前 `content/pages/` 下仍只有 `product-detail` 一个页面配置，本阶段没有新增页面；页面引擎、契约与设计变量清单读取的改动——`@ddmc-ds/tokens/manifest`、`app` 级别分层——都没有引入回归）。

### 1.6 `pnpm export product-detail` — 打印体积，小于 2 MB

摘录：

```
$ pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts product-detail
✓ 1123 modules transformed.
✓ product-detail.html

预算检查：
  ✅ product-detail.html  692 KB / 2048 KB（余量 1356 KB）
     JS 583 KB · CSS 47 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个

✅ 导出完成：/Users/liujiayuan/App/ddmc-ds/dist-html
```

**exit code：0**（692 KB，远低于 2 MB 预算；阶段 1 完成时是 666 KB，增长约 26 KB，主要来自本阶段补齐的字间距、动效、渐变等设计变量生成的额外 CSS 变量/工具类，未出现异常膨胀。`dist-html/` 按仓库 `.gitignore` 不入库）。

### 1.7 `pnpm docs:build` — 成功

摘录：

```
$ pnpm --filter @ddmc-ds/docs build
✓ 2057 modules transformed.
dist/index.html                          0.51 kB │ gzip:   0.35 kB
dist/preview.html                        0.74 kB │ gzip:   0.39 kB
dist/assets/TokensPage-Bm8AQStg.css      3.46 kB │ gzip:   0.95 kB
dist/assets/docs-8R3FBkxR.css           44.85 kB │ gzip:  13.30 kB
dist/assets/manifest-B6UOia_r.js        75.14 kB │ gzip:  16.22 kB
dist/assets/message-CM7M2hRG.js        162.74 kB │ gzip:  58.14 kB
dist/assets/ComponentPage-FKLjtHeU.js  195.97 kB │ gzip:  62.67 kB
dist/assets/TokensPage-C_2YAovx.js     304.57 kB │ gzip:  57.41 kB
dist/assets/docs-jK1gVHIP.js           458.94 kB │ gzip: 133.24 kB
dist/assets/Pressable-Dh6WCiwx.js      692.66 kB │ gzip: 166.88 kB

(!) Some chunks are larger than 500 kB after minification. …
✓ built in 286ms
```

**exit code：0**。构建成功；`index.html`/`preview.html` 分离与按路由懒加载（阶段 1 遗留、Task 7 完成）生效：首屏入口 `docs-*.js` 约 459 KB（gzip 133 KB），设计变量页 `TokensPage`、组件页 `ComponentPage` 等各自单独分包按需加载；`Pressable-*.js`（693 KB）是多个路由共享的基础组件代码块，Vite 提示它超过 500 KB 建议再拆分，属性能优化建议、不是构建失败，阶段方案没有把文档站体积列入阶段 2 验收指标，留作后续优化项（与阶段 1 验收记录的说明一致）。

### 1.8 `pnpm governance check --phase 2` —（预期）非零退出

摘录：

```
$ pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 2
阶段 2 还有 12 条待确认：
  - conventions.modes  模式结构确认：…（见 packages/tokens/README.md）
  - exception.opacity-binary-visibility  透明度 0 是二元可见性开关，非需要标准化的取值：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - exception.radius-full-round  归并到 radius.full：有限数值实现全圆角：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - exception.snap-frenzy-price-tag-bg-to-red-50  归并到 color.red.50：ΔE2000=2.19，略高于自动归并阈值：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - exception.soul-recipe-illustration-colors  灵魂菜谱食材插画色登记为例外：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - exception.spacing-space-between-artifact  227px 间距是 Figma 自动布局 space-between 的派生值：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - exception.typography-auto-line-height  文字样式行高为 auto 的取值登记为例外：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-fix1-report.md）
  - exception.typography-zero-fontsize-artifact  字号读作 0 是排版技巧导致的普查读数误差：…（见 .superpowers/sdd/2026-09-26-phase2-tokens/task-5-report.md）
  - rules.deprecationFlow  弃用流程确认：…（见 packages/tokens/README.md）
  - rules.figmaCompare  Figma 变量核对的实际核对：…（见 docs/guides/figma-writeback.md）
  - rules.phase2Exceptions  例外清单确认：…（见 governance/decisions/phase-2.json）
  - tokens.yellow50Placeholder  color.yellow.50 是推算值，不是普查取样，等待设计负责人核对：…（见 packages/tokens/src/primitive/color.json）
undefined
/Users/liujiayuan/App/ddmc-ds/tools/governance:
[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL] Command failed with exit code 1: tsx src/cli.ts check --phase 2
[ELIFECYCLE] Command failed with exit code 1.
```

**exit code：1（符合预期）**。每一条摘要都因为过长被中间省略为「…」，完整文案见 `governance/pending/phase-2.json`。命令输出末尾的 `undefined` 与 `[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]`/`[ELIFECYCLE]` 三行是 pnpm 11.7 本身在**根级脚本**（`package.json` 的 `governance` 别名）代理执行的子命令以非零码退出时打印的固定提示，不是治理工具的输出——用 `pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 1`（阶段 1 已有的、同样会失败退出的检查）直接对照验证过，两者都有这三行，说明这是 pnpm 版本本身的固定行为，与本次改动无关。

12 条待确认项分三类，等待设计负责人处理：

| 类别 | id | 等待设计负责人做什么 |
|---|---|---|
| 本阶段新增固定项 | `rules.phase2Exceptions` | 复核本任务代为决定登记的 7 组例外（§4） |
| 本阶段新增固定项 | `rules.deprecationFlow` | 确认弃用流程机制（本阶段未实际弃用任何变量，机制先就位） |
| 本阶段新增固定项 | `conventions.modes` | 确认模式结构（本阶段只有浅色，机制先就位） |
| 本阶段新增固定项 | `rules.figmaCompare` | 从 Figma 导出真实变量，交工程侧跑 `pnpm tokens:compare-figma` 实际核对一次 |
| 例外（沿用阶段 2 早前的决定） | 7 条 `exception.*` | 逐条复核代为决定的例外是否符合设计意图，可推翻 |
| 占位值 | `tokens.yellow50Placeholder` | 核对推算出的 `color.yellow.50`（`#FFF9E5`）是否符合设计意图，或直接给出真实取值 |

`pnpm governance check --phase 0` 现在只剩 `conventions.naming`（命名规范 v1，本任务未代为决定，见 §4）；`pnpm governance check --phase 1` 仍是阶段 1 遗留的 3 项（`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`），本任务未触碰。

## 2. 阶段方案 §1 验收项逐条对照

阶段方案 `2026-09-26-phase2-tokens-design.md` §1 列了 5 条验收标准，其中第 5 条就是上面的命令验收，其余 4 条对照如下：

1. **普查取值 ≥95% 落到设计变量上，或属于已登记例外**——见 1.2，代理普查口径下 99.7%，达标；真实 REST 普查到位后需重算（§0）。
2. **总体方案 §4.3 的十个类别都有设计变量，每个变量有中文名与说明**——十个类别（颜色、文字、间距、尺寸、圆角、阴影、透明度、层级、动效、版式）在当前 `packages/tokens/dist/tokens.json` 里对应的顶层路径段 `color`（107 个）、`font`+`text`（41+36 个）、`space`（29 个）、`size`+`dimension`（31+27 个）、`radius`（29 个）、`shadow`（4 个）、`opacity`（3 个）、`z`（6 个）、`motion`（6 个）、`layout`（4 个）均非空；抽查任意一条（如 `dimension.9`）都带 `$extensions["com.ddmc"].label`（如「像素·9」）与中文说明，符合要求。
3. **提供「Figma 变量与代码一致」的核对工具；实际核对由设计负责人操作**——`pnpm tokens:compare-figma` 已实现并有测试覆盖（支持嵌套 DTCG／Tokens Studio 原生／扁平映射，见 §3「新增命令」），对应待确认项 `rules.figmaCompare`（见 1.8）留给设计负责人用真实 Figma 导出实际核对一次。
4. **文档站「设计变量」栏目覆盖全部类别，每个变量可查到使用它的组件/楼层与普查证据**——`pnpm docs:build` 通过（见 1.7）；栏目内容由 Task 7 及其修复轮完成：11 个类别页 + 组件值页（按组件分组，未迁移组件标注阶段）+ 普查与覆盖页 + 全量搜索，487 个非 `app` 级别变量里 0 个「孤儿」（查不到出处或用途），细节见 `.superpowers/sdd/2026-09-26-phase2-tokens/task-7-report.md`、`task-7-fix1.md`。

## 3. 阶段 2 产出一览

**本阶段做了什么**（按包/工具）：

| 目录 | 包名 | 本阶段改动 |
|---|---|---|
| `packages/tokens` | `@ddmc-ds/tokens` | 按覆盖率补全十类设计变量（功能色浅底/描边、渐变角度色标、字间距、动效、安全区等）；新增弃用机制（`deprecated`/`replacedBy`）；语义颜色改按模式命名（`color.light.json`），构建支持追加模式文件；新增 `app` 级别（`docs.*`/`viewer.*`）；预注册 21 个未迁移组件的组件值（阶段 3 七个、阶段 4 十四个） |
| `tools/figma` | `@ddmc-ds/figma-tools` | 新增代理普查（`census proxy`，两个离线适配器：设计上下文、旧仓库源码）；新增覆盖率命令（`tokens:coverage`）；新增 Figma 变量核对工具（`tokens:compare-figma`，含复合类型清单） |
| `tools/token-lint` | `@ddmc-ds/token-lint` | 新增 `TL_PRIMITIVE`、`TL_APP`、`TL_VALUES`、`TL_DEPRECATED` 四条规则，配合 `app` 级别分层与弃用机制 |
| `tools/governance` | `@ddmc-ds/governance` | 待确认项新增 `kind: 'exception'`（可带 `values`）；决策记录新增 `decidedBy`；`resolve` 命令新增 `--by` 选项（本任务，TDD）；新增 `SEEDS[2]`（`seeds-phase2.ts`，本任务） |
| `packages/tokens`（新增入口） | `@ddmc-ds/tokens/manifest` | 带校验的清单读取入口，替换 governance/page/文档站里重复的读取代码 |
| `apps/docs` | `@ddmc-ds/docs` | 设计变量栏目全量：11 个类别页、组件值页、普查与覆盖页、全量搜索、按路由懒加载 |
| `governance/` | — | `pending/phase-0.json`（本任务新建）、`pending/phase-2.json`、`decisions/phase-0.json`（本任务新建）、`decisions/phase-2.json`、`census/2026-09-26-proxy/`（代理普查产物） |

**覆盖率变化**（代理普查口径，按出现次数）：

| 类别 | 阶段 2 开工时（真实测算，commit `6a3b16a`） | 本次验收（1.2） |
|---|---|---|
| 总体 | 91.5%（1601/1750） | **99.7%**（1745/1750） |
| 颜色 color | 86.5% | 100.0% |
| 渐变 gradient | 25.7% | 100.0% |
| 文字 typography | 77.5% | 100.0% |
| 间距 spacing | 99.4% | 99.6% |
| 圆角 radius | 92.9% | 100.0% |
| 描边宽度 stroke | 100.0% | 100.0% |
| 阴影 shadow | 0.0% | 100.0% |
| 透明度 opacity | 25.0% | 75.0% |

**设计变量数量**：阶段 1 完成时（commit `ffc882a`，即阶段 2 开工前）`packages/tokens/dist/tokens.json` 共 **394** 个设计变量（全部标记 `provisional: true`）；本次验收时共 **494** 个（净增 100 个），全部仍标记 `provisional: true`（阶段方案 §7 的决定：代理普查不能替代设计负责人确认，本阶段不清除该标记），其中 0 个标记 `deprecated`（本阶段未实际弃用任何变量，机制已就位）。

**新增命令**（详见根 `README.md`「常用命令」）：`pnpm census proxy`、`pnpm tokens:coverage`、`pnpm tokens:migrate`、`pnpm tokens:compare-figma`；治理命令 `pnpm governance resolve` 新增 `--by` 选项，用于标注决定人（`设计负责人` 或 `主会话（代为决定）`）。

## 4. 阶段 2 决定汇总（主会话代为决定，本任务新增部分）

以下是**本任务（Task 8）新做的代为决定**，均已写入 `governance/decisions/phase-0.json`、`governance/decisions/phase-2.json`，`decidedBy` 字段为 `主会话（代为决定）`，设计负责人可用 `pnpm governance resolve <id> --status rejected --note <理由>` 逐条推翻（推翻后需要设计负责人给出真实取值或调整规则）。授权依据同下方 §5：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。

### 4.1 阶段 0 Task 14（与设计变量有关的评审项）

| id | 决定 | 依据（摘要，完整文案见 `governance/decisions/phase-0.json`） |
|---|---|---|
| `rules.snap` | accepted | 用这套取舍规则跑代理普查，最终覆盖率 99.7%；八个类别里六个 100%、间距 99.6%，只有透明度因取值太少（4 次）未能自动聚类；唯一一处 ΔE2000=2.19 的归并已判断为取样精度差异，登记为例外，规则阈值本身未见误判 |
| `rules.lintExemptions` | accepted | 阶段 2 Task 4 已按这份豁免清单实际跑通 `pnpm lint:tokens`（新增 `TL_PRIMITIVE`/`TL_APP`/`TL_VALUES`），豁免范围都对应真实用途，本阶段新增/迁移的代码未发现需要新增豁免或收紧的场景 |
| `conventions.naming`（命名规范 v1） | **未代为决定** | 仍待设计负责人：它是通用命名规范，不是设计变量专属评审项，本任务按范围要求不碰 |
| 候选组件清单 | **未代为决定** | 阶段方案 §7 明确留给阶段 3，且阶段 0 的真实普查（Task 13）尚未产出候选组件数据 |

### 4.2 阶段 2 候选阶梯（`governance/pending/phase-2.json` 里普查生成的 `scale.*`）

| id | 决定 | 依据（摘要，完整文案见 `governance/decisions/phase-2.json`） |
|---|---|---|
| `scale.color` | accepted | 候选覆盖率 86.1%→最终 100%（231 精确 + 16 归并 + 5 例外／252）；候选色已落地为原始色板/语义色阶，低频色按例外处理 |
| `scale.gradient` | accepted | 候选阶梯为空（29 个低频取值均未达最低候选出现次数 3）→最终 100%（35/35 精确命中）；渐变按方案 §4.1 逐个登记，不需要通用阶梯 |
| `scale.opacity` | **modified** | 候选阶梯为空（仅 4 次取值）→最终 75%（3/4，1 次未覆盖：评价区遮罩 0.3）；不创建通用阶梯，剩余缺口如实记录、留待下一批普查或设计负责人处理，不阻塞总体验收 |
| `scale.radius` | accepted | 候选覆盖率 95.1%→最终 100%（155 精确 + 15 归并 + 13 例外／183）；候选阶梯并入 `dimension.*` 共用像素阶梯，100px 一档按已登记例外归并到 `radius.full` |
| `scale.shadow` | accepted | 候选阶梯为空（仅 5 次取值）→最终 100%（5/5 精确命中），沿用现有 4 级阴影并按个案核对 |
| `scale.size.strokeWeight` | accepted | 候选覆盖率 95.7%→最终 100%（22 精确 + 1 归并／23），对应 `size.*` 下已有描边宽度变量，不新增档位 |
| `scale.spacing` | accepted | 候选覆盖率 99.1%→最终 99.6%（942 精确 + 26 归并 + 1 例外／973，剩余 4 次未覆盖如实记录）；候选阶梯并入 `dimension.*` 共用像素阶梯 |
| `scale.textStyles` | accepted | 候选覆盖率 72.7%→最终 100%（247 精确 + 3 归并 + 25 例外／275）；候选组合已落地为文字样式变量，低频组合按 P2-R6 分类规则处理 |
| 7 条 `exception.*`（沿用阶段 2 早前的决定） | 不变 | 这些例外的决定已经存在（`governance/decisions/phase-2.json`，均标 `主会话（代为决定）`），本任务未重新决定，避免产生重复的决策记录 |
| `tokens.yellow50Placeholder` | **保留待确认** | 占位取值需要设计负责人核对是否符合设计意图，不代为决定 |

## 5. 阶段 2 决定汇总（逐字引用控制会话提供的版本）

> 以下内容逐字复制自 `.superpowers/sdd/2026-09-26-phase2-tokens/phase2-decisions-zh.md`，供设计负责人查阅、按需推翻。§4 是本任务（Task 8）新增的代为决定，不在这份文件里，已在上面单独列出。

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
| — | 普查只采用 133 份资料中真正的 24 份设计上下文，其余是同一会话早先保存的其他子代理输出，按数据对待 | 资料目录是本会话的临时目录，混有无关文件 | 无 |
| — | 行内样式里无单位的 `lineHeight` 按字号倍数换算；负外边距不计入间距；ddds 源码里的 `linear-gradient(...)` 字面量计入渐变 | 保证普查取值与设计取值同义 | 无 |
| — | 两个普查适配器都补上字重工具类与祖先字重继承，删掉此前为掩盖这个 bug 登记的例外与组件值 | 适配器 bug 不应以例外形式留在治理记录里 | 无 |
| — | 例外共 7 组（自动行高、0 号字、圆形圆角、两端对齐间距、显隐透明度、灵魂菜谱插画色、疯抢价标签底色归并到 red-50） | 均为装饰性、一次性或 Figma 导出特性 | 设计负责人可逐条推翻，推翻的取值转为设计变量 |
| — | 预先登记 21 个尚未迁移组件的组件值（阶段 3 七个、阶段 4 十四个），均有普查证据 | 迁移时直接使用，不再临时取值 | 迁移时可能改名 |
| — | `color.yellow.50` 是推算的占位原始色（无 Figma 取样），供「警示」浅底使用，已列入待确认项 | 功能色需要成套的浅底与描边 | 设计负责人给出真实取值后替换 |
| — | 文字样式支持字间距 `letterSpacing` | 普查里有字间距取值 | 无 |
| — | 新增动效（时长 100/200/250ms，缓动三种）、下拉菜单层级、按压透明度、成功/警示/信息的浅底与描边 | 总体方案 §4.3 的类别要求 | 取值随普查复核调整 |
| — | `tokens:compare-figma` 支持多文件、集合名外层、Tokens Studio 原生格式，数值与 `rgba()` 归一化；相对路径按执行命令的目录解析 | 真实插件导出的常见形态 | 无 |
| — | 本机 `~/Library/Fonts/` 装有同名系统字体 DdmcSans：价格字体测试改用「探针字体」验证 `@font-face`；阶段 1 验收记录中「截图工具限制」的说法已更正 | 同名系统字体让按名字测字体的方法失效 | 无 |

<!-- 逐字引用结束 -->

## 6. 待设计负责人处理的事项汇总

- **Figma 令牌**（阻塞阶段 0 Task 13 真实普查，进而阻塞本阶段所有覆盖率数字的最终确认）。
- **`pnpm governance check --phase 0`**：`conventions.naming`（命名规范 v1）。
- **`pnpm governance check --phase 1`**：`rules.figmaWriteback`、`tokens.provisional`、`conventions.namingRevision`（阶段 1 遗留，本任务未触碰）。
- **`pnpm governance check --phase 2`**：12 条，见 §1.8 与 §4——8 条候选阶梯（`scale.*`）已在本任务代为决定并移入决策记录，不再出现在待确认列表；仍列在待确认里、等待设计负责人处理的是：本任务新增的 4 条固定项（例外清单确认、弃用流程确认、模式结构确认、`tokens:compare-figma` 的实际核对）、7 条已代为决定但仍留待复核的例外（`exception.*`，阶段 2 早前的决定）、以及 `color.yellow.50` 推算色的真实取值核对。
