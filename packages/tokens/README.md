# @ddmc-ds/tokens

设计变量包。源文件是 DTCG 格式的 JSON（`src/{primitive,semantic,component,app}/`），用 [Style Dictionary](https://styledictionary.com/) 5 构建出 `dist/` 下的 CSS 变量、Tailwind v4 主题、TS 常量、设计变量清单与 Figma 回写文件。

**本包的全部取值都标了 `provisional: true`**：暂定值来自旧仓库 `~/App/ddds`（`src/tokens/colors.ts`、`DESIGN.md`、商详相关组件与楼层源码），在阶段 0 的 Figma 普查与设计负责人确认完成之前使用。阶段 2 会用普查结果统一复核并清除这个标记；由于组件只引用设计变量，取值调整不需要改组件代码。

## 目录结构

```
src/
  primitive/    原始值：color.json、dimension.json、typography.json
  semantic/     语义值：color.light.json（含 gradient.*）、typography.json（text.*）、
                space.json、size.json、radius.json、shadow.json、z.json、opacity.json、blur.json、
                layout.json、motion.json（动效时长/缓动，阶段 2 任务 5 新增）
  component/    组件值：component/<组件或楼层名>.json，一份文件对应一个只服务于它自己的专属数值
                （如 button.json、toast.json、coupon-card.json、product-gallery.json；阶段 1 已有
                17 个文件，覆盖 ui/biz 组件与 blocks 楼层），新组件/楼层需要专属数值时在这里按同样
                的命名方式新增文件
  app/          app 级别（阶段 2 任务 4 需求 1）：只给某个 app 自己用、不对应任何 Figma 节点的值——
                目前是文档站的 docs.json、导出查看器的 viewer.json（阶段 1 起就有，本阶段从
                component/ 移到这里单独分层）。新增 app 级别变量时同样按 app 名新增文件。
scripts/
  build.ts      构建脚本，导出 build({ srcDir, outDir })，命令行直接执行会用 src/ → dist/
  docs-cjk-fonts.ts  文档站「只缩小汉字」的字体别名生成器（build.ts 调用，产出 dist/docs-cjk-fonts.css，见下）
dist/           构建产物（提交进仓库，见下）
```

`app` 级别与 `component` 级别一样输出到 `tokens.css`/`theme.css`（组件/app 代码都能直接用），但不
进入 Figma 回写（`dist/figma/*.json` 没有 `app` 这个集合）、不计入 `governance` 的暂定变量清单
（即便源文件仍标了 `provisional: true`）、也不计入 `pnpm tokens:coverage` 的覆盖率——它们不是
"设计变量全量"要普查、要跟 Figma 对齐的东西，只是几个 app 自己的实现细节。`tools/token-lint`
只允许 `apps/*/src` 下的代码引用 `app` 级别变量（`TL_APP` 规则），组件库代码（`packages/*/src`）
引用会报错。

## 弃用（阶段 2 任务 4 需求 2）

阶梯改名/合并不直接改名（会波及所有引用它的组件），走弃用流程：在源文件给要弃用的变量加
`$extensions["com.ddmc"].deprecated = { "replacedBy": "<替代变量路径>", "since": "<版本>" }`，
并把 `$value` 改成指向替代变量的别名（如 `"{radius.16}"`）——构建期会校验这个别名解析出的值
必须与替代变量一致，写错了直接报错，不会静默产出一个取值对不上的"已弃用"变量。

构建仍然正常输出这个变量（CSS 变量、Tailwind 主题键/工具类都在），`tokens.json` 对应条目带
`deprecated` 字段。`pnpm lint:tokens` 的 `TL_DEPRECATED` 规则对用到已弃用变量或工具类的地方
报警告（不影响退出码——弃用是渐进迁移，阶段 3 开工前才升级为错误）。`pnpm tokens:migrate` 会
扫描 `packages/*/src`、`apps/*/src`，把已弃用的 Tailwind 工具类与 `vars.*` 属性访问路径改写成
替代项，并打印每一处改动；裸的 `var(--x)` CSS 变量引用不在改写范围内，需要人工处理。

本阶段（含任务 5「按覆盖率补全设计变量」）没有对任何真实变量做阶梯合并/改名，没有任何真实变量被弃用；机制与测试已就位，供后续阶段真的需要合并/改名某个阶梯档位时使用。

弃用别名在引用全部迁走后可以删除：2026-10-09 舍弃文档站「设计变量 · 组件值」页时，阶段 3 留下的 13 条组件值弃用别名
（`tab.*`、`product-image-tag-single.*` 两组整组，以及 `add-to-cart-bar.badge-text`、`nav-bar.badge-text`、`promo-bar.surge-label-text`、
`promo-bar.top-label-text`）已经没有任何引用，一并删除（弃用别名本来就不参与覆盖率比对）。清单与逐条复核见
`docs/superpowers/reports/2026-10-09-drop-component-values-evidence/`。

组件值（`src/component/`）在文档站只出现在组件页上：「设计变量」一节列组件实现真正用到的（`pnpm manifest` 的使用清单），
实现没用到、又要保留的（比如普查里有取值只靠它覆盖），写进所属组件 `rules.md` 的「已登记、尚未使用的设计变量」一节；组件确实用到、
但用法在组件目录之外（清单只扫组件目录，比如 Menu 经 `packages/ui/src/token-values.ts` 用 `menu.arrow-right`），写进「间接使用的设计变量」一节。
两节都是表格：第一列 `` `变量路径` ``、第二列 `` `取值` ``（写法与文档站设计变量栏目显示的一致）。`apps/docs/test/component-token-visibility.test.ts`
守着「每一条组件值都在使用清单或这两节之一」，并核对两节里的取值与设计变量一致、两节里的变量不在使用清单里。

## 模式（阶段 2 任务 4 需求 6）

语义颜色文件按 `<名>.<模式>.json` 命名声明所属模式，`light` 是默认模式，取值随主流程解析、写入
`tokens.css` 的 `:root`（`src/semantic/color.light.json` 就是这样命名的）。构建支持额外的非
`light` 模式文件（如 `color.dark.json`）：取值合并进同路径变量的 `modes` 字段，并在 `tokens.css`
里追加一段 `[data-theme="<模式>"] { … }` 覆盖块；模式文件只能覆盖 `light` 模式已经定义的路径，
凭空新增路径会报错。`tokens.json` 与 `dist/figma/semantic.json` 的对应条目都带 `modes`
（Figma 语义集合的 `$extensions["com.ddmc"].modes`），供设计负责人核对每个模式的取值。

**本阶段没有任何非 light 模式文件**（深色模式的真实取值不在本阶段范围内，见阶段方案 §4.4）：
`src/` 下只有 `light`，机制与测试（含一份带 `.dark.json` 的夹具）已就位，供后续阶段直接复用。
`values`/`vars`（`index.js`）与 `theme.css` 不感知模式——它们仍然只反映 `light` 的取值，模式
切换是 CSS 层面（`data-theme` 属性）的事，本阶段不涉及运行时切换模式的组件/hook。

## 使用

```ts
import { vars, values } from '@ddmc-ds/tokens'
import '@ddmc-ds/tokens/tokens.css'   // :root 下的语义值 + 组件值 + app 值（CSS 变量，取值已解析）
import '@ddmc-ds/tokens/theme.css'    // Tailwind v4 @theme 主题 + 工具类
import '@ddmc-ds/tokens/primitives.css' // 原始值 CSS 变量（只给文档站设计变量页用）
import '@ddmc-ds/tokens/docs-cjk-fonts.css' // 文档站专用：docs.text.* 的「只缩小汉字」字体别名（@font-face，见下）
import tokensManifest from '@ddmc-ds/tokens/tokens.json' // 设计变量清单（共享接口 A/D）
import { loadTokenManifest } from '@ddmc-ds/tokens/manifest' // node 端读取入口（共享接口 E）

vars.color.text.primary   // "var(--color-text-primary)"
values.color.text.primary // "#1A1A1A"
values.primitive.color.green['500'] // "#00B740"

// loadTokenManifest() 用 zod 校验 tokens.json 的结构，缺失或格式错误时抛中文错误（含修复建议）；
// 只能在 node 环境用（依赖 node:fs），浏览器端（如 apps/docs）继续用上面的 JSON 静态导入，
// 类型改用 `import type { TokenEntry, TokenManifest } from '@ddmc-ds/tokens/manifest'`。
const manifest = loadTokenManifest() // 缺省读本包自己的 dist/tokens.json
```

`vars` 只含语义值、组件值与 app 值（原始值被排除；组件代码应该只用这一层）；`values` 含全部层级解析后的取值，并额外有 `primitive`/`semantic`/`component`/`app` 四个顶层分组，供工具、文档站、回写等场景使用。

**`values` 的导入范围受限（阶段 2 任务 4 需求 3）**：`pnpm lint:tokens` 的 `TL_VALUES` 规则只允许 `packages/ui/src/token-values.ts`、`apps/docs/src/pages/tokens/**`、`tools/**`、测试文件，以及 `exemptions.json` 里额外登记的少数脚本（如 `apps/export/scripts/export.ts`，手写不经过 Tailwind 管线的 HTML，没有 CSS 变量可用）导入 `values`；组件/业务代码一律应该用 `vars`（CSS 变量引用）或对应的 Tailwind 工具类，只有确实需要"解析后的字面量"做数值运算（如 `token-values.ts` 的 `spaceToPx`/`radiusToPx`）或展示原始取值（文档站）时才走 `values`，且要收在允许的文件里，不要在别处再 `import { values }`。

`@ddmc-ds/tokens/manifest` 是全仓库唯一的设计变量清单读取入口（阶段 2 任务 4 需求 4）：`TokenEntry`/`TokenManifest`/`ThemeKey` 三个类型只在这里定义一次，`tools/governance`、`tools/figma`、`packages/page/scripts/manifest.ts`、`tools/token-lint`（node 端）与 `apps/docs`（浏览器端，只 `import type`）都从这里导入，不再各自维护一份容易漏同步的副本。

## 文档站的中文字体别名（`dist/docs-cjk-fonts.css`，跟进计划 F3）

设计负责人 2026-09-30 决定文档站的中文字号降一级、只缩小汉字（英文、数字、代码不变）。做法：`docs.text.<层级>` 的字体列表最前面是一个只覆盖
汉字与全角标点的别名 `ddmc-docs-cjk-<层级>`，构建按设计变量给每个别名、每档字重写一条 `@font-face`：

- `unicode-range` 取 `docs.font.cjk-unicode-range`（汉字、中文标点、全角字符等；不含中英共用的弯引号、破折号、省略号）；
- `size-adjust` = `docs.font.cjk-size.<层级>` ÷ `docs.text.<层级>` 的字号（四位小数、只进不舍，渲染出的汉字正好是整数像素）；
- `src` 只有 `local()`，取 `docs.font.cjk-local.<字重>` 登记的本机字体名（苹方、微软雅黑、Noto Sans CJK SC……的 PostScript 名与全名），没有网络请求；
  字重取 `font.weight.<字重>`，每档都是真的字面。

`@font-face` 的描述符不支持 `var()`，这些数只能在构建期由设计变量算成字面量。别名与中文字号对不上（登记了中文字号却没在字体列表里用别名、
用了别名却没登记中文字号、字号不是像素值等）时构建直接失败。共用的 `font.family.base` 不改，组件预览与导出页面不受影响。
文档站的 `apps/docs/src/docs.css` 引入这份文件；其它包用不到它。测试见 `test/docs-cjk-fonts.test.ts`。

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

**本仓库新增的一档（不来自旧仓库）**：`color.neutral.600` = `#737373`。设计负责人 2026-09-30 的决定（文档站跟进计划 D2）：文档站里未选中的导航文字用它，对齐 HeroUI 文档站实测（v3.2.6，浅色、深色下都是 #737373）。按取值插在 500（`#808080`）与 700（`#4D4D4D`）之间，与这两档的色差 ΔE2000 分别是 5.13 和 13.92，都超过自动合并阈值 2（`tools/figma/snap-rules.json`），所以登记为新档位，不合并。同样标 `provisional: true`，目前只有 `docs.color.fg-nav` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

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

**本仓库新增的一档（不来自旧仓库）**：`color.blue.800` = `#005CC5`。文档站跟进计划 F5（设计负责人 2026-09-30 的决定 D6：做代码语法高亮）：浅色代码高亮的常量色（`docs.color.code-constant`）。取值照 HeroUI 文档站同款 Shiki 配色 github-light 的常量色（heroui.com 实测，2026-10-08），对叮咚代码底 `#E6E6E6` 是 5.04:1；叮咚现有最深的蓝 `blue.700`（`#0088DF`）只有约 2.9:1，不到正文文字要求的 4.5:1。按取值插在 700 之后，与 700 的色差 ΔE2000 = 16.62，超过自动合并阈值 2（`tools/figma/snap-rules.json`），登记为新档位。标 `provisional: true`，目前只有 `docs.color.code-constant` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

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

**本仓库新增的一档（不来自旧仓库）**：`color.red.800` = `#B31D28`。文档站跟进计划 F5（设计负责人 2026-09-30 的决定 D6：做代码语法高亮）：浅色代码高亮的关键字色（`docs.color.code-keyword`）。HeroUI 文档站同款 Shiki 配色 github-light 的关键字色 `#D73A49`（heroui.com 实测，2026-10-08）在叮咚代码底 `#E6E6E6` 上只有 3.67:1，叮咚现有的红（最深 `red.700` `#EC1212`）也只有约 3.6:1，都不到正文文字要求的 4.5:1；取同一 Primer 色板深一档的 `#B31D28`（5.39:1）。按取值插在 700 之后，与 700 的色差 ΔE2000 = 13.11，超过自动合并阈值 2，登记为新档位。标 `provisional: true`，目前只有 `docs.color.code-keyword` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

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

**渐变取值形状（阶段 1 final-fix-A 任务 1 修订）**：`$value` 是 DTCG 色标数组 `[{ "color": "#…", "position": 0..1 }, …]`（`position` 是 0~1 的小数，对应 CSS 百分比 ÷ 100）；角度单独放在 `$extensions["com.ddmc"].angle`（单位 deg，CSS `linear-gradient()` 的角度约定：0deg 朝上、90deg 朝右）。构建脚本按 `linear-gradient(<angle>deg, <color> <position×100>%, …)` 拼出 `tokens.css` 里的 CSS 值——**此前的版本不读这两个字段，一律硬编码成 `linear-gradient(90deg, 首色, 尾色)`，把 ddds 里的真实角度和色标位置全部丢弃了，现在已改正**。`gradient.brand`（按钮 Primary，`bg-gradient-to-r` 即 90deg）与 `title-tag.gradient.new`（组件值，ddds 源码里也是 `linear-gradient(90deg, …)`）本来就是 90deg，两个色标各占 0%/100%，不受这次修订影响；下表「新角度」为空的几个语义渐变（`promo-red`/`promo-red-strong`/`promo-orange`/`promo-yellow`/`member-green-deep`/`member-green`/`member-gold`）在 ddds 里只是色板导出，从未被任何组件真的以渐变形式渲染过，没有可参照的真实角度，方向保留构建默认的 90deg、两个色标各占 0%/100%。

| 旧名 | 新路径 | 值（首色 → 尾色） | 新角度 | 说明 |
|---|---|---|---|---|
| `gradient.green02` | `gradient.brand` | `#24D64E` → `#2DBA59` | 90deg | 按钮 Primary 类型渐变，已核对与「按钮」组件代码一致 |
| `gradient.red01` | `gradient.promo-red` | `#FF5758` → `#EF3D3E` | （默认 90deg） | 未被实际渲染过，无可参照角度 |
| `gradient.red02` | `gradient.promo-red-strong` | `#FF5F5F` → `#FF3333` | （默认 90deg） | 同上 |
| `gradient.orange02` | `gradient.promo-orange` | `#FF9633` → `#FF7A00` | （默认 90deg） | 同上 |
| `gradient.yellow` | `gradient.promo-yellow` | `#FFC745` → `#FFB51C` | （默认 90deg） | 同上 |
| `memberGradient.green1` | `gradient.member-green-deep` | `#075A57` → `#071919` | （默认 90deg） | 会员绿渐变色-1；同上 |
| `memberGradient.green2` | `gradient.member-green` | `#128840` → `#128840` | （默认 90deg） | 会员绿渐变色-2，旧值首尾同色，原样保留 |
| `memberGradient.gold1` | `gradient.member-gold` | `#FFE4A1` → `#E9BF5D` | （默认 90deg） | 会员金渐变色-1；同上 |

渐变的两个色标不是别名（不引用 `color.*` 色阶）：旧仓库这些渐变色标本身就不精确落在对应色相的阶梯上（例如 `gradient.green02` 的 `#24D64E`/`#2DBA59` 都不等于 `color.green.400`/`.500`），直接保留字面值更准确。

**组件值里另有 6 个还原了 ddds 真实角度/色标位置的渐变**（也是这次修订的一部分，登记在各自的组件 JSON 里而不是这张表）：`promo-bar.surge-bg`（180deg）、`promo-bar.top-tag-bg`（180deg，多一个 55% 处的中间色标）、`coupon-card.member-bg`（-1.07deg）、`coupon-card.member-button-bg`（92.53deg）、`coupon-card.regular-bg`（-0.91deg）、`coupon-card.cta-bg`（-70.14deg，第二个色标在 110.95% 处——超过 100% 是合法 CSS，渐变在可见区域内还没到纯色就被截断）、`coupon-card.expand-bg`（-70.66deg）。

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

- 字体：`~/App/ddds/DESIGN.md` 的 typography 段全量迁移（`font.family.*`、`font.size.*`、`font.line-height.*`、`font.weight.*` 原始值；`text.<standard|header|paragraph|strike|price>.<字号>` 语义组合，共 34 个）。`font.family.price`（`DdmcSans, 'PingFang SC', sans-serif`）对应的 `@font-face`（字体文件、500/700 两个字重）声明在 `packages/ui/src/styles.css`，不在本包——tokens 包只登记字族名，不含字体二进制文件（阶段 1 final-fix-A 任务 2）。
- 间距/尺寸/圆角：`dimension.<n>` 取 DESIGN.md 的 spacing（`0/2/3/4/5/6/8/9/10/12/14/15/16/18/20/24/28/30/32/36/42/44/72`）与 rounded（`0/2/4/6/8/12/16/18/24/36`，均已含在上面）取值，并入 Task 4–9 要迁移的 ddds 商详组件与楼层源码中出现的像素值（按钮高度 20/30/42、Tag 内边距、Cell 间距、优惠券卡片内部尺寸中「明显是通用刻度」的部分等）；另加 `0.5`（几乎所有 0.5px 描边）与 `1.5`（标题前标签小尺寸内边距）两个小数值，编码为 `dimension.0-5`/`dimension.1-5`。`space.<n>`/`size.<n>`/`radius.<n>` 对每个 `dimension.<n>` 都生成对应别名。
  - **未纳入的一次性数值**：优惠券卡片内部布局（`99`/`102`/`69`/`71`/`78` 等）、标题栏侧栏宽度 `125`、HomeIndicator 横条 `134×5`、状态栏高度 `59`（mockup 专用）等属于单个组件的专属结构尺寸，不具备跨组件复用价值，本阶段没有拉入共享的 `dimension` 阶梯，留给对应组件迁移任务时登记为组件值（`packages/tokens/src/component/`）。
  - `radius.smoothing`：旧仓库 `src/utils/squircle.ts` 只导出了三个尺寸的精确 SVG 路径（`SQUIRCLE_18/22/26`），没有单独的数值型「平滑度」常量。取 Figma/iOS「连续圆角」通行默认值 `0.6`（60%）作为暂定值。
- 阴影：`shadow.level-1..4`，直接取 DESIGN.md 的四级投影。
- 层级：`z.base/sticky/overlay/sheet/toast` = `0/10/100/200/300`，阶段方案 §2 给定的固定值（与 ddds 组件内联的 z-index 无对应关系）。
- 透明度：`opacity.disabled` = `0.4`（旧仓库「按钮」组件 disabled 态）；`opacity.mask` = `0.5`（旧仓库弹窗/半屏面板实际值，不是阶段方案建议的 0.6）。
- 模糊：`blur.glass` = `9.7px`（旧仓库「商品主图区」锚点胶囊）。
- 版式：`layout.screen.width` × `layout.screen.height` = `390px` × `844px`（设计负责人 2026-09-30 决定 D-7，原为 375×812）、`layout.safe-area.top` = `44px`、`layout.safe-area.bottom` = `34px`（与 HomeIndicator 组件高度一致）。

## Tailwind 主题（`dist/theme.css`）

严格按阶段方案 §3.3：`@theme { --*: initial; … }` 清空默认主题，`--spacing-*` 收 `space`/`size` 阶梯与带用途间距的并集，`--radius-*`/`--shadow-*`/`--blur-*` 各自一个命名空间，颜色不进 `--color-*`（避免 `text-text-primary` 这种重复），改用手写的 `@utility`。唯一的例外是 `--font-base`/`--font-price`：`font.family.*` 没有语义层（本来就不存在 `font` 类别的语义值，见 `docs/conventions/naming.md` §2.2），但 §3.3 的 theme.css 骨架明确要求 `--font-<名>`，因此这两个变量直接从原始值进入 `theme.css`（`tokens.css`/`vars` 仍然完全不含它们，`values.primitive.font.family.*` 是唯一能拿到解析值的地方）。

**字族变量命名（阶段 2 任务 4 需求 5）**：`tokens.json` 里 `font.family.base`/`font.family.price` 的 `cssVar` 字段就是 `--font-base`/`--font-price`，与 `theme.css` 实际生成的变量名一致——阶段 1 曾经按通用规则把 `cssVar` 算成 `--font-family-base`/`--font-family-price`（只有 `primitives.css` 这个文档站专用文件会声明这个名字，`theme.css`、以及一切依赖 `font-base`/`font-price` 工具类的地方用的都是 `--font-<名>`），两个名字都存在但清单只报告其中从未被消费的那个，是名实不符的一处遗留问题。选择让 `cssVar` 对齐"实际生成的变量"而不是反过来改 `theme.css`：Tailwind v4 的 `--font-*` 是框架保留的字族主题命名空间，插件没有办法把它改名成 `--font-family-*`；`cssVar` 只是清单里的一个报告字段，改成如实反映 `theme.css`/`primitives.css` 实际输出的名字，成本最低，也不会让任何变量失去可用的 CSS 变量（`primitives.css` 现在也用 `--font-base`/`--font-price` 这两个名字，与 `theme.css` 完全一致，不再是两个不同的变量名）。

## themeKey：数值阶梯类变量到 Tailwind 类名的映射（阶段 1 任务 5）

`space.*`/`size.*`/`radius.*`/`shadow.*`/`blur.*`/`font.family.*` 这类"数值阶梯"变量，不像颜色/圆角单个变量那样对应一个固定的类名（`color.text.primary` → 固定的 `text-primary`），而是被 Tailwind 的一整族工具类前缀共用同一条主题刻度——`tokens.json` 里放不下"这个变量对应几十个类名前缀"，所以额外给这类变量加了 `themeKey: { namespace, key }` 字段，记录它在 `theme.css` 的 `@theme` 块里实际生成的 CSS 变量是 `--<namespace>-<key>`（与构建脚本 `computeThemeKey()` 的计算保持同步，不会跟 `theme.css` 的实际输出脱节）。

`themeKey.namespace` 目前会出现的取值，以及各自被哪些 Tailwind 工具类前缀消费：

| namespace | 来源 | 对应的 Tailwind 工具类前缀 |
|---|---|---|
| `spacing` | `space.*`、`size.*`（两者折进同一个 `--spacing-<n>`，因为 Tailwind v4 没有单独的 `--size-*` 主题命名空间，`w-*`/`h-*`/`size-*` 缺省也读 `--spacing-*`） | `p`/`px`/`py`/`pt`/`pr`/`pb`/`pl`、`m`/`mx`/`my`/`mt`/`mr`/`mb`/`ml`、`gap`/`gap-x`/`gap-y`、`space-x`/`space-y`、`inset`/`inset-x`/`inset-y`/`top`/`right`/`bottom`/`left`、`w`/`h`/`size`/`min-w`/`min-h`/`max-w`/`max-h`、`translate-x`/`translate-y` 等 |
| `radius` | `radius.*`（`radius.smoothing` 是 `number` 类型的 squircle 平滑度系数，不进 `@theme`，没有 `themeKey`） | `rounded`、`rounded-t`/`-r`/`-b`/`-l`/`-tl`/`-tr`/`-br`/`-bl` |
| `shadow` | `shadow.*` | `shadow` |
| `blur` | `blur.*` | `blur`、`backdrop-blur` |
| `font` | `font.family.*`（原始值，`theme.css` 直接暴露的唯一例外，见上） | `font` |

例：`space.9`/`size.9` 都是 `{ namespace: 'spacing', key: '9' }`（对应 `--spacing-9`，所以 `p-9`/`gap-9`/`w-9`… 都能反查回它们）；`radius.card` 是 `{ namespace: 'radius', key: 'card' }`（对应 `--radius-card`，`rounded-card` 能反查回它）。

## Figma 回写文件（`dist/figma/{primitive,semantic,component,composite}.json`）

阶段 1 final-fix-A 任务 3 把回写文件从一份 `figma/variables.json` 改成四份，按 DTCG 惯例嵌套分组（不再是 `"color/blue/200"` 这种斜杠字符串键）——旧格式里一个 DTCG 解析器没法靠"走嵌套分组"解出别名 `{color.neutral.900}`（它只会去找一个字面量叫这个名字的键），`label` 也是非 `$` 前缀的字段，不符合"token 对象只能有 `$type`/`$value`/`$description`/`$extensions`"的约定；旧文件已删除，不再生成。

- `dist/figma/primitive.json`、`semantic.json`、`component.json`：三个"变量"集合，能建成 Figma 原生变量（Color/Number/String/Boolean）的类型（`color`/`dimension`/`number`/`fontFamily`/`fontWeight`）都在这里，按点分路径的段落嵌套成对象（如 `{ color: { text: { primary: { $type, $value, … } } } }`），`$value` 是别名时保留原样写法（`"{color.neutral.900}"`），供支持 DTCG 的插件按路径走嵌套分组解析；字面量的 `$value` 与解析后的值相同。`duration` 类型（目前只有 `motion.duration.*`）也在这里，但 Figma 变量没有 duration 类型，回写时 `$type` 降级写成 `number`、`$value` 降级成纯毫秒数（如 `200`，不带 `ms`），与 fix 前的数值保持一致（P3-R11）。
- `dist/figma/composite.json`：`typography`/`shadow`/`gradient` 三种组合类型，Figma 变量装不下结构化的值，这里单独归档供参考，不纳入前三个"变量"集合（对应 Figma 里的文本样式/效果样式，导入方式不同，不在这次回写范围内）。渐变的 `$extensions["com.ddmc"]` 额外带一个 `angle` 字段（渐变角度，deg）。具体有多少个、每个是什么取值，看 `dist/figma/composite-checklist.md`（按类型分组的中文清单，每次构建自动重新生成，不在这里写一个会过时的数字）。
- 每个 token 对象的字段严格是 `$type`/`$value`/`$description`（可选）/`$extensions` 的子集；原来挂在 token 上的非 `$` 字段 `label`，连同 `provisional`、`figmaPath`，都收进了 `$extensions["com.ddmc"]`。
- 操作说明见 `docs/guides/figma-writeback.md`（面向设计负责人，含四个文件的导入顺序、别名怎么跨文件、候选插件的验证清单）。
