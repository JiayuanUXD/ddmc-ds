# @ddmc-ds/tokens

设计变量包。源文件是 DTCG 格式的 JSON（`src/{primitive,semantic,component,app}/`），用 [Style Dictionary](https://styledictionary.com/) 5 构建出 `dist/` 下的 CSS 变量、Tailwind v4 主题、TS 常量、设计变量清单与 Figma 回写文件。

**本包的全部取值都标了 `provisional: true`**：暂定值是阶段 1 迁移进来的取值（色板、排版与间距规范、商详相关组件与楼层的取值），在阶段 0 的 Figma 普查与设计负责人确认完成之前使用。阶段 2 会用普查结果统一复核并清除这个标记；由于组件只引用设计变量，取值调整不需要改组件代码。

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
                component/ 移到这里单独分层），以及两个 app 共用的手机外壳 device-shell.json（设计负责人
                2026-10-13 加、2026-10-14 改为 iPhone 16 Pro 外观，App 页面预览的外壳，两个主题取值相同）。新增 app 级别变量时同样按 app 名
                （或用途）新增文件。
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
引用会报错。唯一的例外是手机外壳的样式表 `packages/ui/src/device/device-shell.css`：外壳放在 ui 包供文档站与导出查看器共用，
`exemptions.json` 只放行这一份文件引用 `device-shell.*`（`tools/token-lint/test/lint.test.ts` 钉住范围）。

## 替代与删除（设计负责人 2026-10-16 更新）

阶梯改名/合并不直接改名（会波及所有引用它的组件），走弃用流程：在源文件给要弃用的变量加
`$extensions["com.ddmc"].deprecated = { "replacedBy": "<替代变量路径>", "since": "<版本>" }`，
并把 `$value` 改成指向替代变量的别名（如 `"{radius.16}"`）——构建期会校验这个别名解析出的值
必须与替代变量一致，写错了直接报错，不会静默产出一个取值对不上的"已弃用"变量。

已有的 `deprecated` 与 `pnpm tokens:migrate` 机制可辅助清理历史弃用引用；迁移工具只处理源码中的工具类和 `vars.*`，源文件别名、文档、测试与 `var(--…)` 仍须检查。修改源文件后重新构建产物并生成治理清单；覆盖率不能下降，旧值已被新规范替代时登记治理例外，由设计负责人接受。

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

阶段 2 只有机制；现在有两份 `dark` 模式文件：文档站外壳的 `src/app/docs.dark.json`，与组件暗黑模式 D1 的
`src/semantic/color.dark.json`（见下方「暗色模式」一节）。`values`/`vars`（`index.js`）与 `theme.css` 不感知模式——它们仍然只反映
`light` 的取值，模式切换是 CSS 层面（`data-theme` 属性、系统深色）的事，不需要 React 上下文或 hook。

## 暗色模式（组件暗黑模式 D1）

设计依据：设计负责人给的 Figma「暗黑模式」文件，`Figma J8ggVhfJYKHceGctw21hOo 7256:28010`「配色方案及规范」——白天/夜间颜色对照表
（标题「配色方案(适用于全局叠加16%#000000）」）与几条规则：夜间整屏叠 16% 黑蒙层；背景图叠加 60% 的黑色；文字颜色或透明度需特殊处理；
所有分割线在暗黑模式下都替换为 6 号色（#2D2D2D）；按钮填充色不变；彩色一组夜间取值不变（由 16% 黑蒙层统一压暗）。
设计负责人 2026-10-14 对其中三处取色做了决定：分割线改取 5 号色 `#515151`（依据业务页走查标注）、金色标签描边按夜间稿取 `#7B5A1F`、会员文字夜间对比度不低于 4.5:1，
各自的做法写在下面对应的小节里（「原始色补齐」「语义颜色的夜间取值」「组件值的夜间取值」）。
计划见 `docs/superpowers/plans/2026-10-09-dark-mode.md`；组件值的夜间取值是 D2 的事，蒙层、背景图遮罩是 D3 的事（设计变量见下方「运行时用到的设计变量」一节），本节只讲设计变量层。

怎么开启、整屏蒙层与背景图压暗、页面与导出的主题切换、写新组件的规则、截图基准，见指南 `docs/guides/dark-mode.md`（文档站「指南」栏目的「暗黑模式」）；
全部任务的门禁、截图数量与待设计负责人认可的清单，见验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md`。

### tokens.css 的覆盖块

```
:root { …浅色… }                                         主流程，与没有暗色时逐字节相同
[data-theme="dark"] { --docs-…… }                        app 层级（文档站外壳）的深色：只认 data-theme
[data-theme="dark"] { --color-…… }                       组件与语义的深色
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --color-…… }         跟随系统：与上一块逐行相同
}
[data-theme="light"] { --color-…… }                      显式浅色：同一组变量的浅色取值，嵌套元素用
```

- 页面根节点写 `data-theme="dark"`：组件与语义变量用深色；不写：跟随系统；写 `data-theme="light"`：系统是深色也用浅色。
  `data-theme` 也可以写在任意嵌套元素上（`PageView` 这类不是文档根节点的容器），管它自己这棵子树：系统深色下嵌套 light 是浅色、
  外层 light 里嵌套 dark 是深色、外层 dark 里嵌套 light 是浅色——靠最后那块 `[data-theme="light"]`（`:root` 只作用在根节点，
  嵌套元素本来会继承外层的深色）。
- app 层级的深色只进 `[data-theme]` 块：app 自己有主题切换（文档站的浅色/深色/跟随系统三态写 `<html data-theme>`），不能被系统深色绕过。
  所以系统深色、页面又没写 `data-theme` 时，`--docs-*` 仍是浅色；显式浅色块也只含组件与语义变量（`packages/ui/test/browser/dark-mode-tokens.test.tsx`
  钉住根节点的四种组合与嵌套的各种组合）。
- 模式文件不改 `:root`：去掉语义与组件层的全部 `*.dark.json` 再构建，`:root` 块、`primitives.css`、`theme.css`、Figma 回写（去掉 `modes`）都逐字节相同
  （`test/dark-mode.test.ts`）。渐变的深色取值沿用浅色那一条的角度。
- `docs.color.stage` 的深色取值引用原始白 `color.white.1000`（D1）：语义卡片底有了深色取值，原来引用的 `color.bg.card` 会把它一起变深。
  D5 起它只是设计变量页阴影、圆角演示块的浅色底；文档站设备框的画布改用 `docs.color.preview-canvas`（浅色引用卡片底 `color.bg.card`，深色引用文档站自己的舞台
  `docs.color.preview-stage`——设计负责人 2026-10-13 要求去掉深色画布的黑色底，取代 D5 评审裁定的组件页面底 `color.bg.page`）。所以文档站深色块不跟着组件的暗色变：
  `test/dark-mode.test.ts` 比较有、没有组件暗色两种构建，文档站深色块除了两行逐字节相同：设计负责人 2026-10-14 决定所有组件的画布用页面底色，
  预览舞台 `docs.color.preview-stage` 浅深都引用组件的页面底 `color.bg.page`（#F5F5F5 / #0C0C0C），设备框的画布 `docs.color.preview-canvas` 引用舞台，有意跟着组件暗色，这两行是仅有的例外。

### 原始色补齐

对照表是设计稿明确指定的夜间取值：原始色层没有的一律按原值登记，按取值插进各自色阶（夹在两档之间取中间档，如 25、650、675、850、950；
排在已有最深一档之后的依次取 800、900、950），中文标签、说明写 Figma 出处与最近原始色的色差、`provisional: true`。与已有原始色色差
ΔE2000 小于 2 的（`#F9F9F9`、`#515151`、`#1F1F1F`、`#0C0C0C`）也按原值登记、不复用——自动合并阈值（`tools/figma/snap-rules.json`）只适用于
普查里的浅色近似值（主会话 2026-10-09 裁定）。色差由 `tools/figma/test/dark-palette.test.ts` 复算。

| 对照表（白天 → 夜间） | 原始色 | 说明 |
|---|---|---|
| `#1A1A1A` → `#F9F9F9` | `color.neutral.25` | 新档位，排在 50 之前；与 neutral.50 色差 0.81，按原值登记 |
| `#4D4D4D`、`#808080` → `#999999` | `color.neutral.400` | 新档位，插在 300 与 500 之间 |
| `#B3B3B3` → `#5C5C5C` | `color.neutral.650` | 新档位，插在 600 与 700 之间 |
| `#CCCCCC` → `#515151` | `color.neutral.675` | 新档位，插在 650 与 700 之间；与 neutral.700 色差 1.38，按原值登记（5 号色；设计负责人 2026-10-14 起分割线用它） |
| `#E6E6E6`、`#EDEDED` → `#2D2D2D` | `color.neutral.800` | 新档位，插在 700 与 900 之间（对照表规则里分割线的 6 号色；2026-10-14 起分割线改用 5 号色，描边·默认仍是它） |
| `#FFFFFF` → `#1F1F1F` | `color.neutral.850` | 新档位，插在 800 与 900 之间；与 neutral.900 色差 1.57，按原值登记 |
| `#F5F5F5` → `#0C0C0C` | `color.neutral.950` | 新档位，插在 900 与 1000 之间；与 neutral.1000 色差 1.93，按原值登记 |
| `#B3E9C6` → `#1F723C` | `color.green.800` | 新档位 |
| `#F2FBF5`、`#EBF8F0` → `#16301F` | `color.green.900` | 新档位 |
| `#FFC1C2` → `#812425` | `color.red.900` | 新档位（800 已被文档站代码高亮占用） |
| `#FFF5F5` → `#352020` | `color.red.950` | 新档位 |
| `#FFD7B3` → `#975415` | `color.orange.800` | 新档位 |
| `#FFF8F2` → `#392A1C` | `color.orange.900` | 新档位 |
| `#B3E1FF` → `#146498` | `color.blue.900` | 新档位（明度与 blue.800 几乎相同、略深，排在其后；与红色同一排法：描边 900、浅底 950） |
| `#F2FAFF` → `#1A2B36` | `color.blue.950` | 新档位 |
| `#E3CA9E` → `#735520` | `color.rank-gold.850` | 新档位，插在 800 与 900 之间（金色标签描边 2026-10-14 起按夜间稿取 `#7B5A1F`，见「组件值的夜间取值」；这一档仍是对照表的值，状态·警示·描边借用它） |
| `#000000` → `#FFFFFF` | `color.white.1000` | 已有 |

对照表里两组标「待定」的色块（`#16261D`、`#143822`、`#31191B`、`#4A1B1E`）在设计稿里是隐藏的，没有登记。

### 语义颜色的夜间取值（`src/semantic/color.dark.json`）

55 个语义颜色（47 个颜色、8 个渐变；D1 的 51 个，加 D3 的两个夜间专用图层、2026-10-14 裁定后的 描边·分割线、2026-10-16 批准的按钮描边）逐个写了夜间取值，每条用 `$extensions["com.ddmc"].darkBasis` 标依据、`provisional: true`：

- `spec`（31 个）：白天取值在对照表里有，夜间取对照表的原值（经上面的原始色），页面底、卡片底、主要文字与主要图标分别是
  `#0C0C0C`、`#1F1F1F`、`#F9F9F9`。
- `rule`（20 个）：对照表里没有（或按用途没照对照表取），按对照表的规则推出——反白文字与图标不变（按钮填充色不变）；`color.border.subtle` 用作分割线，
  设计负责人 2026-10-14 决定取 5 号色 `#515151`（依据业务页走查标注「分割线统一改为5号色（即515151）」5834:21145、「这5个弹窗分割线统一改为5号色（即515151）」
  5834:23918；原来按对照表规则「所有分割线换 6 号色」取 `#2D2D2D`）；主会话裁定这是全部分割线，从 描边·默认 里分出 描边·分割线 `color.border.divider`
  （浅色同为 `#E6E6E6`，工具类 `border-divider`；夜间 `#515151`，白天取值对照表是 `#E6E6E6 → #2D2D2D`，记 `darkSpecOverride`），原来用 描边·默认 画的分割线都改用它，
  描边·默认 只管标签、胶囊、下拉框这类外框描边，夜间仍按对照表取 `#2D2D2D`。描边·浅 与 描边·分割线 夜间同值，分工在浅色：前者是更浅的 `#F5F5F5`（购物车、分类页、弹窗按钮行等处按设计稿画的浅线），后者是默认深浅 `#E6E6E6`；品牌、会员的按下态与 6 个彩色渐变不变（彩色夜间不变）；`color.member.subtle`（`#EFF7F2`）与对照表的绿色浅底色差 1.00，
  按合并规则取同一夜间值；D3 的 `color.overlay.night-dim`、`color.overlay.image-dim` 白天全透明，夜间按规则「全局叠加16%#000000」
  「背景图叠加60%的黑色」取黑色 16%、60%；会员文字 `color.member.text`（白天 `#006600`）与会员价格 `color.price.member`（白天 `#218F47`，对照表是彩色不变）按规则「文字颜色或透明度需特殊处理」
  与设计负责人 2026-10-14 的决定（会员文字夜间对比度不低于 4.5:1）取会员绿色阶里更浅的一档 `#5EBC79`（`color.member-green.300`）：卡片底上 7.02:1、页面底上 8.33:1、会员浅底上 6.06:1
  （原来 `#006600` 只有 2.28:1、`#218F47` 只有 3.99:1）。会员·默认 `color.member.default` 仍按对照表不变：它给会员年限角标做字，字写在不随主题变的浅金底切图上；
  「我的」页子卡的会员价改用 价格·会员（浅色同值）。设计负责人 2026-10-16 确认弹窗与半屏面板遮罩浅深色统一为 60% 黑色（`color.overlay.mask` 与 `color.bg.mask`，`opacity.mask` 为 0.6）；按钮描边 `color.border.button` 夜间引用 `color.neutral.675`（#515151），与分割线、订单操作栏按钮描边夜间同值，按用途标为 rule。
- `unresolved`（4 个）：推不出，先取最接近规则的取值——黄色的描边、浅底借对照表里
  最接近的棕色描边、橙色浅底；会员深绿、会员金两个渐变保留浅色取值。

每条的取值与理由写在源文件说明里，汇总成阶段 6 的两条待确认项：`tokens.darkPalette`（新原始色与按对照表的映射）、`tokens.darkDerived`
（按规则推出与推不出的清单），用 `pnpm governance check --phase 6` 查看；源文件或取值变了要重跑 `pnpm governance seed --phase 6`。
组件值的夜间取值见下一节（D2）。

### 组件值的夜间取值（`src/component/<组件>.dark.json`，组件暗黑模式 D2）

205 个颜色类组件值（D2 的 197 个，加 D3 的 `home-indicator.bar-color`、D4 的 5 个，见下方「组件逐个核对时补的设计变量」一节，2026-10-14 裁定后的底部导航上边线 `tab-bar.top-border`、新增灰色按钮描边 `button.neutral-border`）每个都有着落，二者只居其一（`test/dark-components.test.ts` 守卫）。颜色类按取值认，不只看 `$type`：`color`、`gradient`、
`shadow` 195 个，加上 `$type` 是 `string`、取值里带颜色的 2 个（`keyboard.key-shadow`、`switch.thumb-shadow` 两个 box-shadow 原始写法）——
取值里有颜色字面值、或引用了颜色类设计变量的都算（D2 评审 I3）。

- **浅色改引用语义颜色**（20 个）：白天取值与某个语义颜色相同、角色也对得上的（主要/次要/辅助文字、卡片底与页面底、红蓝浅底与描边、
  警示黄、错误红，以及 `button.neutral-border`），浅色取值改成引用这个语义颜色，解析值不变；夜间跟着语义颜色的夜间值走，不另写 `.dark.json`。
  渐变的色标也可以全部改引用（`icon-grid.block-bg-gradient` 是卡片底 → 页面底，`secondary-template.header-backdrop` 是品牌绿 → 页面底）。
  **耦合**：其中 9 个营销标签与角标（`faq.question-tag-bg` → 状态·警示，`promo-bar.red-chip-*`、`tag.bg-red-subtle`、`price-estimate.header-bg` → 状态·错误浅底/描边，
  `product-card.tag-blue-*`、`service-bar.delivery-badge-*`、`tag.bg-blue-subtle` → 状态·信息浅底/描边）只是取值与状态语义色相同，角色并不完全对应；
  以后调整状态色时，这些营销标签会跟着变（D2 评审 M7）。
- **写进 `<组件>.dark.json`**（185 个）：每条用 `$extensions["com.ddmc"].darkBasis` 标依据、`provisional: true`，说明写出处与理由。
  **取舍顺序**（主会话裁定 2）：对照表与对照表写明的规则 → 对照表外的看夜间设计稿 → 都没有的推不出。依据比语义层多一种：
  - `spec`（9 个，含 D3 跟随页面主题的横条、D4 商详规格占位图标；D4 把勾选按钮未选中描边改按 checkbox 规则，移到 `rule`；2026-10-14 金色标签描边 3 个改按夜间稿，移到 `design`）：白天取值在对照表里有，夜间取对照表原值；
  - `design`（76 个，D4 加底部导航底、会员券面额文字与按钮文字；2026-10-14 加金色标签描边 3 个）：对照表与规则管不到的，照夜间设计稿取——`Figma J8ggVhfJYKHceGctw21hOo 7768:8135`「暗夜模式配色方案 — Light / Dark 色板对比」
    与各业务页的夜间稿，说明写节点（都登记在 `tools/structure/test/fixtures/figma-verified-nodes.json`）。金色标签描边（`promo-bar.gold-chip-border`、`surge-border`、
    `product-card.green-cashback-border`）设计负责人 2026-10-14 决定以夜间稿为准取 `#7B5A1F`（新原始色 `color.rank-gold.810`，见下表后一段），不照对照表的 `#E3CA9E → #735520`（写 `darkSpecOverride`）；
  - `rule`（59 个）：按对照表写明的规则推出——彩色不变、按钮填充色不变、**所有分割线换 5 号色 `#515151`**（设计负责人 2026-10-14 决定，依据业务页走查标注，
    取代对照表规则里的 6 号色 `#2D2D2D`；10 条组件分割线引用语义 描边·分割线，提单页、底部导航夜间稿仍画 `#2D2D2D` 的三条记 `darkDesignOverride`）、标签填充色换 6 号色、
    checkbox 描边换 3 号色 `#999999`、不可选的 checkbox 填充换 6 号色 `#2D2D2D`、描边换 4 号色 `#5C5C5C`（对照表所在页的配色说明，D4 核对时补上）、
    「背景图叠加60%的黑色」（背景氛围层与图上遮罩本身不变，由 D3 的背景压暗层统一压暗）、色差小于 2 归到对照表的那一行；
    色差超过 2 的，只有用途明确对得上色板对比里写了用途的那一行（如 7768:8176「划线价文字」）才按用途归行，用途优先于色差（D2 评审 M6）；
  - `unresolved`（41 个）：推不出（夜间稿里没有，或夜间稿明显没改），浅底有对照表或色板对比里相近一行的先取那一行的夜间值，其余暂保留浅色取值；
    同一组件里的推不出项要成套取（底变深、字也跟着换），不要底深字浅混用。
- 夜间与白天相同的（夜间不变）照抄浅色写法，说明写「夜间不变」（推不出而暂取浅色的写「暂保留浅色取值」）；构建只记变了的，不进覆盖块。
  反过来，说明写了这两句的，写法必须真的与浅色相同（以后浅色改了而夜间没跟着改会报错）。
  夜间与白天不同的，颜色一律引用设计变量（原始色或语义颜色；引用语义颜色时取它的夜间值），不写死。
- 白天取值在对照表里有、夜间又没照那一行取的写 `darkSpecOverride`（被偏离的那一行）；夜间稿另有取值、按对照表与规则没照它取的写
  `darkDesignOverride`（「节点 取值」，如横条夜间稿是 `#F9F9F9`、提单页两条分割线夜间稿是 `#2D2D2D`）。两种都在治理项里逐行写出来，交设计负责人。
- **底与字的夜间对比度**：同一组件里成对登记的「字 / 底」（标签、角标、胶囊、按钮上的字与它的底），夜间对比度不低于 3:1（WCAG 非文字内容与
  大号文字的最低标准；小字按正文 4.5:1 浅色稿里本来就有不少达不到，不强求）。达不到的必须列为推不出，说明里写对比度（D2 评审 I1）。
- 浅色解析值一条都不变：`test/fixtures/component-colors-light.json` 是 D2 之前的产物里全部颜色类组件值的浅色解析值，逐条比对；D3 新增的组件值单独钉住浅色解析值。

夜间取值变了的组件值（101 个）进 tokens.css 的组件与语义深色块、跟随系统块与显式浅色块。夜间设计稿里的新取值按原值登记成原始色（19 个，
其中 6 个带透明度；`rank-gold.860`、`865`、`red.350`、`600`、`yellow.800` 只作透明色的底色登记，不直接引用）：

| 夜间设计稿 | 原始色 | 说明 |
|---|---|---|
| 商详卡片里浅灰块 `#FAFAFC` → `#272727`（7768 色板对比没有，见夜间稿 2835:8345） | `color.neutral.825`、`color.neutral.825-a0` | 新档位，插在 800 与 850 之间；`-a0` 是渐隐终点（透明度 0） |
| 会员金-2 `#F0CB72` → `#F3DB98` | `color.member-gold.250` | 新档位，插在 200 与 300 之间 |
| Brown1/Brown4 `#55331D`、`#955931` → `#77553A` | `color.rank-gold.825` | 新档位，插在 800 与 850 之间 |
| Brown2 `#955931` → `#DCD3B7`（优惠券「可叠加」标签字） | `color.rank-gold.250` | 新档位，插在 200 与 300 之间（评审修复） |
| 疯抢页金色营销标签字 `#B28E60` → `#CEA066` | `color.rank-gold.550` | 新档位，插在 500 与 600 之间（评审修复） |
| 会员券面额区 `#FFF4D9` → `#FFFAED` → `#5E4D25` 30% → `#5A4C28` 30% | `color.rank-gold.860`、`865` 与各自的 `-a30` | 新档位，插在 850 与 900 之间 |
| gold (yyy) Opacity 005 `#FFF9E8` → `#4D452D` | `color.rank-gold.875` | 新档位，插在 865 与 900 之间 |
| 普通券面额区 `#FFEDED` → `#FFF0F0` → `#BA5A5A` 8% → `#E89797` 8% | `color.red.600`、`color.red.350` 与各自的 `-a8` | 新档位 |
| 优惠券「立即膨胀」按钮 `#FF0D01` → `#FFA439` → `#FF3A27` → `#FFB95F` | `color.red.450`、`color.orange.350` | 新档位 |
| yellow-opacity02 `#FFF4CB` → `#8A650F` 40% | `color.yellow.800`、`color.yellow.800-a40` | 新档位，排在 700 之后（评审修复） |

`neutral.825` 与 `neutral.800`、`rank-gold.860` 与 `865` 的色差小于 2，与 D1 的四个一样按原值登记、不复用（夜间稿是设计稿明确指定的取值）。

设计负责人 2026-10-14 决定金色标签描边以夜间稿为准，同样按原值登记 `color.rank-gold.810`（`#7B5A1F`，色板对比 7768:8400「gold (yyy)」Opacity 03 的夜间值，
夜间稿 4 处深金标签 6105:6064、3777:76557、3777:66965、4953:44772 同值）：插在 rank-gold.800 (`#955931`) 与 825 (`#77553A`) 之间，取 810；
与 rank-gold.850（`#735520`）色差 2.38，超过自动合并阈值。它插进来之后，rank-gold.850 与 yellow.800 的最近原始色变成它，说明随之更新。
组件值的夜间取值同样汇总进阶段 6 的两条待确认项：`spec`、`design` 进 `tokens.darkPalette`，`rule`、`unresolved` 进 `tokens.darkDerived`。

### 运行时用到的设计变量（组件暗黑模式 D3）

暗黑模式在页面上要多画两种图层，颜色都登记成设计变量（`test/dark-runtime.test.ts` 钉住），组件用工具类或 `vars`，不写死：

| 设计变量 | 浅色 | 夜间 | 依据 |
|---|---|---|---|
| `color.overlay.night-dim`（遮罩·夜间整屏蒙层，`bg-overlay-night-dim`） | 全透明 | 黑色 16%（`color.neutral.1000-a16`） | 对照表标题「配色方案(适用于全局叠加16%#000000）」；色板对比「全局遮罩」白天 0%、夜间 16%；夜间帧最上层的「全局遮罩」 |
| `color.overlay.image-dim`（遮罩·背景图压暗，`bg-overlay-image-dim`） | 全透明 | 黑色 60%（`color.neutral.1000-a60`） | 对照表规则「背景图叠加60%的黑色」；色板对比「页面背景图蒙层」白天 0%、夜间 60%（「商品图片蒙层」夜间 0%：商品图、banner 不叠） |
| `z.night-dim`（层级·夜间整屏蒙层，`z-night-dim`） | 400 | — | 夜间帧里全局遮罩是最上面的图层，盖住半屏面板与它的遮罩；比 `z.toast` 还高 |
| `home-indicator.bar-color`（横条·跟随页面主题） | 引用 `bar-color-light`（黑） | 引用 `bar-color-dark`（白） | 对照表 `#000000 → #FFFFFF`；夜间稿的横条是 `#F9F9F9`，记 `darkDesignOverride` |

- 两个遮罩的浅色取值是全透明（新原始色 `color.neutral.1000-a0`，说明不写暗黑模式文件，浅色源文件可以引用）；这两层在组件里只在暗黑模式下
  显示（`@ddmc-ds/ui` 的 `ddmc-dark-only`：开关是一个 CSS 变量，与本包 `tokens.css` 用同一套主题选择器），浅色下不渲染。
- 夜间稿里各处背景的压暗并不统一（54%–80%），按规则统一取 60%，写在 `color.overlay.image-dim` 的夜间说明里等设计负责人确认。
- 新登记的两个暗色原始色（`color.neutral.1000-a16`、`color.neutral.1000-a60`，到 D3 为止暗黑模式原始色共 37 个，D4 再登记 3 个、共 40 个）其中 `color.neutral.1000-a60` 也用于浅色主题的统一弹窗遮罩；新变量都标暂定。

### 组件逐个核对时补的设计变量（组件暗黑模式 D4）

D4 把 ui、biz、blocks 与骨架的每个示例在暗黑模式下截图逐张看过、对照夜间稿核对了重点组件，补了下面这些（`test/dark-review.test.ts` 钉住）。
取舍顺序不变（对照表与规则 → 夜间稿 → 推不出），推不出的照实标 `unresolved`、进治理项 `tokens.darkDerived`。

| 设计变量 | 浅色 | 夜间 | 依据 |
|---|---|---|---|
| `tab-bar.bg`（新） | `#F5F5F5`（与原来的 bg-page 同值） | 卡片底 `#1F1F1F` | 夜间稿 2102:33437 底部导航底板 |
| `keyboard.key-bg`（新） | 白（与原来的 bg-card 同值） | 白（暂保留） | 推不出：夜间稿 895:38585 只有浅色系统键盘；不再跟着卡片底变深（黑字原来只有 1.27:1） |
| `coupon-card.member-use-text`（新，从 `member-accent` 拆出） | `#955931` | `#77553A` | 优惠券夜间稿 4755:14981；`member-accent` 夜间改按 4755:14956 取 `#FFF4CB`（新原始色 `color.rank-gold.125`） |
| `product-summary.spec-avatar-icon-color`（新） | `#E6E6E6` | `#2D2D2D` | 对照表 `#E6E6E6 → #2D2D2D`（规格占位图标的切图颜色） |
| `tag.bg-neutral-subtle`（新） | `#F5F5F5`（与原来的页面底同值） | `#2D2D2D` | 规则「标签-填充色替换为6号色」（7256:27809） |
| `select-button.unselected-stroke`、`disabled-fill`、`disabled-stroke` | 不变 | `#999999`、`#2D2D2D`、`#5C5C5C` | checkbox 规则（7256:27926、7256:28098、7256:28007），D2 曾按中性灰一行与「色差小于 2」取值 |
| `select-button.gold-unselected-fill` | 不变 | `#8A650F` 40% | 推不出：先取色板对比 yellow-opacity02 一行（原来保留浅色，夜间是浅金色圆点） |
| `profile-header.subcard-bg` | 不变 | `#1F723C` 0% → 80% | 推不出：先取对照表最接近的绿色描边一行（新原始色 `color.green.800-a0`、`-a80`） |
| `quality-traceability.card-bg-gradient-1`、`title-gradient-base`、`title-gradient-overlay` | 不变 | 全透明、品牌绿、全透明 | 推不出：白色提亮层夜间会成浅色块；卡片底变深后近黑深绿标题字看不清，先取品牌绿（5.31:1） |
| `profile-header.account-icon-size`（新，尺寸） | 13px | — | 账号图标切图的自身尺寸（夜间单色图层要同样大的盒子） |

颜色画在图片里的单色切图（底部导航、今日疯抢标题字、「我的」页设置与通知与账号图标、骑手联系图标、提单页箭头与页签连接块、灵魂菜谱难度图标、
商详规格占位图标）夜间换成同形状、颜色取设计变量的单色图层（`@ddmc-ds/ui` 的 `TintedImg`、`LayerImg` 的 `tint`）；浅色照旧画原切图，像素不变。
没有换、夜间保持原样的 7 张切图列在 `tokens.darkDerived`（D4 评审修复：榜单未选中图标改为着色，「免配送费」子卡底图与今日疯抢翻牌卡补进清单）。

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

## 色板 → 设计变量：颜色映射表

来源：Figma 色板（Figma An7YbG0EWIpL2ha3r1Wd0B 10:30648，全部分组）。中性色、白色透明、各强调色的阶梯映射规则见阶段方案 §2；本表逐个列出实际取值。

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
| （组件内联，不属于色板分组）弹窗/半屏面板遮罩（2026-10-15 统一规范） | `color.neutral.1000-a60` | `rgba(0,0,0,0.6)` |

**本仓库新增的一档（不来自原色板）**：`color.neutral.600` = `#737373`。设计负责人 2026-09-30 的决定（文档站跟进计划 D2）：文档站里未选中的导航文字用它，对齐 HeroUI 文档站实测（v3.2.6，浅色、深色下都是 #737373）。按取值插在 500（`#808080`）与 700（`#4D4D4D`）之间，与这两档的色差 ΔE2000 分别是 5.13 和 13.92，都超过自动合并阈值 2（`tools/figma/snap-rules.json`），所以登记为新档位，不合并。同样标 `provisional: true`，目前只有 `docs.color.fg-nav` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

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

**本仓库新增的一档（不来自原色板）**：`color.blue.800` = `#005CC5`。文档站跟进计划 F5（设计负责人 2026-09-30 的决定 D6：做代码语法高亮）：浅色代码高亮的常量色（`docs.color.code-constant`）。取值照 HeroUI 文档站同款 Shiki 配色 github-light 的常量色（heroui.com 实测，2026-10-08），对叮咚代码底 `#E6E6E6` 是 5.04:1；叮咚现有最深的蓝 `blue.700`（`#0088DF`）只有约 2.9:1，不到正文文字要求的 4.5:1。按取值插在 700 之后，与 700 的色差 ΔE2000 = 16.62，超过自动合并阈值 2（`tools/figma/snap-rules.json`），登记为新档位。标 `provisional: true`，目前只有 `docs.color.code-constant` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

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

**本仓库新增的一档（不来自原色板）**：`color.red.800` = `#B31D28`。文档站跟进计划 F5（设计负责人 2026-09-30 的决定 D6：做代码语法高亮）：浅色代码高亮的关键字色（`docs.color.code-keyword`）。HeroUI 文档站同款 Shiki 配色 github-light 的关键字色 `#D73A49`（heroui.com 实测，2026-10-08）在叮咚代码底 `#E6E6E6` 上只有 3.67:1，叮咚现有的红（最深 `red.700` `#EC1212`）也只有约 3.6:1，都不到正文文字要求的 4.5:1；取同一 Primer 色板深一档的 `#B31D28`（5.39:1）。按取值插在 700 之后，与 700 的色差 ΔE2000 = 13.11，超过自动合并阈值 2，登记为新档位。标 `provisional: true`，目前只有 `docs.color.code-keyword` 引用它；Figma 的原始色集合里还没有这一档（回写待办）。

### 黄 `accentYellow.*` → `color.yellow.*`

| 旧名 | 新路径 | 值 |
|---|---|---|
| `accentYellow.pressed` | `color.yellow.700` | `#D28C11` |
| `accentYellow.primary` | `color.yellow.500` | `#FFB51C` |
| `accentYellow.hover` | `color.yellow.400` | `#FFC745` |
| `accentYellow.scale3` | `color.yellow.300` | `#FFD86E` |

只有 4 档，没有 200/50——原色板本来就没有再往下的取值。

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

**渐变取值形状（阶段 1 final-fix-A 任务 1 修订）**：`$value` 是 DTCG 色标数组 `[{ "color": "#…", "position": 0..1 }, …]`（`position` 是 0~1 的小数，对应 CSS 百分比 ÷ 100）；角度单独放在 `$extensions["com.ddmc"].angle`（单位 deg，CSS `linear-gradient()` 的角度约定：0deg 朝上、90deg 朝右）。构建脚本按 `linear-gradient(<angle>deg, <color> <position×100>%, …)` 拼出 `tokens.css` 里的 CSS 值——**此前的版本不读这两个字段，一律硬编码成 `linear-gradient(90deg, 首色, 尾色)`，把真实角度和色标位置全部丢弃了，现在已改正**。`gradient.brand`（按钮 Primary，`bg-gradient-to-r` 即 90deg）与 `title-tag.gradient.new`（组件值，`linear-gradient(90deg, …)`）本来就是 90deg，两个色标各占 0%/100%，不受这次修订影响；下表「新角度」为空的几个语义渐变（`promo-red`/`promo-red-strong`/`promo-orange`/`promo-yellow`/`member-green-deep`/`member-green`/`member-gold`）当时只有色板取值，没有可参照的真实角度，方向保留构建默认的 90deg、两个色标各占 0%/100%（其中 `gradient.promo-red` 后来由购物车结算栏的「去结算」按钮按 90deg 渲染，见 `packages/blocks/src/cart-settle-bar/index.tsx`）。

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

渐变的两个色标不是别名（不引用 `color.*` 色阶）：色板里这些渐变色标本身就不精确落在对应色相的阶梯上（例如 `gradient.green02` 的 `#24D64E`/`#2DBA59` 都不等于 `color.green.400`/`.500`），直接保留字面值更准确。

**组件值里另有 6 个还原了设计稿真实角度/色标位置的渐变**（也是这次修订的一部分，登记在各自的组件 JSON 里而不是这张表）：`promo-bar.surge-bg`（180deg）、`promo-bar.top-tag-bg`（180deg，多一个 55% 处的中间色标）、`coupon-card.member-bg`（-1.07deg）、`coupon-card.member-button-bg`（92.53deg）、`coupon-card.regular-bg`（-0.91deg）、`coupon-card.cta-bg`（-70.14deg，第二个色标在 110.95% 处——超过 100% 是合法 CSS，渐变在可见区域内还没到纯色就被截断）、`coupon-card.expand-bg`（-70.66deg）。

### 曾计划保留为组件局部常量、后改为组件值的颜色

`标题前标签`（TitleTag）组件里的 `FRENZY_RED`（疯抢）、`TREND_ORANGE`（趋势）、`BABY_PINK`（宝妈严选）、`SELECT_GOLD`（叮咚心选）、`BRAND_DARKRED`（美麒麟）、`NEW_FROM`/`NEW_TO`（新品渐变）等，色板里都没有精确对应的色阶（标注为「Figma 专属值 — 与色板无精确对应」）。**本节曾经的结论——按局部常量例外处理、不登记进 tokens 包——在 Task 4 review 中被推翻**：本仓库架构方案 §3.5 明确「不设局部常量例外：确实需要的特殊值，登记为组件值」，局部常量例外不是本仓库的规则。这些取值现已登记为 `packages/tokens/src/component/title-tag.json` 的 `title-tag.color.frenzy`/`.trend`/`.baby`/`.select`/`.brand-darkred`/`title-tag.gradient.new`（组件内通过 `vars.titleTag.color.*`/`vars.titleTag.gradient.new` 引用），`PRESALE_GREEN`（预售）本就与 `color.brand.default` 精确相等，引用语义值即可，未单独登记。

## 语义颜色一览

| 语义路径 | 引用 | 值 |
|---|---|---|
| `color.text.primary/secondary/tertiary/disabled/inverse` | `neutral.900/700/500/300` 与 `white.1000` | 文字层级：主要、次要、辅助、禁用、反白 |
| `color.text.brand`、`color.text.price` | 别名 `color.brand.default`、`color.price.default` | 见下方「工具类冲突」说明，不单独生成工具类 |
| `color.bg.page/card` | `neutral.50`、`white.1000` | 页面底与卡片底 |
| `color.bg.brand`、`color.bg.brand-subtle` | 别名 `color.brand.default`/`.subtle` | `bg.brand-subtle` 单独生成 `bg-brand-subtle`（先出现，见下） |
| `color.bg.mask` | 别名 `color.overlay.mask` | |
| `color.border.default/subtle` | `neutral.100`、`neutral.50` | 描边·默认只管外框描边；描边·浅是浅分割线 |
| `color.border.divider` | `neutral.100` | 描边·分割线：浅色与描边·默认同值，夜间 `#515151`（设计负责人 2026-10-14 决定，主会话裁定后单独登记） |
| `color.border.brand` | 别名 `color.brand.default` | |
| `color.icon.*` | 与 `color.text.*` 平行 | |
| `color.brand.default/pressed/subtle` | `green.500/700/50` | |
| `color.price.default` | `red.500` | 价格用红色而非绿色 |
| `color.price.member` | `member-green.500` | 会员价（绿卡价）用会员绿 |
| `color.status.success` | `green.500` | 成功色沿用品牌绿 |
| `color.status.warning/error/info` | `yellow.500`/`red.500`/`blue.500` | 警示、错误、信息三种状态色 |
| `color.member.default/pressed/subtle/gold/text` | `member-green.500/700/50`、`member-gold.500`、`member-green.700` | |
| `color.overlay.mask` | `neutral.1000-a60` | 用户 2026-10-15 确认：所有弹窗、半屏面板统一使用 `rgba(0,0,0,0.6)`，浅色、深色主题一致 |

**工具类冲突与解决**：`color.text.brand`/`color.bg.brand`/`color.border.brand`/`color.text.price` 分别与 `color.brand.default`/`color.price.default` 是完全同值的别名。按阶段方案 §3.3，`brand`/`price`/`status`/`member`/`overlay` 生成 `text-`/`bg-`/`border-` 三种工具类，`text`/`bg`/`border`/`icon` 各自也生成一种——这两条规则在 `brand`/`price` 上会撞出同名工具类（比如 `color.text.brand` 想要 `text-brand`，`color.brand.default` 也想要 `text-brand`）。构建脚本按「先到先得」（按变量路径的字母序）分配工具类归属，`color.brand.*`/`color.price.*` 侧胜出，`color.text.brand`/`color.text.price`/`color.bg.brand`/`color.border.brand` 不再单独生成工具类（`tokens.json` 里对应条目没有 `utilities` 字段），但变量本身仍然存在，可以在需要区分语义的地方直接用 `vars.color.text.brand`。`color.bg.brand-subtle`（字母序上先于 `color.brand.subtle`）拿到了 `bg-brand-subtle`，`color.brand.subtle` 只保留 `text-brand-subtle`/`border-brand-subtle`。

## 字体、间距、圆角、阴影等其它取值

- 字体：`font.family.*`、`font.size.*`、`font.line-height.*`、`font.weight.*` 原始值；`text.<standard|header|paragraph|strike|price>.<字号>` 语义组合，共 34 个。`font.family.price`（`DdmcSans, 'PingFang SC', sans-serif`）对应的 `@font-face`（字体文件、500/700 两个字重）声明在 `packages/ui/src/styles.css`，不在本包——tokens 包只登记字族名，不含字体二进制文件（阶段 1 final-fix-A 任务 2）。
- 间距/尺寸/圆角：`dimension.<n>` 包含间距刻度（`0/2/3/4/5/6/8/9/10/12/14/15/16/18/20/24/28/30/32/36/42/44/72`）与圆角刻度（`0/2/4/6/8/12/16/18/24/36`，均已含在上面），并入阶段 1 Task 4–9 商详组件与楼层中出现的像素值（按钮高度 20/30/42、Tag 内边距、Cell 间距、优惠券卡片内部尺寸中「明显是通用刻度」的部分等）；另加 `0.5`（几乎所有 0.5px 描边）与 `1.5`（标题前标签小尺寸内边距）两个小数值，编码为 `dimension.0-5`/`dimension.1-5`。`space.<n>`/`size.<n>`/`radius.<n>` 按各自用途引用需要的 `dimension.<n>` 档位。间距不再登记 0、0.5px 与 1.5px：零间距直接写 0，0.5px 细描边使用 `size.0-5`，1.5px 内边距由标题前标签、温层标签与骑手检测标签各自的组件变量引用；底层原始值保留。
  - **未纳入的一次性数值**：优惠券卡片内部布局（`99`/`102`/`69`/`71`/`78` 等）、标题栏侧栏宽度 `125`、HomeIndicator 横条 `134×5`、状态栏高度 `59`（mockup 专用）等属于单个组件的专属结构尺寸，不具备跨组件复用价值，本阶段没有拉入共享的 `dimension` 阶梯，留给对应组件迁移任务时登记为组件值（`packages/tokens/src/component/`）。
  - `radius.smoothing`：取 Figma/iOS「连续圆角」通行默认值 `0.6`（60%）作为暂定值。
- 阴影：`shadow.level-1..4`，四级投影。
- 层级：`z.base/sticky/overlay/sheet/toast` = `0/10/100/200/300`，阶段方案 §2 给定的固定值（与组件内联的 z-index 无对应关系）。
- 透明度：`opacity.disabled` = `0.4`（「按钮」组件禁用态）；`opacity.mask` = `0.6`（用户 2026-10-15 确认的统一弹窗/半屏面板遮罩）。
- 模糊：`blur.glass` = `9.7px`（「商品主图区」锚点胶囊）。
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

统一遮罩规范（用户 2026-10-15 确认）：`color.overlay.mask`、别名 `color.bg.mask` 与 `opacity.mask` 在浅色、深色主题下均使用 60% 黑色（`rgba(0,0,0,0.6)`）；两条夜间遮罩变量按统一规则归为 `rule`。

## 公共圆角选值（2026-11-03）

新组件优先使用 `radius.3`、`radius.6`、`radius.card`（12px）与 `radius.full`，具体用途见文档站指南「设计变量怎么用」。已有组件的其他有效档位按设计保留。30px、32px 两档为历史普查兼容保留，不作为新组件默认选项；底层 `dimension.*` 和其他类别的尺寸变量不随圆角别名一起删除。
