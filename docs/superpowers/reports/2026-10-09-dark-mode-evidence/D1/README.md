# 组件暗黑模式 D1：设计变量的暗色模式（原始色补齐、语义颜色暗色、跟随系统）

- 计划：`docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D1、Review Focus）；主会话补充说明（裁定 1–5）。
- 分支 `feat/dark-mode`，工作树 `.claude/worktrees/dark-mode`，起点 `5c3f70b3`。
- 提交：`207dfe54`（实现与测试），本报告所在的 docs 提交。
- 状态：**完成，待评审**。D1 的门禁全部通过；推不出的 7 个夜间取值列进治理阶段 6，等设计负责人认可。
- **修复轮 1（§9，提交 `8e6f177d`）取代了下文关于「色差小于 2 复用已有原始色」的部分**：§2 的「复用 4 个」、§3 里页面底、卡片底、主要文字与主要图标的夜间取值、§5 的选项、§8 第 1 条——按主会话裁定，对照表的夜间值一律按原值登记，现在新原始色是 16 个。

## 1. 设计依据的核对

用 Figma API（令牌只经环境变量从工作树 `.env.local` 读，只发往 api.figma.com）读 `J8ggVhfJYKHceGctw21hOo`：

- 文件名「暗黑模式」；`7256:26439` 是页面「我的-收藏（rn）」（CANVAS）；`7256:28010` 是其中的组件实例「配色方案及规范」（INSTANCE）。
  两个节点登记进 `tools/structure/test/fixtures/figma-verified-nodes.json`（文件表加第三个 key，basis=figma-api）。
- 节点树原样存在 `figma/7256-28010-node-tree.txt`（图层名、填充、文字、是否隐藏）。与主会话的抽取 `../figma/color-spec-rows.txt` 逐行一致，另外确认了两点：
  - 两组标「待定」的色块（`#16261D`、`#143822`、`#31191B`、`#4A1B1E`）所在的组在设计稿里是**隐藏的**（`visible: false`），不登记；
  - 中性色里「商卡背景  页面背景」这一个文字图层落在 `#FFFFFF → #1F1F1F` 一列下面，「背景色」落在 `#F5F5F5 → #0C0C0C` 一列下面。
    按计划 Spec 表与白天/夜间成对设计稿（夜间帧底 `#0C0C0C`）的读法，`#F5F5F5 → #0C0C0C` 是页面背景、`#FFFFFF → #1F1F1F` 是商卡背景。

## 2. 原始色补齐（`packages/tokens/src/primitive/color.json`）

规则（计划 D1、裁定 2）：对照表的夜间值在原始色层没有时，与已有原始色 ΔE2000 < 2（`tools/figma/snap-rules.json` 的自动合并阈值）复用那个原始色并写明 ΔE；
否则按取值插进各自色阶，登记新档位（中文标签、`$description` 写 `Figma J8ggVhfJYKHceGctw21hOo 7256:28010` 出处与对应的白天取值、与最近原始色的 ΔE、
治理项、`provisional: true`）。ΔE 一律用仓库自己的实现（`tools/figma/src/color.ts`）复算，见 `tools/figma/test/dark-palette.test.ts`。

**新登记 12 个**：

| 对照表 | 原始色 | 最近的原始色与色差 |
|---|---|---|
| `#4D4D4D`、`#808080` → `#999999` | `color.neutral.400` 中性色·400 | neutral.300 `#B3B3B3`，7.69 |
| `#B3B3B3` → `#5C5C5C` | `color.neutral.650` 中性色·650 | neutral.700 `#4D4D4D`，5.27 |
| `#E6E6E6`、`#EDEDED` → `#2D2D2D` | `color.neutral.800` 中性色·800 | neutral.900 `#1A1A1A`，5.99 |
| `#B3E9C6` → `#1F723C` | `color.green.800` 绿·800 | member-green.700 `#006600`，8.76 |
| `#F2FBF5`、`#EBF8F0` → `#16301F` | `color.green.900` 绿·900 | member-aux.900 `#0D2B2C`，9.64 |
| `#FFC1C2` → `#812425` | `color.red.900` 红·900 | red.800 `#B31D28`，9.73 |
| `#FFF5F5` → `#352020` | `color.red.950` 红·950 | orange.900 `#392A1C`，9.75 |
| `#FFD7B3` → `#975415` | `color.orange.800` 橙·800 | rank-gold.800 `#955931`，4.94 |
| `#FFF8F2` → `#392A1C` | `color.orange.900` 橙·900 | rank-gold.900 `#55331D`，8.98 |
| `#B3E1FF` → `#146498` | `color.blue.900` 蓝·900 | blue.800 `#005CC5`，7.21 |
| `#F2FAFF` → `#1A2B36` | `color.blue.950` 蓝·950 | neutral.800 `#2D2D2D`，8.64 |
| `#E3CA9E` → `#735520` | `color.rank-gold.850` 榜单金·850 | orange.800 `#975415`，11.10 |

档位按明度插入（各色相色阶由浅到深单调，`dark-mode.test.ts` 用相对亮度核对）：red.800、blue.800 已被文档站代码高亮占用，所以红、蓝的描边夜间色是 900、
浅底夜间色是 950；`#146498` 与 blue.800 明度几乎相同（L* 40.5 / 40.7），按「略深」排在后面。

**复用 4 个**（色差小于 2）：

| 对照表 | 复用 | ΔE2000 |
|---|---|---|
| `#1A1A1A` → `#F9F9F9`（文字颜色） | `color.neutral.50` `#F5F5F5` | 0.81 |
| `#CCCCCC` → `#515151` | `color.neutral.700` `#4D4D4D` | 1.38 |
| `#F5F5F5` → `#0C0C0C`（页面背景） | `color.neutral.1000` `#000000` | 1.93 |
| `#FFFFFF` → `#1F1F1F`（商卡背景） | `color.neutral.900` `#1A1A1A` | 1.57 |

`#515151` 语义颜色没用到，复用说明写在治理项 `tokens.darkPalette` 里（不写进 neutral.700 自己的说明：那是浅色原始色，改说明会动到 Figma 回写的浅色部分）。
`#000000 → #FFFFFF` 即已有的 `color.white.1000`；彩色一组夜间不变。

## 3. 语义颜色的夜间取值（`packages/tokens/src/semantic/color.dark.json`）

`color.light.json` 里 51 个语义颜色（43 个颜色、8 个渐变）逐个写了夜间取值，每条 `$extensions["com.ddmc"]` 带 `darkBasis` 与 `provisional: true`，
`$description` 写依据。夜间取值与浅色不同的 22 个进 tokens.css 的覆盖块；相同的不进（构建只记变了的）。

**对照表（spec）32 个**：

| 语义颜色 | 白天 → 夜间（解析后） | 说明 |
|---|---|---|
| text.primary、icon.primary | `#1A1A1A` → `#F5F5F5`（neutral.50） | 对照表 `#F9F9F9`，复用 |
| text.secondary、icon.secondary | `#4D4D4D` → `#999999`（neutral.400） | |
| text.tertiary、icon.tertiary | `#808080` → `#999999`（neutral.400） | |
| text.disabled | `#B3B3B3` → `#5C5C5C`（neutral.650） | |
| bg.page | `#F5F5F5` → `#000000`（neutral.1000） | 对照表 `#0C0C0C`，复用 |
| bg.card | `#FFFFFF` → `#1A1A1A`（neutral.900） | 对照表 `#1F1F1F`，复用 |
| border.default | `#E6E6E6` → `#2D2D2D`（neutral.800） | 与分割线规则一致 |
| brand.subtle、bg.brand-subtle、status.success-subtle | `#F2FBF5` → `#16301F`（green.900） | |
| status.success-border | `#B3E9C6` → `#1F723C`（green.800） | |
| status.error-border / error-subtle | `#FFC1C2` → `#812425`、`#FFF5F5` → `#352020` | red.900 / red.950 |
| status.info-border / info-subtle | `#B3E1FF` → `#146498`、`#F2FAFF` → `#1A2B36` | blue.900 / blue.950 |
| brand.default、text/bg/border/icon.brand、status.success | `#00B740` 不变 | 彩色不变 |
| price.default、text.price、status.error | `#FF3133` 不变 | |
| price.member、member.default | `#218F47` 不变 | |
| status.info | `#009BFF` 不变 | |
| status.warning | `#FFB51C` 不变 | |
| member.gold | `#D29F24` 不变 | |

**按规则推出（rule）12 个**——对照表里没有这个白天取值，按对照表写明的规则推出：

| 语义颜色 | 夜间 | 依据 |
|---|---|---|
| text.inverse、icon.inverse | `#FFFFFF` 不变 | 反白字/图标用在彩色填充上；规则「按钮填充色不变」、彩色不变（对照表的 `#FFFFFF → #1F1F1F` 是商卡背景，不适用于文字） |
| border.subtle | `#2D2D2D`（neutral.800） | 它用作分割线；规则「所有分割线在暗黑模式下都替换为 6 号色」优先于按取值查表（查表会得到页面背景 `#0C0C0C`） |
| brand.pressed、member.pressed | 不变 | 彩色不变 |
| member.subtle | `#16301F`（green.900） | `#EFF7F2` 与对照表的绿色浅底 `#F2FBF5` 色差 1.00 < 2，按合并规则视为同一浅底 |
| gradient.brand | 不变 | 按钮 Primary 的渐变，按钮填充色不变 |
| gradient.promo-red、promo-red-strong、promo-orange、promo-yellow、member-green | 不变 | 色标都是饱和彩色，彩色不变 |

**推不出（unresolved）7 个**——先取最接近规则的取值，等设计负责人定（不编造）：

| 语义颜色 | 暂取 | 理由 |
|---|---|---|
| overlay.mask、bg.mask | `rgba(0,0,0,0.5)` 不变 | 对照表没有遮罩；黑色遮罩叠在更深的内容上仍起压暗作用，要不要加深（如 60%）待定 |
| status.warning-border | `#735520`（rank-gold.850） | 对照表没有黄色系；浅色 `#FFD86E` 与对照表里同为描边的 `#E3CA9E` 最近（ΔE 11.66） |
| status.warning-subtle | `#392A1C`（orange.900） | 浅色 `#FFF9E5` 与对照表里的橙色浅底 `#FFF8F2` 最近（ΔE 6.28） |
| member.text | `#006600` 不变 | 规则「文字颜色需特殊处理」；按彩色不变保留，但在夜间卡片底 `#1A1A1A` 上对比度约 2.40:1（会员绿 `#218F47` 也只有约 4.21:1） |
| gradient.member-green-deep、gradient.member-gold | 不变 | 一个本身很深、一个首端接近浅底，彩色不变还是按浅底变暗推不出；目前没有组件渲染它们 |

## 4. 构建与产物（`packages/tokens/scripts/build.ts`）

tokens.css 的结构（`dark-mode.test.ts` 钉住顺序与内容）：

```
:root { …浅色… }                                   与改动前逐字节相同
/* app 自己的深色（文档站外壳等）… */
[data-theme="dark"] { --docs-…（20 条，与改动前逐字节相同） }
/* 组件与语义的深色… */
[data-theme="dark"] { --color-…（22 条） }
/* 跟随系统… */
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { 同上 22 条 } }
```

- 裁定 1 的实现：模式覆盖按层级分开输出。app 层级（`src/app/*.dark.json`，即文档站外壳）只进 `[data-theme]` 块；组件与语义层进 `[data-theme]` 块，
  dark 模式再原样进跟随系统块。`:root:not([data-theme="light"])` 的优先级（0,2,0）高于 `[data-theme="dark"]`（0,1,0），两块取值相同，不冲突；
  显式 `data-theme="light"` 让跟随系统块不匹配。
- 文档站外壳不受组件暗色影响：`docs.dark.json` 里 `docs.color.stage` 原来引用 `color.bg.card`，语义卡片底有了深色取值后会跟着变成 `#1A1A1A`
  （中间状态的 RED 见 `red/docs-stage.txt`、`red/tokens-stage.txt`）；改为引用原始白 `color.white.1000`，取值仍是 `#FFFFFF`，文档站深色块逐字节不变。
- 顺手修了一处潜在错误：模式覆盖块里渐变的 CSS 值原来不传角度，会算出 `linear-gradient(undefineddeg, …)`；现在沿用浅色那一条的角度（夹具测试）。
  D1 的 8 个渐变夜间都不变，没有输出渐变行；D2 若给渐变写深色取值会用到。
- 组件值目前都直接引用原始色或写字面值，没有一个引用变色的语义颜色，所以组件值在 D1 一条都没有跟着变深（这是 D2 的事）。

**浅色产物不变**（与改动前的 dist 逐文件比对）：

| 产物 | 结果 |
|---|---|
| tokens.css `:root` 块 | 逐字节相同 |
| tokens.css 文档站深色块 | 声明逐字节相同（前面多一行注释） |
| theme.css、docs-cjk-fonts.css、numeric.js/.d.ts | 逐字节相同 |
| figma/component.json、composite.json、composite-checklist.md | 逐字节相同 |
| figma/primitive.json | 只新增 12 个原始色，原有条目不变 |
| figma/semantic.json | 只多了 `modes.dark`，其余（含 `modes.light`）不变 |
| tokens.json | 新增 12 个原始色；原有条目除 `modes` 外不变 |
| index.js | `vars` 不变；`values` 多 12 个原始色 |
| primitives.css | 只新增 12 行 |

结构性守卫：`dark-mode.test.ts` 把源目录复制一份、删掉 `color.dark.json` 再构建，`:root` 块、文档站深色块、primitives.css、theme.css、
Figma 回写（去掉 `modes`）都与真实构建逐字节相同。286 张浅色截图基准一张没变（ui/biz/blocks 浏览器测试全部通过，`git status` 没有改动的 png）。

## 5. 治理阶段 6（`tools/governance/src/seeds-phase6.ts`）

- 工具本身已支持任意阶段号（`--phase 6`、pending/decisions 文件按阶段号命名），不用改 CLI；新增 `seeds-phase6.ts`，`SEEDS[6]` 与阶段 1 一样挂 getter 懒加载。
- 两项都是动态项：detail 从组件与语义层的 `*.dark.json`（按 `darkBasis` 分类，缺依据直接报错）与 tokens.json 生成，digest 按 detail 算；
  漂移守卫 `repo-drift.test.ts` 的阶段循环加了 6。D2 写的 `<组件>.dark.json` 会自动并进来。app 层级的 `docs.dark.json` 不算。
- 说明按 P7 写现状、选项、建议、决定前的做法：
  - `tokens.darkPalette`（暗色原始色与语义映射）：12 个新原始色与 32 个按对照表取值的语义颜色；选项 A 认可现状 / B 复用的四个夜间值改按对照表原值登记新档位 / C 调整命名或个别取值；建议 A。
  - `tokens.darkDerived`（对照表里没有的暗色取值）：按规则推出 12、推不出 7，逐条带理由；建议先看推不出的 7 条。
- 用 CLI 写入：`pnpm governance seed --phase 6`（新建 `governance/pending/phase-6.json`）；新原始色都标暂定，阶段 1 的 `tokens.provisional`
  名单从 821 个变成 833 个，`pnpm governance seed --phase 1` 重新写入（只有这一项的 summary 数字、detail、digest 变了）。
- `pnpm governance check --phase 6`：「阶段 6 还有 2 条待确认」，列出 `tokens.darkDerived`、`tokens.darkPalette`，非零退出。阶段 0–5 的 check 输出除阶段 1 名单数字外不变。

## 6. 测试

### 新增

| 文件 | 用例 | 内容 |
|---|---|---|
| `packages/tokens/test/dark-mode.test.ts` | 17 | 对照表与预期表（51 条）、12 个新原始色、对照表每个夜间值都有着落、色阶单调、darkBasis 与计数、tokens.css 四块结构、跟随系统块与深色块逐行相同、去掉 color.dark.json 的结构性比对、Figma 回写的 modes |
| `packages/tokens/test/build.test.ts` | +3 | 夹具：组件/语义进两块、app 只进 `[data-theme]` 且排最前（逐字节）；只有 app 有深色时不产出跟随系统块；渐变深色取值带角度 |
| `packages/ui/test/browser/dark-mode-tokens.test.tsx` | 6 | 真实 Chromium 里四种组合的层叠：系统浅/深 × 不写/写 light/写 dark；`--docs-*` 不跟随系统。不在整页模拟系统深色（会影响同页并行的截图测试），改在独立 iframe 里把媒体条件换成 all，媒体条件原文另外断言 |
| `tools/figma/test/dark-palette.test.ts` | 3 | 说明里写的色差按 ΔE2000 复算：4 处复用 < 2 且确实引用；12 个新原始色与最近原始色的色差与说明一致且 ≥ 2 |
| `tools/governance/test/seeds-phase6.test.ts` | 7 | 两项的形状、P7、digest、detail 清单（12 / 32 / 12 / 7）、懒加载、`seed --phase 6` 后 `check --phase 6` 列出两项 |
| `tools/structure/test/figma-nodes.test.ts` | +1 | 现行内容里写在 `J8ggVhfJYKHceGctw21hOo` 后面的节点都在清单里且属于这个文件 |
| `tools/governance/test/repo-drift.test.ts` | +1 | 阶段循环加 6 |

### 对既有断言的改动（都没有放宽）

1. `packages/tokens/test/build.test.ts`「语义颜色条目都带 modes.light」：`expect(textPrimary.modes).toEqual({ light: value })` 改为
   `modes.light === value` 且 `modes` 的键恰好是 `['dark', 'light']`。原断言隐含「只有 light」，D1 起有了 dark；键集合仍是精确比较，dark 的值由 dark-mode.test.ts 钉住。
2. `apps/docs/test/docs-tokens.test.ts`「tokens.css 的 [data-theme="dark"] 覆盖块只覆盖 --docs-* 变量」改为「第一个 [data-theme="dark"] 块（文档站外壳）只覆盖 --docs-*；
   组件与语义的深色块、跟随系统块里没有 --docs-*」：原断言（第一块含 `--docs-color-bg`、全是 `--docs-*`）保留，另加恰好两个 `[data-theme="dark"]` 块、
   第二块与跟随系统块非空且不含 `--docs-*`。
3. `tools/structure/test/figma-nodes.test.ts`「清单本身格式正确」：已知文件 key 由两个改为三个（加 `J8ggVhfJYKHceGctw21hOo`），标题措辞随之改。
4. `tools/governance/test/repo-drift.test.ts`：阶段循环 `[0..5]` → `[0..6]`（增）。
5. 自己新写、还没变绿前改过的一条：`dark-mode.test.ts` 原写「引用了变色语义颜色的组件值跟着出现在深色块里」并要求至少 1 条——实测组件值都不引用语义颜色，
   这个前提在 D1 不成立。改为「有夜间取值的组件值都在深色块里，且深色块里除语义颜色外的行数恰好等于有夜间取值的组件值个数」（D1 时为 0，D2 补上后自动生效）；
   机制本身由 build.test.ts 的「模式必须穿透别名」夹具钉住。

### RED → GREEN

先写测试、跑出失败，再实现。原始输出在 `red/`：

| 范围 | RED |
|---|---|
| tokens（dark-mode + build） | 9 failed、9 skipped（color.dark.json 不存在、产物没有新块、夹具不分块、渐变 `undefineddeg`） |
| ui 浏览器 | 6 failed |
| tools/figma dark-palette | 3 failed |
| governance | 5 failed（seeds-phase6） |
| structure figma-nodes | 2 failed |
| docs docs-tokens | 1 failed |
| 中间状态（加了 color.dark.json、还没改 docs.dark.json） | docs「组件画布 stage 两个主题下都是白色」与 tokens「文档站深色块逐字节相同」各 1 failed |

夹具「只有 app 层级有深色时不产出跟随系统块」在 RED 时就通过（改动前本来只有一个块），作为守卫保留。失败截图已删除。

GREEN（`green-tests.txt`）：`pnpm -r --workspace-concurrency=1 run test`——tokens 338、ui 1683（含浏览器测试与 179 张截图基准）、governance 108、token-lint 125、biz 373、
figma 347、blocks 1167、page 469、structure 1370 全部通过；apps/docs 1271/1272，唯一失败的是文件监听竞态用例 `manifest-fields-plugin.test.ts`
（与设计变量无关，单独重跑 3 次都通过）；pnpm 在 docs 后停下，export 81 单独跑通过。`pnpm -r typecheck` 通过；`pnpm lint:tokens` 537 个文件没有写死数值。

## 7. 其它门禁

- 覆盖率：tools/figma 的「重算结果与提交的最新普查 coverage.json 一致」通过——99.5%（1810/1819）、例外 41 不变（覆盖率只比浅色 `value`，原始色不参与）。
- 导出预算：每页单文件多 1444 字节（tokens.css 的两个新块）；home.html 2212 KB → 2214 KB（预算 2253 KB，余量 41 → 39 KB），其余 6 页余量都在 700 KB 以上。
  测法：同一份代码先换回改动前的 tokens.css 跑一次 `pnpm export`、再换回现在的跑一次，逐页比字节（换回后与提交的文件逐字节一致）。
- 首屏预算：`apps/docs/test/build-lazy.test.ts` 通过（只计首屏 JS，tokens.css 不在其中）。
- 现行内容不出现旧仓库名：`tools/structure` 的守卫通过。

## 8. 待设计负责人认可 / 需要主会话注意

1. **复用让三处底色与设计稿差一点**：按裁定 2（ΔE < 2 复用），页面底是 `#000000` 而不是 `#0C0C0C`、卡片底 `#1A1A1A` 而不是 `#1F1F1F`、主要文字 `#F5F5F5` 而不是 `#F9F9F9`。
   计划 D5 写的「断言页面底 `#0C0C0C`」与此冲突：要么 D5 改断言为 `color.bg.page` 的夜间值，要么设计负责人在 `tokens.darkPalette` 选 B（按原值登记新档位）。
2. **D1 单独合并会在系统深色下出现半深半浅**：不写 `data-theme` 的页面（文档站预览 iframe、导出页面、PageView）从现在起跟随系统深色，
   语义颜色变深而组件值（D2）、蒙层（D3）还没跟上。按计划在 D2–D5 完成前不要合并 main。
3. 推不出的 7 条（遮罩深浅、黄色两条、会员文字对比度、两个渐变）先按最接近规则取值，见 `tokens.darkDerived`。
4. D1 改了文档站外壳的一个源文件（`docs.color.stage` 改引用原始白，取值不变），为的是让文档站深色块逐字节不变；D5 处理画布跟随主题时会再改。

## 9. 修复轮 1：对照表的夜间值一律按原值登记（主会话裁定，提交 `8e6f177d`）

**裁定**：「ΔE2000 < 2 复用已有原始色」只适用于普查里的浅色近似值；暗色对照表是设计稿明确指定的取值，一律按原值登记——页面底 `#0C0C0C`、
卡片底 `#1F1F1F`、主要文字 `#F9F9F9`，以及其它因 ΔE 规则被并到已有原始色的夜间值，都登记成新的原始色档位，`color.dark.json` 引用它们。
第一版按补充说明第 2 条把这四个夜间值复用了已有原始色（§2、§3），现在改掉。

**新增的原始色（4 个，为何不复用：对照表是设计稿明确指定的夜间取值，不是普查量出来的近似值；色差虽小于 2，按原值登记才与设计稿逐值一致）**：

| 对照表 | 第一版 | 现在 | 与最近原始色的色差 | 档位 |
|---|---|---|---|---|
| `#1A1A1A` → `#F9F9F9`（文字颜色） | 复用 `color.neutral.50` `#F5F5F5` | `color.neutral.25` 中性色·25 | neutral.50，0.81 | 排在 50 之前，取 0 与 50 的中间档 |
| `#CCCCCC` → `#515151` | 复用 `color.neutral.700` `#4D4D4D` | `color.neutral.675` 中性色·675 | neutral.700，1.38 | 650 与 700 之间的中间档 |
| `#FFFFFF` → `#1F1F1F`（商卡背景） | 复用 `color.neutral.900` `#1A1A1A` | `color.neutral.850` 中性色·850 | neutral.900，1.57 | 800 与 900 之间的中间档 |
| `#F5F5F5` → `#0C0C0C`（页面背景） | 复用 `color.neutral.1000` `#000000` | `color.neutral.950` 中性色·950 | neutral.1000，1.93 | 900 与 1000 之间的中间档 |

四条的说明都写了出处、对应的白天取值、与最近原始色的色差，并写明「小于自动合并阈值 2，但对照表是设计稿明确指定的夜间取值，按原值登记为新档位、
不复用（自动合并只适用于普查里的浅色近似值，主会话 2026-10-09 裁定）」。

**改动的条目**：

| 条目 | 第一版 | 现在 |
|---|---|---|
| `color.text.primary`、`color.icon.primary` 夜间 | `{color.neutral.50}` `#F5F5F5` | `{color.neutral.25}` `#F9F9F9` |
| `color.bg.page` 夜间 | `{color.neutral.1000}` `#000000` | `{color.neutral.950}` `#0C0C0C` |
| `color.bg.card` 夜间 | `{color.neutral.900}` `#1A1A1A` | `{color.neutral.850}` `#1F1F1F` |
| `color.neutral.650` 说明里的最近原始色 | neutral.700，5.27 | neutral.675 `#515151`，3.89（新档位插进来之后） |
| `color.neutral.800` 说明里的最近原始色 | neutral.900，5.99 | neutral.850 `#1F1F1F`，4.42 |
| 治理项 `tokens.darkPalette` | 12 个新原始色 + 4 处复用；选项 A 认可 / B 按原值登记 / C 调整 | 16 个新原始色，没有复用；选项 A 认可 / B 调整命名或个别取值；建议 A |

其余 28 个按对照表取值的语义颜色、按规则推出的 12 个、推不出的 7 个都不变；夜间变了取值的仍是 22 个，tokens.css 字节数不变（43737，四个取值等长替换），
所以导出每页仍是多 1444 字节（home.html 2214 KB / 2253 KB）。阶段 1 的暂定清单 833 → 837，`pnpm governance seed --phase 1`、`--phase 6` 重新写入；
`pnpm governance check --phase 6` 仍是 2 条待确认。

**疑虑 8（blue.900 的档位）**：评估后不改。`#146498` 与 blue.800 `#005CC5` 明度几乎相同（L\* 40.5 / 40.7）但略深，按「排在已有最深一档之后依次取 900、950」
与红色（800 已被代码高亮占用 → 描边 900、浅底 950）同一排法；改成 850 会暗示它夹在 800 与 900 之间，而 900 又得留给浅底 `#1A2B36`，并不更清楚。
档位命名的规则写进了 `packages/tokens/README.md`「原始色补齐」：夹在两档之间取中间档，排在已有最深一档之后依次取 800、900、950。

**测试改动（先 RED，原始输出在 `red-fix1/`：tokens 7 failed、tools/figma 2 failed、governance 1 failed）**：

1. `packages/tokens/test/dark-mode.test.ts`
   - 删去复用表 `REUSED`；新原始色预期表 12 → 16（加 neutral.25、675、850、950），用例名「新登记 12 个」→「新登记 16 个」，并断言恰好 16 个；
   - 预期表里文字·主要、图标·主要、页面底、卡片底的夜间值 `#F5F5F5`、`#F5F5F5`、`#000000`、`#1A1A1A` → `#F9F9F9`、`#F9F9F9`、`#0C0C0C`、`#1F1F1F`；
   - 「对照表每个夜间值都有着落：等于某个原始色，或 ΔE < 2 而复用」→「每个夜间值都按原值登记成了原始色」（去掉复用分支，更严）；
   - 「按对照表的（spec）」去掉复用分支，一律要求夜间值等于对照表原值，并断言说明里不出现「复用」（更严）；
   - 新增「页面底、卡片底、主要文字、主要图标的夜间解析值等于对照表原值」：查 tokens.json 的解析值，也查 tokens.css 组件与语义深色块里那一行。
2. `tools/figma/test/dark-palette.test.ts`（3 条 → 2 条）
   - 「复用：说明里写的色差复算一致且小于合并阈值、确实引用那个原始色」与「#515151 复用 neutral.700 写在 tokens.darkPalette 里」两条删掉，合并成
     「不按色差复用：color.dark.json 与 tokens.darkPalette 里没有复用的说法」——第一版的前提（复用）被裁定取消；
   - 「新登记的暗色原始色」：12 → 16；原断言「与最近原始色的色差 ≥ 2（否则应该复用）」随裁定取消，改为：色差小于 2 的必须在说明里写明按原值登记、
     不复用、设计稿明确指定，且这样的恰好是 neutral.25、675、850、950 四个（名单精确比较）；说明里写的最近原始色与色差仍逐个复算。
3. `tools/governance/test/seeds-phase6.test.ts`：新原始色名单 12 → 16、summary「12 个」→「16 个」；`color.text.primary` 那一行的预期改为 `#F9F9F9（{color.neutral.25}）`，
   新增页面底、卡片底两行的预期；新增「语义颜色的行里没有『复用』」（变绿前从「整份 detail 不含『复用』」收窄到语义行：新原始色自己的说明里会写「不复用」）。

**重跑的门禁**：tokens 339（含产物新鲜度、文档站深色块逐字节相同的结构性比对）、governance 108、tools/figma 346（含覆盖率重算与提交的
coverage.json 一致：99.5%，1810/1819，例外 41）、tools/structure 1370、文档站 docs-tokens 31（文档站外壳深色块只含 `--docs-*`、组件画布两个主题下都是白色）、
ui 浏览器 dark-mode-tokens 6；`pnpm lint:tokens` 537 个文件没有写死数值；`pnpm -r typecheck` 通过；浅色产物与改动前再比一次：`:root` 块、theme.css、
Figma 组件/组合回写逐字节相同，primitives.css 只新增 16 行。没有失败截图留下。

**仍待处理的疑虑**：2 已知，D2–D5 完成前不合入 main；3（组件值在 D1 一条都没跟着变深）、4（推不出的 7 条）、5（border.subtle 按分割线规则）、
6（文档站组件画布改引用原始白）、7（既有断言的改动）照上文记录；8 见上。

## 10. 评审修复（`.superpowers/sdd/dark-mode/review-D1.md`，主会话裁定；提交 `73c436ae`）

评审结论：Spec ✅（51 个夜间值与对照表逐条一致，0 处不符），质量 Needs fixes（1 条 Important、5 条 Minor）。

### I1：嵌套元素上的 `data-theme` 也要生效（按评审推荐方案 a）

**问题**：之前只有 `[data-theme="dark"]` 与 `:root:not([data-theme="light"])`，没有任何 `[data-theme="light"]` 规则。`:root` 只作用在根节点，
嵌套元素会继承外层的深色——系统深色或 `<html data-theme="dark">` 下，嵌套 `<div data-theme="light">` 仍是深色；写 dark 却生效，两边不对称。
`PageView`（计划 D3 让它写 `data-theme`）在文档站、导出查看器、宿主应用里都不是文档根节点。

**改动**（`packages/tokens/scripts/build.ts`）：在组件与语义的深色块、跟随系统块之后，再写一块

```
/* 显式浅色：嵌套元素上写 data-theme="light" 时用回浅色取值，压住外层的深色与系统深色 */
[data-theme="light"] { …22 个有深色取值的组件与语义变量，取值就是 :root 里那一行… }
```

- 优先级：`[data-theme="light"]` 与 `[data-theme="dark"]` 同为 (0,1,0)，不会同时命中同一个元素，先后无关；`:root:not([data-theme="light"])` (0,2,0) 只命中根节点。
  所以写在哪个元素上就管哪棵子树，最近的 `data-theme` 说了算。
- 只含组件与语义变量；文档站外壳的 `--docs-*` 仍只由 `<html data-theme>` 决定（不加进这块）。
- `:root` 块、文档站深色块与改动前（`5c3f70b3`）逐字节相同（再比过一次）；浅色截图基准不变（ui 1691、biz 373、blocks 1167 全部通过，没有改动的 png）。
  文档站浅色模式下 `<html data-theme="light">` 会命中这块，取值与 `:root` 相同，没有可见变化（文档站全套 1272 条通过）。

**浏览器测试**（`packages/ui/test/browser/dark-mode-tokens.test.tsx`，6 → 14 条，新增 8 条，读最里层嵌套元素上的变量）：

| 场景 | 预期 | RED 时 |
|---|---|---|
| 系统深色、根不写、嵌套 light | 浅色 | 失败 |
| 系统浅色 / 深色、外层 light、嵌套 dark | 深色 | 通过（原来就对） |
| 系统浅色 / 深色、外层 dark、嵌套 light | 浅色 | 两条都失败 |
| 系统浅色 / 深色、外层 dark、嵌套 light、再嵌套 dark | 深色 | 通过 |
| 外层 dark、嵌套 light 时的 `--docs-*` | 仍是深色（显式浅色块只含组件与语义变量） | 通过 |

**导出体积**：同一份代码先用改动前（`028b00cd`）的 tokens.css、再用改动后的各跑一次 `pnpm export`，逐页比字节：7 个页面每页都多 **714 字节**（压缩后；
未压缩的 tokens.css 多 938 字节，这块本身 817 字节）。home.html 2214 KB / 2253 KB，余量 39 KB（KB 取整后与上次相同）；D1 全部改动合计每页多 2164 字节。

### Minor

- **M1**（已改）：会员文字说明里的对比度按夜间卡片底 `#1F1F1F` 更正为 `#006600` 约 **2.28:1**、`#218F47` 约 **3.99:1**（原来按 `#1A1A1A` 算的 2.40、4.21 已过时），
  `packages/tokens/README.md` 同步。新增测试按当前卡片底的夜间解析值现算对比度，与说明里的数字比对，以后卡片底再变就会失败。
- **M2**（已改）：`color.text.inverse`、`color.icon.inverse`、`color.border.subtle` 三条的白天取值对照表里有，只是按用途故意没照表取。源文件给这三条加
  `$extensions["com.ddmc"].darkSpecOverride`（被偏离的那一行：`#FFFFFF → #1F1F1F`、`#FFFFFF → #1F1F1F`、`#F5F5F5 → #0C0C0C`）。新增测试：白天取值在表里、却没标 spec 的
  必须写这个字段，不在表里的不许写，名单恰好这三条。`tokens.darkDerived` 的标题改为「没有照对照表逐值取的暗色取值」；摘要单独点出这 3 条与被偏离的行，并写清
  「浅色取值与对照表某一行色差小于 2 时归到这一行」只用来找对照表的行（`color.member.subtle`），夜间值仍取那一行的原值，与暗色色板不按色差复用不矛盾；
  detail 里这 3 行多写「（对照表有 X → Y，按用途没照它取）」。用 `pnpm governance seed --phase 6` 重新写入（阶段 1 重新 seed 后没有变化）。
- **M3**（记录，交给 D5）：文档站主页面的 `<html>` 总带 `data-theme`，文档站切到深色时 `--color-*` 已在主页面变深：设计变量页的语义色块（`ColorPalette.tsx` 用
  `var(--color-*)`）会显示夜间值，旁边的文字（`TokenRow.tsx` 的 `formatTokenValue`）却还是浅色取值；预览 iframe 的根节点不写 `data-theme`，系统深色时会半深半浅。
  D5 的清单要包含设计变量页色块的显示。
- **M4**（顺手做了）：新增守卫：不是 `*.dark.json` 的源文件里，任何取值都不许引用暗黑模式新登记的 16 个原始色（说明里带 `J8ggVhfJYKHceGctw21hOo` 的），
  免得以后在浅色里把 neutral.850 误当 neutral.900 用。现在 0 处。
- **M5**（记录）：blue.900 比 blue.800 只暗约 1%（相对亮度 0.1154 / 0.1168），色阶单调测试刚好通过；以后调整 blue.800（文档站代码高亮色）时这条测试可能翻转。

### 测试改动

- `packages/tokens/test/build.test.ts`：夹具「组件/语义进两块、app 只进 `[data-theme]`」的逐字节预期在末尾加上显式浅色块（用例名随之改）；
  「只有 app 层级有深色时」加断言「也没有 `[data-theme="light"]` 块」。
- `packages/tokens/test/dark-mode.test.ts`（339 → 343 条）：块顺序预期加第五块 `[data-theme="light"]`；「没有 `--docs-*`」的检查扩到显式浅色块；新增：显式浅色块与深色块
  是同一组变量、同样顺序、取值都等于 `:root` 里那一行；`darkSpecOverride` 名单；会员文字对比度现算；M4 守卫。
- `apps/docs/test/docs-tokens.test.ts`：同一条用例加断言——显式浅色块存在、非空、没有 `--docs-*`（原断言都保留，`[data-theme="dark"]` 块仍恰好两个）。
- `tools/governance/test/seeds-phase6.test.ts`（108 → 109 条）：新增 `tokens.darkDerived` 摘要点名 3 条、detail 里这 3 行写出被偏离的行、写清色差小于 2 只用于找对照表的行。
- 没有放宽任何断言。

**RED**（原始输出在 `red-fix2/`）：tokens 6 failed（块顺序、`--docs-*` 检查、浅色块、夹具逐字节、`darkSpecOverride`、对比度）、ui 浏览器 3 failed（三个嵌套 light 场景）、
governance 1 failed、docs-tokens 1 failed。M4 守卫在 RED 时就通过（作为守卫保留）。失败截图已删除。

**重跑的门禁**：tokens 343（含产物新鲜度与「去掉 color.dark.json」结构性比对）、`pnpm lint:tokens`（537 个文件没有写死数值）、`pnpm -r typecheck`、ui 浏览器 dark-mode-tokens 14、
ui 1691 / biz 373 / blocks 1167（含 286 张截图基准）、文档站全套 1272（含 docs-tokens 31，文档站深色块逐字节不变）、governance 109、`pnpm governance check --phase 0..6`
（阶段 0–3 是原有的待确认项，4、5 没有待确认项，6 是 2 条，都没有漂移提示）、tools/figma 346（覆盖率重算与提交的 coverage.json 一致：99.5%，1810/1819，例外 41）、
tools/structure 1370、导出 7 页都在预算内。

