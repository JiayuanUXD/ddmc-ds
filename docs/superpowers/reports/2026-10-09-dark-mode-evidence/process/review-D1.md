# D1 评审：设计变量的暗色模式（原始色补齐、语义颜色暗色、跟随系统）

- 范围：`5c3f70b3..028b00cd`（`207dfe54` 实现、`4d72f9ec` 报告、`8e6f177d` 修复轮 1、`028b00cd` 修复轮报告），评审包 `.superpowers/sdd/dark-mode/review-D1.diff`。
- 依据：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec 表与规则、Global Constraints、D1、Review Focus）、`D1-notes.md` 裁定 1–5，以及主会话后来的裁定：对照表的夜间值按原值登记，暗色色板不按 ΔE<2 复用。
- 实现方报告：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1/README.md`（§9 取代 ΔE 复用相关段落）。

## 结论

- **Spec 符合性：✅**（51 个语义颜色的夜间值与对照表逐条一致，0 处不符；产物结构、浅色不变、治理阶段 6、Figma 节点清单、零写死、无「ddds」都满足）
- **质量：Needs fixes**——1 条 Important（显式 `data-theme="light"` 只在文档根节点上生效，嵌套写不生效），5 条 Minor。改动量都很小。

## 一、Spec 符合性（逐项）

| # | 要求 | 结果 | 核对方式 |
|---|---|---|---|
| 1 | 对照表里原始色层没有的夜间值按原值登记新原始色（中文 label、`$description` 写 Figma 出处、`provisional: true`） | ✅ | 新增 16 个：neutral.25/400/650/675/800/850/950、green.800/900、red.900/950、orange.800/900、blue.900/950、rank-gold.850。对照表的每个夜间值在原始色层都有一个等值的原始色。我用 `tools/figma/src/color.ts` 复算了说明里写的 ΔE，全部一致：0.81、1.38、1.57、1.93、3.89、4.42、7.21、11.10。各色阶按相对亮度单调。 |
| 2 | 51 个语义颜色逐个给夜间值，**与对照表一致** | ✅ 0 处不符 | 写了一个脚本，读 `dist/tokens.json` 的解析值，对照计划 Spec 表（与 `figma/color-spec-rows.txt` 原始行逐行核过，包括 `#1A1A!A` 这个笔误是 `#1A1A1A`）：标 spec 的 32 条，白天取值都在表里，夜间解析值都等于表里的值。按裁定，`#F9F9F9`、`#0C0C0C`、`#1F1F1F` 用的是原值，不是近似色。 |
| 3 | 19 个推导项照实标注（规则推出 12、推不出 7），没有一条冒充对照表 | ✅ | 每条都有 `darkBasis` 与 `provisional: true`，并列进 `tokens.darkDerived`。其中 3 条的白天取值在表里有、但**故意没按表取**：text.inverse、icon.inverse（表里 `#FFFFFF→#1F1F1F` 是商卡背景）和 border.subtle（表里 `#F5F5F5→#0C0C0C` 是页面背景，这里按分割线规则取 `#2D2D2D`）。三条都标成 rule，说明里写了为什么偏离。另外 16 条的白天取值确实不在表里。「最接近」的说法我复算过：`#FFF9E5→#FFF8F2` 6.28 是最近的浅底；`#FFD86E→#E3CA9E` 11.66 是最近的描边（次近 `#FFD7B3` 14.73）；`#EFF7F2→#F2FBF5` 1.00。 |
| 4 | 构建产出 `[data-theme="dark"]` 与 `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) … }`，显式 light 压住系统深色 | ✅（根节点） | 四块的顺序与内容由 `dark-mode.test.ts` 钉住。我在 Chromium（playwright 1.63）里实测：系统深色、不写属性时是 `#0C0C0C`；`<html data-theme="light">` 时是 `#F5F5F5`。**嵌套写法有缺口**，见 Important 1。 |
| 5 | 文档站 `docs.*` 的深色只认 `data-theme`，深色块逐字节不变 | ✅ | 与 `5c3f70b3` 的 `dist/tokens.css` 比，第一个 `[data-theme="dark"]` 块逐字节相同；跟随系统块里没有 `--docs-*`。 |
| 6 | 浅色 `:root` 块与改动前一致（时间戳除外） | ✅ | 与 `5c3f70b3` 比，`:root` 块 40860 字节逐字节相同（tokens.css 本来就没有时间戳）。把 src 重新构建到 scratch，`tokens.css`、`primitives.css`、`theme.css`、`index.js/.d.ts`、figma 回写 4 个文件逐字节相同，`tokens.json` 去掉时间戳后也相同，说明提交的 dist 是最新的。semantic.json 只多了 `modes.dark`；primitive.json、primitives.css 只有新增。 |
| 7 | 286 张浅色截图基准不变 | ✅ | 这个范围里改动的 png/webp 是 0 个；仓库里 `*-chromium-darwin.png` 仍是 286 张。 |
| 8 | 治理阶段 6 经 CLI 引入，不破坏阶段 0–5 的检查与漂移守卫 | ✅ | 在工作树里跑了 `pnpm governance check --phase 0..6`（check 分支只读，前后 `git status` 不变）：阶段 0–3 非零退出，原因是原有的待确认项；阶段 4、5 退出 0；阶段 6 列出 2 条。**所有阶段都没有漂移提示**。阶段 1 只改了 `tokens.provisional` 的 summary、detail、digest，detail 正好多了 16 个新原始色，没有删掉任何一条。`repo-drift.test.ts` 的阶段循环加了 6。 |
| 9 | `figma-verified-nodes.json` 加入 J8gg 文件与节点 | ✅ | `files` 加了 `J8ggVhfJYKHceGctw21hOo: 暗黑模式`，新增节点 `7256:26439`、`7256:28010`（basis=figma-api）；另加了守卫：现行内容里写在这个 key 后面的节点，必须在清单里且属于这个文件。 |
| 10 | 现行内容不出现「ddds」 | ✅ | 新增行里只有一处：阶段 1 那条 summary 重新 seed 后带出的原文（「旧仓库 ddds」）。这段文字原来就有，而且 `governance/` 属于 HISTORY 豁免。`independent-repo.test.ts` 通过。 |
| 11 | 零写死数值 | ✅ | `pnpm lint:tokens`：537 个文件，没有写死的数值。 |
| 12 | 覆盖率 99.5%（1810/1819）、例外 41 不变 | ✅ | `tools/figma` 的 `coverage.test.ts` 93 条通过。覆盖率计算排除了原始色；吸附候选来自普查聚类，不读原始色，所以新原始色不会改变普查结果。 |
| 13 | 先 RED、对既有断言的改动没有放宽 | ✅ | `red/`、`red-fix1/` 里有原始输出。对既有断言的 4 处改动我都看过：`build.test` 仍是精确比对键集合，`docs-tokens` 保留了原断言另外加了新断言，`figma-nodes` 是 2→3 的精确比对，`repo-drift` 的阶段 0–5 加上了 6。都没有放宽。 |

另外复跑了与 D1 相关的测试：tokens 的 dark-mode 与 build 共 84 条，figma 的 dark-palette 2 条，governance 的 seeds-phase6 与 repo-drift 共 15 条，structure 的 figma-nodes 与 independent-repo 共 8 条，docs 的 docs-tokens 31 条，全部通过。没有跑全套。

## 二、Strengths

- **取值与依据都可追溯**：节点树证据（`figma/7256-28010-node-tree.txt`）证明两组「待定」色块是 `[hidden]`，所以不登记有凭据。每个暗色原始色、每条语义夜间值都写了 Figma 出处、对应的白天取值、最近的原始色和 ΔE，ΔE 由 `tools/figma/test/dark-palette.test.ts` 按仓库自己的算法复算，并且锁定了恰好是这 4 个色差小于 2。
- **构建改动小，分层清楚**（`packages/tokens/scripts/build.ts:461-492`）：app 层只进 `[data-theme]`；组件与语义层进 `[data-theme]`，再原样复制一份进跟随系统块。顺手修了一个潜在缺陷：模式覆盖里的渐变漏传角度，会算出 `undefineddeg`。这处修复有夹具测试。
- **结构性守卫比较强**：去掉 `color.dark.json` 再构建一次，`:root`、文档站深色块、primitives.css、theme.css、Figma 回写（去掉 modes）都逐字节相同。这比「和某个快照比」更稳，不会随 D2 改源文件而失效。
- 浏览器测试在独立 iframe 里把媒体条件换成 `all` 来模拟系统深色，避免整页模拟深色影响同一页上并行跑的截图测试，考虑得周到。媒体条件的原文另有断言。
- 治理阶段 6 做成动态项（detail 从 `*.dark.json` 的 `darkBasis` 生成，digest 按 detail 算），懒加载与阶段 1 一致，并有测试证明 import 时不读文件。D2 新增的 `<组件>.dark.json` 会自动并进来，缺依据会直接报错。
- 推导项的写法诚实：偏离对照表的 3 条在说明里写了查表本来会得到什么、为什么不用；推不出的 7 条写的是「暂取」，没有包装成设计结论。

## 三、Issues

### Critical

无。

### Important

**I1. 显式 `data-theme="light"` 只在文档根节点上才能压住深色；写在嵌套元素上不生效（写 dark 却生效），两者不对称**
- 位置：`packages/tokens/scripts/build.ts:487-490`（只产出 `[data-theme="dark"]` 与 `:root:not([data-theme="light"])`，没有任何 `[data-theme="light"]` 规则）；`packages/tokens/README.md:92` 的说法；`packages/ui/test/browser/dark-mode-tokens.test.tsx:70` 只测了根节点。
- 实测（Chromium，读 `--color-bg-page`）：

  | 场景 | 根节点 | 嵌套 `<div data-theme="light">` | 嵌套 `<div data-theme="dark">` |
  |---|---|---|---|
  | 系统深色，`<html>` 不写 | `#0C0C0C` | **`#0C0C0C`**（应为 `#F5F5F5`） | `#0C0C0C` |
  | 系统浅色，`<html data-theme="dark">` | `#0C0C0C` | **`#0C0C0C`** | `#0C0C0C` |
  | 系统深色，`<html data-theme="light">` | `#F5F5F5` | `#F5F5F5` | `#0C0C0C` |

- 为什么重要：Review Focus 2 写的是「`data-theme="light"` 必须能压住系统深色」，没有限定在根节点。计划 D3（`docs/superpowers/plans/2026-10-09-dark-mode.md:57`）明确让 `PageView` 写 `data-theme`，而 `PageView` 在文档站、导出查看器、宿主应用里都不是文档根节点。D5 里文档站主页面的 `<html data-theme="dark">` 下，任何想保持浅色的局部区域（例如现在的浅色设备画布）也写不回浅色。这个缺口属于设计变量层，现在补最省事。
- 建议（二选一）：
  - (a) 推荐：在组件与语义的深色块之后再产出一块 `[data-theme="light"] { …同一组变量的浅色取值… }`。`:root` 不变，所以浅色 `:root` 逐字节不变的约束仍成立；每页导出约多 0.7 KB，在预算内。再在 `dark-mode-tokens.test.tsx` 加嵌套 light、嵌套 dark 两个用例，并相应调整 `dark-mode.test.ts` 和 `docs-tokens.test.ts` 里的块数断言。
  - (b) 不加这块，就要把「`data-theme` 只能写在文档根节点（`<html>`）上」写进 README 与计划 D3/D5 作为硬约束，并加一个测试把这个限制钉住（嵌套 light 不生效属于已知限制）。

### Minor

**M1. 修复轮之后，会员文字的对比度数字没有跟着更新**
- `packages/tokens/src/semantic/color.dark.json:478`、`packages/tokens/README.md:139`、`governance/pending/phase-6.json`（`tokens.darkDerived` detail，由源文件说明生成）、报告 §3 都写着「夜间卡片底 `#1A1A1A` 上约 2.40:1，会员绿 `#218F47` 约 4.21:1」。修复轮已经把卡片底改成 `#1F1F1F`，实际值是 **`#006600` 2.28:1、`#218F47` 3.99:1**。结论（都不到 4.5:1）不变，但要提交给设计负责人看的数字已经过时。改完说明后要重跑 `pnpm governance seed --phase 6`。

**M2. `tokens.darkDerived` 的标题和摘要有两处容易让人误读**
- `tools/governance/src/seeds-phase6.ts:187` 的标题是「对照表里没有的暗色取值」，但其中 3 条（text.inverse、icon.inverse、border.subtle）的白天取值对照表里**有**，只是按用途故意没照表取。摘要最好单独点出「3 条按用途偏离了对照表的逐值对应」，免得设计负责人略过它们。
- 同一处第 191 行把「色差小于 2 视为同一颜色」列为规则，紧挨着「暗色色板不按色差复用」的裁定，读起来像是矛盾。应写明这条只用于把浅色取值归到对照表的某一行（只有 member.subtle 用到），夜间值本身仍按原值取。

**M3. 文档站主页面在深色下已经吃到组件与语义的深色变量（中间状态，D5 要接住）**
- 文档站总是给 `<html>` 写 `data-theme`，所以文档站一切到深色，`--color-*` 就在主页面上变深。设计变量页的语义色块用 `var(--color-*)` 取色（`apps/docs/src/pages/tokens/ColorPalette.tsx:12`），会显示夜间值，旁边的文字（`TokenRow.tsx:165` 的 `formatTokenValue`）却还是浅色取值。预览 iframe 的根节点不写 `data-theme`，会跟随系统；系统是深色时，组件会以半深半浅的状态叠在浅色设备画布上。ledger 已经写了「D2–D5 完成前不合入 main」，这里只是提醒 D5 的清单要包含设计变量页色块的显示。

**M4. 没有守卫防止浅色取值误引用只给暗色用的近似档位**
- neutral.25/675/850/950 与 50/700/900/1000 的色差在 0.81–1.93 之间，肉眼几乎分不出来（`packages/tokens/src/primitive/color.json` 里的新档位）。可选的做法是加一条测试：`*.light.json` 与组件的浅色取值不得引用说明里带 `J8ggVhfJYKHceGctw21hOo`（暗黑模式新登记）的原始色，避免以后有人在浅色里选了 850 而不是 900。

**M5. blue.900 的单调性只领先约 1%（仅记录）**
- 相对亮度 blue.800 `#005CC5` 是 0.1168，blue.900 `#146498` 是 0.1154，「色阶由浅到深单调」这个测试刚好通过。命名本身可以接受（见下面的疑虑判断）。这里只提醒：以后如果调整 blue.800（它是文档站代码高亮色），这个测试可能翻转。不需要现在处理。

（说明，不算问题：`tokens.json` 与 Figma 回写的 `modes.dark` 只记夜间取值变了的 22 条，没变的 29 条不写。这是阶段 2 构建机制本来的行为，`dark-mode.test.ts` 也钉住了。完整的 51 条清单在 `tokens.darkPalette` 与 `tokens.darkDerived` 的 detail 里。）

## 四、疑虑逐条判断

1. **中性色出现几乎重复的档位（ΔE 0.81–1.93）**：按裁定**可以接受**。对照表是设计稿明确指定的取值，按原值登记才能与设计稿逐值一致（页面底如果复用 `#000000` 会变成纯黑）。四条说明都写了为什么不复用，`dark-palette.test.ts` 锁定了恰好这 4 个。我核实过它们不影响普查与覆盖率：覆盖率排除原始色，吸附候选来自普查聚类。剩下的风险是有人误选，建议加 M4 的守卫。
2. **`blue.900` 的命名**：**可以接受，不改**。排法与红色一致：800 已被代码高亮占用，所以描边取 900、浅底取 950；README 也写进了档位规则。blue.800 本来就是主色阶之外的代码高亮色，所以 900 只是一个明度相同、饱和度更低的蓝，算命名上的小怪癖，不是错误。`tokens.darkPalette` 的选项 B 已经把它交给设计负责人决定。
3. **`docs.color.stage` 改为引用 `color.white.1000`**：**可以接受，作为过渡**。取值仍是 `#FFFFFF`，文档站深色块与 `5c3f70b3` 逐字节相同（已核实）。如果继续引用 `color.bg.card`，会把这块浅色画布一起变深，RED 的中间状态已经证明了这一点。D5 让画布跟随主题时要再改这里（README 和说明都写明了）。
4. **`border.subtle → #2D2D2D`**：**正确**。我查了它的全部 7 处用法，都是分割线或描边：AddToCartBar 的顶边、cart-settle-bar 的 `border-t`、category-view 的内阴影分隔线与 `border-b`、ingredient-nutrition 的列边框、cart-item-group 的行分隔、Dialog 按钮行的横竖分隔线。规则④「所有分割线换 6 号色」应该优先于按取值查表（查表会得到页面背景 `#0C0C0C`，分隔线就看不见了）。它在卡片底上的对比度是 1.20:1、在页面底上是 1.42:1，偏淡，但这是设计稿给的取值。
5. **推不出的 7 条**：**处理诚实，可以接受**。遮罩保留 50% 黑合理，要不要加深交给设计负责人。黄色描边与浅底借用最近的棕色描边与橙色浅底，作为占位说得通，「最近」我已复算。两个渐变目前没有组件渲染。**会员文字**是最需要设计负责人尽早定的一条：实际对比度 2.28:1（不是 2.40，见 M1），用到它的会员相关组件会在 D2/D4 渲染出来，建议在 D4 截图之前拿到决定。

## 五、Assessment

**Needs fixes**——spec 已满足。修复轮建议：处理 I1（推荐方案 a），顺手改 M1、M2 的文字并重跑 `pnpm governance seed --phase 6`。M3 记进 D5，M4 可选，M5 不用处理。
