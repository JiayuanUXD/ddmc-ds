# @ddmc-ds/tokens

设计变量包。源文件是 DTCG 格式的 JSON（`src/{primitive,semantic,component}/`），用 [Style Dictionary](https://styledictionary.com/) 5 构建出 `dist/` 下的 CSS 变量、Tailwind v4 主题、TS 常量、设计变量清单与 Figma 回写文件。

**本包的全部取值都标了 `provisional: true`**：暂定值来自旧仓库 `~/App/ddds`（`src/tokens/colors.ts`、`DESIGN.md`、商详相关组件与楼层源码），在阶段 0 的 Figma 普查与设计负责人确认完成之前使用。阶段 2 会用普查结果统一复核并清除这个标记；由于组件只引用设计变量，取值调整不需要改组件代码。

## 目录结构

```
src/
  primitive/    原始值：color.json、dimension.json、typography.json
  semantic/     语义值：color.json（含 gradient.*）、typography.json（text.*）、
                space.json、size.json、radius.json、shadow.json、z.json、opacity.json、blur.json、layout.json
  component/    组件值（本阶段为空，占位 .gitkeep；组件迁移任务按需在此新增文件）
scripts/
  build.ts      构建脚本，导出 build({ srcDir, outDir })，命令行直接执行会用 src/ → dist/
dist/           构建产物（提交进仓库，见下）
```

## 使用

```ts
import { vars, values } from '@ddmc-ds/tokens'
import '@ddmc-ds/tokens/tokens.css'   // :root 下的语义值 + 组件值（CSS 变量，取值已解析）
import '@ddmc-ds/tokens/theme.css'    // Tailwind v4 @theme 主题 + 工具类
import '@ddmc-ds/tokens/primitives.css' // 原始值 CSS 变量（只给文档站设计变量页用）
import tokensManifest from '@ddmc-ds/tokens/tokens.json' // 设计变量清单（共享接口 A）

vars.color.text.primary   // "var(--color-text-primary)"
values.color.text.primary // "#1A1A1A"
values.primitive.color.green['500'] // "#00B740"
```

`vars` 只含语义值与组件值（组件代码应该只用这一层）；`values` 含全部层级解析后的取值，并额外有 `primitive`/`semantic`/`component` 三个顶层分组，供工具、文档站、回写等场景使用。

## 构建

```bash
pnpm tokens:build        # 根目录，等价于 pnpm --filter @ddmc-ds/tokens run build
cd packages/tokens && pnpm run build   # 包内直接跑
```

`dist/` 已提交进仓库（`.gitignore` 用 `!packages/tokens/dist/` 排除在 `dist/` 的全局忽略规则之外），其他包直接消费构建产物，不需要在自己的构建流程里跑一遍 tokens 的构建。`packages/tokens/test/build.test.ts` 有一条产物新鲜度测试，`pnpm --filter @ddmc-ds/tokens test` 会检查提交的 `dist/` 与重新构建的结果逐文件一致（忽略 `generatedAt`）——改了 `src/` 或 `scripts/build.ts` 之后记得重新跑构建再提交。

## 旧仓库 → 新设计变量：颜色映射表

来源：`~/App/ddds/src/tokens/colors.ts`（全部分组）。中性色、白色透明、各强调色的阶梯映射规则见阶段方案 §2；本表逐个列出实际取值。

### 中性色 `dark.*` → `color.neutral.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `dark.black` | `color.neutral.1000` | `#000000` |
| `dark.black90` | `color.neutral.900` | `#1A1A1A` |
| `dark.black70` | `color.neutral.700` | `#4D4D4D` |
| `dark.black50` | `color.neutral.500` | `#808080` |
| `dark.black30` | `color.neutral.300` | `#B3B3B3` |
| `dark.black20` | `color.neutral.200` | `#CCCCCC` |
| `dark.black10` | `color.neutral.100` | `#E6E6E6` |
| `dark.black4` | `color.neutral.50` | `#F5F5F5` |
| （组件内联，非 colors.ts 分组）弹窗/半屏面板遮罩 `rgba(0,0,0,0.5)` | `color.neutral.1000-a50` | `rgba(0,0,0,0.5)` |

### 白色系 `light.*` → `color.white.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `light.white` | `color.white.1000` | `#FFFFFF` |
| `light.primary` | `color.white.1000-a93` | `rgba(255,255,255,0.93)` |
| `light.secondary` | `color.white.1000-a65` | `rgba(255,255,255,0.65)` |
| `light.tertiary` | `color.white.1000-a35` | `rgba(255,255,255,0.35)` |
| `light.background` | `color.white.1000-a10` | `rgba(255,255,255,0.10)` |
| `light.quaternary` | `color.white.1000-a02` | `rgba(255,255,255,0.02)` |

### 主绿（品牌）`accentGreen.*` → `color.green.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentGreen.pressed` | `color.green.700` | `#00992B` |
| `accentGreen.primary` | `color.green.500` | `#00B740` |
| `accentGreen.hover` | `color.green.400` | `#21CC46` |
| `accentGreen.opacity50` | `color.green.300` | `#80DB9F` |
| `accentGreen.opacity30` | `color.green.200` | `#B3E9C6` |
| `accentGreen.opacity9` | `color.green.500-a9` | `rgba(0,183,64,0.09)` |
| `accentGreen.opacity5` | `color.green.50` | `#F2FBF5` |

### 蓝 `accentBlue.*` → `color.blue.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentBlue.pressed` | `color.blue.700` | `#0088DF` |
| `accentBlue.primary` | `color.blue.500` | `#009BFF` |
| `accentBlue.hover` | `color.blue.400` | `#33AFFF` |
| `accentBlue.opacity50` | `color.blue.300` | `#80CDFF` |
| `accentBlue.opacity30` | `color.blue.200` | `#B3E1FF` |
| `accentBlue.opacity5` | `color.blue.50` | `#F2FAFF` |

### 橙 `accentOrange.*` → `color.orange.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentOrange.pressed` | `color.orange.700` | `#EA7000` |
| `accentOrange.primary` | `color.orange.500` | `#FF7A00` |
| `accentOrange.hover` | `color.orange.400` | `#FF9633` |
| `accentOrange.opacity50` | `color.orange.300` | `#FFBC80` |
| `accentOrange.opacity30` | `color.orange.200` | `#FFD7B3` |
| `accentOrange.opacity5` | `color.orange.50` | `#FFF8F2` |

### 红 `accentRed.*` → `color.red.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentRed.pressed` | `color.red.700` | `#EC1212` |
| `accentRed.primary` | `color.red.500` | `#FF3133` |
| `accentRed.hover` | `color.red.400` | `#FF5F5F` |
| `accentRed.opacity50` | `color.red.300` | `#FF9899` |
| `accentRed.opacity30` | `color.red.200` | `#FFC1C2` |
| `accentRed.opacity20` | `color.red.150` | `#FFD6D6` |
| `accentRed.opacity5` | `color.red.50` | `#FFF5F5` |

### 黄 `accentYellow.*` → `color.yellow.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentYellow.pressed` | `color.yellow.700` | `#D28C11` |
| `accentYellow.primary` | `color.yellow.500` | `#FFB51C` |
| `accentYellow.hover` | `color.yellow.400` | `#FFC745` |
| `accentYellow.scale3` | `color.yellow.300` | `#FFD86E` |

只有 4 档，没有 200/50——旧仓库本来就没有再往下的取值。

### 会员绿（绿卡价）`accentGreen2.*` → `color.member-green.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentGreen2.pressed` | `color.member-green.700` | `#006600` |
| `accentGreen2.primary` | `color.member-green.500` | `#218F47` |
| `accentGreen2.hover` | `color.member-green.400` | `#3DA55E` |
| `accentGreen2.scale3` | `color.member-green.300` | `#5EBC79` |
| `accentGreen2.scale4` | `color.member-green.200` | `#86D299` |
| `accentGreen2.scale5` | `color.member-green.100` | `#B4E9BF` |
| `accentGreen2.scale6` | `color.member-green.50` | `#EFF7F2` |

### 榜单金 `accentGold.*` → `color.rank-gold.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentGold.brown1` | `color.rank-gold.900` | `#55331D` |
| `accentGold.brown2` | `color.rank-gold.800` | `#955931` |
| `accentGold.pressed` | `color.rank-gold.600` | `#AF8049` |
| `accentGold.primary` | `color.rank-gold.500` | `#D0A874` |
| `accentGold.primary2` | `color.rank-gold.300` | `#E3CA9E` |
| `accentGold.hover` | `color.rank-gold.200` | `#F6EACE` |
| `accentGold.hover2` | `color.rank-gold.50` | `#FFF9E8` |

**决策**：这一组有 7 个取值，比标准的 pressed/primary/hover/opacityNN 模式多出 `brown1`/`brown2`/`primary2`/`hover2`。阶段方案只规定了标准模式的映射，没有覆盖这四个。按明暗顺序排列后手工分配到 900/800/600/500/300/200/50（跳过 700/400/100/中间空档），保持 `primary→500`、其余按明暗单调排列。阶段 2 普查后可以调整。

### 会员金 `accentGoldMember.*` → `color.member-gold.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentGoldMember.gold1` | `color.member-gold.500` | `#D29F24` |
| `accentGoldMember.gold2` | `color.member-gold.300` | `#F0CB72` |
| `accentGoldMember.gold3` | `color.member-gold.200` | `#FFE3A0` |
| `accentGoldMember.gold4` | `color.member-gold.50` | `#FFECBE` |

只有 4 档（gold1 最深，做 `primary` 角色取 500；其余按明暗分配 300/200/50，跳过 100）。

### 其它

| 旧名 | 新路径 | 值 | 说明 |
|---|---|---|---|
| `special.memberAux1`（会员辅助色-1） | `color.member-aux.900` | `#0D2B2C` | 独立色相，未与 `member-green` 合并（Figma 分组不同），本阶段未接到任何语义值上 |

### 渐变 `gradient.*` / `memberGradient.*` → `gradient.*`（语义层，`$type: gradient`）

| 旧名 | 新路径 | 值（首色 → 尾色） | 说明 |
|---|---|---|---|
| `gradient.green02` | `gradient.brand` | `#24D64E` → `#2DBA59` | 按钮 Primary 类型渐变，已核对与「按钮」组件代码一致 |
| `gradient.red01` | `gradient.promo-red` | `#FF5758` → `#EF3D3E` | |
| `gradient.red02` | `gradient.promo-red-strong` | `#FF5F5F` → `#FF3333` | |
| `gradient.orange02` | `gradient.promo-orange` | `#FF9633` → `#FF7A00` | |
| `gradient.yellow` | `gradient.promo-yellow` | `#FFC745` → `#FFB51C` | |
| `memberGradient.green1` | `gradient.member-green-deep` | `#075A57` → `#071919` | 会员绿渐变色-1 |
| `memberGradient.green2` | `gradient.member-green` | `#128840` → `#128840` | 会员绿渐变色-2，旧值首尾同色，原样保留 |
| `memberGradient.gold1` | `gradient.member-gold` | `#FFE4A1` → `#E9BF5D` | 会员金渐变色-1 |

渐变的两个色标不是别名（不引用 `color.*` 色阶）：旧仓库这些渐变色标本身就不精确落在对应色相的阶梯上（例如 `gradient.green02` 的 `#24D64E`/`#2DBA59` 都不等于 `color.green.400`/`.500`），直接保留字面值更准确。

### 曾计划保留为组件局部常量、后改为组件值的颜色

`标题前标签`（TitleTag）组件里的 `FRENZY_RED`（疯抢）、`TREND_ORANGE`（趋势）、`BABY_PINK`（宝妈严选）、`SELECT_GOLD`（叮咚心选）、`BRAND_DARKRED`（美麒麟）、`NEW_FROM`/`NEW_TO`（新品渐变）等，色板里都没有精确对应的色阶（旧仓库自己的注释写明「Figma 专属值 — 与色板无精确对应，定义为局部常量」）。**本节曾经的结论——沿用旧仓库 `CLAUDE.md` 的局部常量例外条款、不登记进 tokens 包——在 Task 4 review 中被推翻**：新仓库架构方案 §3.5 明确「不设局部常量例外：确实需要的特殊值，登记为组件值」，旧仓库的例外条款不是新仓库的权威依据。这些取值现已登记为 `packages/tokens/src/component/title-tag.json` 的 `title-tag.color.frenzy`/`.trend`/`.baby`/`.select`/`.brand-darkred`/`title-tag.gradient.new`（组件内通过 `vars.titleTag.color.*`/`vars.titleTag.gradient.new` 引用），`PRESALE_GREEN`（预售）本就与 `color.brand.default` 精确相等，引用语义值即可，未单独登记。

## 语义颜色一览

| 语义路径 | 引用 | 值 |
|---|---|---|
| `color.text.primary/secondary/tertiary/disabled/inverse` | `neutral.900/700/500/300` 与 `white.1000` | 对应 DESIGN.md 颜色使用原则的文字层级 |
| `color.text.brand`、`color.text.price` | 别名 `color.brand.default`、`color.price.default` | 见下方「工具类冲突」说明，不单独生成工具类 |
| `color.bg.page/card` | `neutral.50`、`white.1000` | 对应 DESIGN.md `bg-page`/`bg-card` |
| `color.bg.brand`、`color.bg.brand-subtle` | 别名 `color.brand.default`/`.subtle` | `bg.brand-subtle` 单独生成 `bg-brand-subtle`（先出现，见下） |
| `color.bg.mask` | 别名 `color.overlay.mask` | |
| `color.border.default/subtle` | `neutral.100`、`neutral.50` | |
| `color.border.brand` | 别名 `color.brand.default` | |
| `color.icon.*` | 与 `color.text.*` 平行 | |
| `color.brand.default/pressed/subtle` | `green.500/700/50` | |
| `color.price.default` | `red.500` | 旧仓库「价格」组件用红色（`text-accent-red-primary`），价格用红色而非绿色 |
| `color.price.member` | `member-green.500` | 旧仓库 `accentGreen2` 注释明确写「会员 (绿卡价)」，会员价用会员绿 |
| `color.status.success` | `green.500` | 旧仓库没有独立的成功色，沿用品牌绿 |
| `color.status.warning/error/info` | `yellow.500`/`red.500`/`blue.500` | 与 DESIGN.md `warning`/`danger`/`info` 一致 |
| `color.member.default/pressed/subtle/gold/text` | `member-green.500/700/50`、`member-gold.500`、`member-green.700` | |
| `color.overlay.mask` | `neutral.1000-a50` | 旧仓库「弹窗」「半屏面板」两处遮罩都是 `rgba(0,0,0,0.5)`；**没有采用阶段方案 §2 建议的默认值 0.6**，以 ddds 实际值为准 |

**工具类冲突与解决**：`color.text.brand`/`color.bg.brand`/`color.border.brand`/`color.text.price` 分别与 `color.brand.default`/`color.price.default` 是完全同值的别名。按阶段方案 §3.3，`brand`/`price`/`status`/`member`/`overlay` 生成 `text-`/`bg-`/`border-` 三种工具类，`text`/`bg`/`border`/`icon` 各自也生成一种——这两条规则在 `brand`/`price` 上会撞出同名工具类（比如 `color.text.brand` 想要 `text-brand`，`color.brand.default` 也想要 `text-brand`）。构建脚本按「先到先得」（按变量路径的字母序）分配工具类归属，`color.brand.*`/`color.price.*` 侧胜出，`color.text.brand`/`color.text.price`/`color.bg.brand`/`color.border.brand` 不再单独生成工具类（`tokens.json` 里对应条目没有 `utilities` 字段），但变量本身仍然存在，可以在需要区分语义的地方直接用 `vars.color.text.brand`。`color.bg.brand-subtle`（字母序上先于 `color.brand.subtle`）拿到了 `bg-brand-subtle`，`color.brand.subtle` 只保留 `text-brand-subtle`/`border-brand-subtle`。

## 字体、间距、圆角、阴影等其它取值

- 字体：`~/App/ddds/DESIGN.md` 的 typography 段全量迁移（`font.family.*`、`font.size.*`、`font.line-height.*`、`font.weight.*` 原始值；`text.<standard|header|paragraph|strike|price>.<字号>` 语义组合，共 34 个）。
- 间距/尺寸/圆角：`dimension.<n>` 取 DESIGN.md 的 spacing（`0/2/3/4/5/6/8/9/10/12/14/15/16/18/20/24/28/30/32/36/42/44/72`）与 rounded（`0/2/4/6/8/12/16/18/24/36`，均已含在上面）取值，并入 Task 4–9 要迁移的 ddds 商详组件与楼层源码中出现的像素值（按钮高度 20/30/42、Tag 内边距、Cell 间距、优惠券卡片内部尺寸中「明显是通用刻度」的部分等）；另加 `0.5`（几乎所有 0.5px 描边）与 `1.5`（标题前标签小尺寸内边距）两个小数值，编码为 `dimension.0-5`/`dimension.1-5`。`space.<n>`/`size.<n>`/`radius.<n>` 对每个 `dimension.<n>` 都生成对应别名。
  - **未纳入的一次性数值**：优惠券卡片内部布局（`99`/`102`/`69`/`71`/`78` 等）、标题栏侧栏宽度 `125`、HomeIndicator 横条 `134×5`、状态栏高度 `59`（mockup 专用）等属于单个组件的专属结构尺寸，不具备跨组件复用价值，本阶段没有拉入共享的 `dimension` 阶梯，留给对应组件迁移任务时登记为组件值（`packages/tokens/src/component/`）。
  - `radius.smoothing`：旧仓库 `src/utils/squircle.ts` 只导出了三个尺寸的精确 SVG 路径（`SQUIRCLE_18/22/26`），没有单独的数值型「平滑度」常量。取 Figma/iOS「连续圆角」通行默认值 `0.6`（60%）作为暂定值。
- 阴影：`shadow.level-1..4`，直接取 DESIGN.md 的四级投影。
- 层级：`z.base/sticky/overlay/sheet/toast` = `0/10/100/200/300`，阶段方案 §2 给定的固定值（与 ddds 组件内联的 z-index 无对应关系）。
- 透明度：`opacity.disabled` = `0.4`（旧仓库「按钮」组件 disabled 态）；`opacity.mask` = `0.5`（旧仓库弹窗/半屏面板实际值，不是阶段方案建议的 0.6）。
- 模糊：`blur.glass` = `9.7px`（旧仓库「商品主图区」锚点胶囊）。
- 版式：`layout.screen.width` = `375px`、`layout.safe-area.top` = `44px`、`layout.safe-area.bottom` = `34px`（与 HomeIndicator 组件高度一致）。

## Tailwind 主题（`dist/theme.css`）

严格按阶段方案 §3.3：`@theme { --*: initial; … }` 清空默认主题，`--spacing-*` 收 `space`/`size` 阶梯与带用途间距的并集，`--radius-*`/`--shadow-*`/`--blur-*` 各自一个命名空间，颜色不进 `--color-*`（避免 `text-text-primary` 这种重复），改用手写的 `@utility`。唯一的例外是 `--font-base`/`--font-price`：`font.family.*` 没有语义层（本来就不存在 `font` 类别的语义值，见 `docs/conventions/naming.md` §2.2），但 §3.3 的 theme.css 骨架明确要求 `--font-<名>`，因此这两个变量直接从原始值进入 `theme.css`（`tokens.css`/`vars` 仍然完全不含它们，`values.primitive.font.family.*` 是唯一能拿到解析值的地方）。

## Figma 回写文件（`dist/figma/variables.json`）

`{ collections: { Primitive, Semantic, Component } }`，每个集合内是斜杠路径为键的扁平条目。语义值与组件值的 `$value` 保留别名写法（如 `"{color.green.500}"`），原始值集合里是解析后的字面量。渐变的两个色标不是别名（见上），因此语义集合里 `gradient.*` 条目的 `$value` 是字面量数组，不是别名字符串。
