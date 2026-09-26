# 阶段 2 例外登记证据

> final-fix-C（C6，I8）：`governance/decisions/phase-2.json`、`governance/pending/phase-2.json` 里
> 7 条 `kind: 'exception'` 决定的 `ref` 此前指向 `.superpowers/sdd/2026-09-26-phase2-tokens/task-5*.md`
> ——那几份文件是临时工作文档，被 `.gitignore` 忽略，不在仓库里，`ref` 因此无法在 git 里解析。本文件
> 把每条例外的取值、出处、理由集中整理成一份**提交到仓库**的中文证据文档，`ref` 改指向这里的对应小节。
>
> 本文件在 Track B 用修复后的适配器重跑代理普查（`governance/census/2026-09-26-proxy-3/`）之后写成，
> 记录的取值/出处以这次普查结果为准；下面每条例外同时写明它相对上一版决定发生了什么变化（内容修正、
> 措辞修正，或维持不变只是补充证据出处）。

## <a id="typography-auto-line-height"></a>例外：文字样式行高为 auto

**决定**：登记为例外，不新增「auto」行高的设计变量。

**理由**：这些取值的行高都是 `auto`（未设置显式行高，由字体默认行高决定），而设计变量体系里的文字样式
行高字段只登记具体像素值（`tools/figma/src/coverage.ts` 的文字比对逻辑对 `lineHeight === 'auto'` 一律
判定未命中，是比对工具的既定规则，不是缺陷；架构方案 §4.1「组件只能用组合好的文字样式，不能单独用
字号」——如果为 auto 单独开一档变量，等于承认「字号确定、行高不确定」这种半成品组合样式，与既定的
文字样式设计不符）。

**final-fix-C 修正说明**：Track B 重跑普查后（`governance/census/2026-09-26-proxy-3/`），设计上下文/
ddds 适配器的祖先字族继承进一步完善，多组此前记成 `unknown` 字族的取值现在正确读出祖先字族
`PingFang SC`，取值键（`字族|字重|字号|行高|字距`）随字族变化而变化；同时新增了个别之前未覆盖到的
来源（如 NoticeBar、优惠券列表区）。本条例外的取值清单按新普查结果整体重新核对、重新登记，与上一版
（家族多为 `unknown`）不再逐条对应，但覆盖的**设计意图**不变：都是「未设置显式行高的文字」。

**final-fix-D2 修正说明**：`ddds-source.ts` 修复「标识符引用同文件 `const` 字面量常量」（如
`style={{ fontFamily: DDMC_SANS }}`，`DDMC_SANS` 是本文件顶部的字符串常量）后，
`预估价明细/index.tsx:25` 的 `<b style={{ fontFamily: DDMC_SANS, fontSize: 20 }}>` 不再因为
标识符无法解析而回落到缺省字族——`DDMC_SANS` 解析为 `"DdmcSans, 'PingFang SC', sans-serif"`，
取第一个字族，取值键从 `PingFang SC|700|20|auto|0` 变为 `DdmcSans|700|20|auto|0`。这条取值的
设计意图（行高 auto、不新增变量）没有变化，只是字族读数从错误的兜底值变成真实值，随普查重跑
（`governance/census/2026-09-26-proxy-5/`）同步更正本条例外登记的取值与 `digest`。

一并核对过简报点名的三处可能的「读数假象」：
- **评价区 index.tsx:125**：`<div style={{ ..., fontSize: 12 }}>` 是一个横向排列的容器（内含两个
  `<span>` 子节点，各自声明了 `lineHeight: '14px'`/`'16px'`），本身不是文字叶子节点，只是把字号 12
  声明在容器上供子节点继承——容器自己因为没有声明行高被记成 `12|auto`，子节点则各自正确记成
  `12|14`、`12|16`（这两条不属于本例外，从未被计入）。
- **配料营养 index.tsx:49**：同样是容器模式——`列()` 函数返回的外层 `<div>` 声明 `fontSize: 14`，
  两个子 `<div>` 各自声明 `lineHeight: '18px'`（对应「14/18」），容器自身记成 `14|auto`。
- **商品图标签-单/商品图标签-单.tsx:29**：`text-[10px] font-medium leading-none` ——
  `leading-none` 是 Tailwind 具名行高类（倍数 1），适配器已能正确识别并换算成 `10px`（即「10/10」），
  这条已经不会再出现在 auto 分组里，普查结果里也确认没有它的踪迹。
  
  以上三处容器级的 `N|auto` 读数，是「容器把字号声明给子节点继承」这种写法下的固有现象（适配器没有
  区分「文字叶子节点」与「纯样式容器」，与设计上下文侧 `parseDesignContext`/`finalizeText` 已经做的
  区分不同）。是否需要让 ddds 源码适配器也补上同样的「只有真正的文字叶子才记文字样式」判断，属于
  Track B 的适配器改动范围，本条例外只负责如实登记当前普查结果，不代为改动适配器。

**取值清单（`group=typography`，按出现次数）**：

| 取值键（字族\|字重\|字号\|行高\|字距） | 次数 | 示例出处 |
|---|---|---|
| `PingFang SC\|400\|12\|auto\|0` | 4 | src/blocks/优惠活动/index.tsx:31、:32；src/blocks/评价区/index.tsx:125；src/blocks/预估价明细/index.tsx:27 |
| `PingFang SC\|400\|13\|auto\|0` | 3 | src/blocks/预估价明细/index.tsx:21、:24、:30 |
| `PingFang SC\|500\|12\|auto\|0` | 2 | src/components/NoticeBar/NoticeBar.tsx:75、:78 |
| `PingFang SC\|500\|14\|auto\|0` | 2 | src/blocks/优惠券列表区/index.tsx:27；src/blocks/优惠活动/index.tsx:20 |
| `zihunbudingti\|400\|24\|auto\|0` | 2 | 设计上下文 25708:143169、25708:143213（推荐做法/灵魂菜谱） |
| `PingFang SC\|400\|11\|auto\|0` | 1 | src/blocks/预估价明细/index.tsx:34 |
| `PingFang SC\|400\|14\|auto\|0` | 1 | src/blocks/配料营养/index.tsx:49 |
| `PingFang SC\|400\|9\|auto\|0` | 1 | src/components/今日疯抢/今日疯抢.tsx:121 |
| `DdmcSans\|700\|20\|auto\|0` | 1 | src/blocks/预估价明细/index.tsx:25 |
| `Source Han Serif CN\|700\|6.5\|auto\|-0.5` | 1 | src/components/定位/定位.tsx:88 |
| `zihunbudingti\|600\|24\|auto\|0` | 1 | src/blocks/灵魂菜谱/index.tsx:50 |

共 11 组取值、19 次出现。另见 `governance/census/2026-09-26-proxy-3/coverage.md`「已登记例外」表。

## <a id="typography-zero-fontsize-artifact"></a>已撤销：字号读作 0 是排版技巧导致的读数误差

**原决定**：登记为例外，不新增字号 0 的设计变量。

**final-fix-C 处理**：Track B 重跑普查后，该例外原本登记的字号为 0 的取值（父元素 `text-[0px]`
消除行内间隙、真实字号由子元素决定的排版技巧）在新的普查结果（`governance/census/2026-09-26-proxy-3/`）
里已经不再出现——本条例外自己的说明就写明「不是真实的 0 号字设计意图」「是普查读数误差」，既然产生
误差的写法在新普查里已经不再被误读成字号 0（很可能是此前几轮适配器修复顺带纠正了这条读数路径），
按 P2-R6「不得把适配器产物登记为例外」的精神，这条例外已经没有对应的普查数据，直接删除
（`governance/decisions/phase-2.json`、`governance/pending/phase-2.json` 均已移除这条记录），
不再保留占位。如果未来某次普查重新出现字号 0 的取值，应该先确认是否为同类读数误差，再决定是否需要
重新登记。

## <a id="radius-full-round"></a>例外：归并到 radius.full——有限数值实现全圆角

**决定**：全部归并到 `radius.full`，不按具体像素值另开阶梯档位。

**理由**：`radius.full`（9999px）的既有说明已写明「旧仓库多处用 100px 或 50% 实现同等效果（如按钮、
标签、HomeIndicator），统一为足够大的值」。本次普查到的 100px（Button/_Button Medium 胶囊按钮、
评价区域标签）、40px（首屏信息区 33px 高胶囊芯片）、22px（关联一级分类 44px 方形图标做成圆形，22
恰为 44 的一半）三档，都是同一种「用不小于元素一半尺寸的圆角值实现完全圆角/圆形」的实现手法，与
`radius.full` 表达同一设计意图，只是取值大小因元素尺寸而异。

**取值清单（`group=radius`）**：`100`×8（Button/_Button Medium、关联一级分类、评价区域标签）、
`40`×1（首屏信息区规格芯片）、`22`×1（关联一级分类头像图标）；共 10 次出现（final-fix-C 按
`governance/census/2026-09-26-proxy-3/values.json` 的真实计数更新——Track B 重跑普查后 `100`px
一档的出现次数从 11 变为 8）。见 `governance/census/2026-09-26-proxy-3/coverage.md`。

## <a id="spacing-space-between-artifact"></a>例外：227px 间距——固定间距值，理由改为「Figma 固定宽度布局间距」

**原决定**：登记为例外，认为是 Figma「两端对齐」自动布局在某个具体实例宽度下换算出的派生间距。

**final-fix-C 修正（M10）**：原理由缺乏证据支撑——设计上下文导出文件里这一行的实际写法是：

```
<div className="content-stretch flex gap-[227px] items-center relative shrink-0 w-full"
     data-node-id="25708:143134" data-name="标题">
  <div className="... flex-[1_0_0] ..." data-node-id="25708:143135" data-name="左侧标题">…</div>
  …（右侧箭头图标）
</div>
```

（`census/proxy/dc/022-25708-143133-agent-a397ac.txt` 第 6 行起）——这是一个**固定的** `gap-[227px]`
Tailwind 类，紧邻的这一行本身**没有** `justify-between`（两端对齐）类。原理由断言它是「两端对齐自动
布局换算出的派生值」，但导出文件里找不到能验证这个断言的痕迹，是过度推测，按 M10 评审意见改正为更
谨慎的表述。

**修正后的理由**：227px 是设计上下文导出时这一行的间距被固化成的一个具体像素值，紧邻的左侧标题区域
使用 `flex-[1_0_0]`（弹性伸展），说明这一行的实际视觉间距由弹性布局决定，`gap` 声明的这个具体值很
可能是 Figma 导出工具在这一个实例的具体宽度下计算出、写死进静态类名里的中间结果（无论 Figma 源文件
里这一处是否设置了「两端对齐」，导出成静态 Tailwind 类之后都看不出来），不是设计师从间距阶梯里选定
的固定间距值，也不是能在其它宽度下复用的通用间距——按 ruling P2-R6 分类为「例外」（不是语义间距、
不是未来组件变量、也不是与既有阶梯的近似误差），不纳入 `space.*` 阶梯，不代表设计师真的选择了 227
这个具体数值。

**取值清单（`group=spacing`）**：`227`×1，来自设计上下文「常见问题」标题行 `gap-[227px]`
（`25708:143134`）。

## <a id="opacity-binary-visibility"></a>例外：透明度 0 是二元可见性开关

**决定**：登记为例外，不新增 `opacity.0` 变量。

**理由**：ddds「关联推荐」子分类选中下划线用 `opacity: on ? 1 : 0` 做「选中/未选中」二元切换，0 只是
「隐藏」这个状态本身，不是某个需要在 `opacity.*` 阶梯里标准化、供多处复用的透明度设计取值。设计上下文
与 ddds 源码两处独立来源印证的是同一处实现。

**取值清单（`group=opacity`）**：`0`×2，来自「关联推荐」选中态下划线指示器的 `opacity: 0`
（未选中）/`1`（选中）二元切换。

## <a id="soul-recipe-illustration-colors"></a>已推翻：灵魂菜谱食材插画色

**原决定**：登记为例外，不纳入色板。

**final-fix-C 处理**：这 4 个取值——芯片底色 `#FFDBB4`（设计上下文 `25708:143163`）、标签文字
`#763900`（`25708:143167`）、说明文字 `#FFF4CB`（`25708:143168`）、配图描边 `#FFEAD3`
（`25708:143161`），并有 ddds 侧注释印证（`src/blocks/灵魂菜谱/index.tsx:58,63,69`）——重新核对
后确认是**界面 UI 颜色**（卡片背景、文字色、描边色），不是「插画本身的画面颜色」，原判断有误（本条
例外的旧说明称其为「手绘食材插画/封面配图本身的画面颜色」，与实际取值来源不符：这四个都是卡片壁纸
之外的 UI 元素配色，不是插画像素本身的颜色采样）。改为 P2-R6 分类规则第 ② 类「未来组件变量」处理：
Track D 会把这 4 个颜色新增为 `soul-recipe.*` 组件层设计变量（`census/proxy/config.json` 的
`componentMap` 已经把「灵魂菜谱」映射到 `soul-recipe` 组件，供 Track D 落地后这些取值自动被正确
归属）。本例外因此改判 `rejected`（推翻），通过 `pnpm governance resolve
exception.soul-recipe-illustration-colors --status rejected` 记录；这 4 个取值在 Track D 补上
对应变量之前会短暂显示为「未覆盖」，是预期之内的过渡状态，不是新缺陷。

## <a id="snap-frenzy-price-tag-bg-to-red-50"></a>例外：归并到 color.red.50——ΔE2000=2.19，略高于自动归并阈值

**决定**：归并到 `color.red.50`，不新增独立色值。

**理由**：ddds「疯抢价标签」底色 `#FFF0F0` 与既有变量 `color.red.50`（`#FFF5F5`，已被
`tag.bg-red-subtle`/`promo-bar.red-chip-bg`/`price-estimate.header-bg` 等多处组件值引用）的
ΔE2000 为 2.19，略高于自动归并阈值 2（工具因此判定未命中），但视觉上是同一个「极浅红底」，判断为
取样精度差异而非刻意选择的不同颜色。

**取值清单（`group=color`）**：`#FFF0F0`×1，来自「疯抢价标签」底色；与 `color.red.50`
（`#FFF5F5`）ΔE2000=2.19，归并。

---

以下 6 条例外是 final-fix-D（Track D）新增：Track C report 列出的 37 组、76 次出现的未覆盖取值里，
除了 D1（`space.stack.*`/`space.inline.*`/`size.avatar.*`/`size.thumbnail.*`）、D2（灵魂菜谱 4 个
颜色）覆盖的部分，以及归属到已有/新增组件变量（`packages/tokens/src/component/*.json` 的
`product-card.image-badge-text-dark`、`product-image-tag-single.text`/`text-red`/`border-red`、
`dingdong-features.tile-label-text`）、语义变量（`color.status.error-subtle`/`error-border`、
`text.paragraph.14-loose`、`text.header.10`、`size.0-6`）的部分，剩余按 ruling P2-R6 逐条分类，
登记为下面 6 条例外。另有 6 处取值确认是 ddds-source.ts 适配器的局限（不解析 `style={{ fontFamily:
本地字符串常量 }}` 里的标识符引用，误读成继承的默认字族），按「不得把适配器产物登记为例外」的规则
不在此登记，改为报告（见本文件末尾「本次未登记为例外、已报告的适配器局限」一节，以及
`final-fix-D-report.md` 的关注点）。

## <a id="component-scoped-values-outside-category-matching"></a>例外：组件专有取值已有对应变量，覆盖率工具的类别比对规则不含组件层

**决定**：登记为例外，不新增变量（对应变量均已存在）。

**理由**：这 7 组取值逐条核对后，设计变量清单里都已经有精确对应的组件层变量，未覆盖只是因为
`tools/figma/src/coverage.ts` 的既定类别比对规则本身不检查组件层的这几种取值：
- **间距（spacing）**：只与 `space.*` 语义阶梯比较像素差，不与组件专有的一次性 `dimension` 值比较
  （代码注释原文：「不含组件专有的一次性 dimension 值」）。
- **透明度（opacity）**：只与 `opacity.*` 顶层路径段下的 `number` 类型变量比较，不含组件层
  `number` 类型变量。
- **渐变（gradient）**：只与 `$type: gradient` 的变量按规范化字符串精确比对，不会跨类型匹配到
  `$type: color` 的变量；其中 3 条对应的变量因为「两个色标同色，本质是纯色」已经在 final-fix A4
  被改成 `$type: color`（品控溯源的两处叠加层、今日疯抢的纯白底），改类型后自然不再参与渐变类别比对。

这是覆盖率工具的既定类别边界（每一条边界本身都有明确理由，不是缺陷），不是缺少变量，因此不重复
新增变量，登记为例外，如实说明每条取值对应哪个既有变量。

**取值清单**：

| 分组 | 取值 | 次数 | 已有对应变量 |
|---|---|---|---|
| `gradient` | `GRADIENT_LINEAR\|#000000@0.6:0,#000000@0.6:1@90` | 2 | `quality-traceability.title-gradient-overlay`（`$type: color`，`rgba(0,0,0,0.6)`） |
| `gradient` | `GRADIENT_LINEAR\|#FFFFFF@0.4:0,#FFFFFF@0.4:1@90` | 2 | `quality-traceability.card-bg-gradient-1`（`$type: color`，`rgba(255,255,255,0.4)`） |
| `gradient` | `GRADIENT_LINEAR\|#FFFFFF:0,#FFFFFF:1@90` | 1 | `today-frenzy.module-bg-base`（`$type: color`，别名 `color.white.1000`） |
| `spacing` | `60` | 2 | `tab.padding-x-two-col` = 60px |
| `spacing` | `69` | 1 | `product-card.image-tag-right-gap` = 69px |
| `spacing` | `78` | 1 | `coupon-card.content-padding-right-with-button` = 78px |
| `opacity` | `0.3` | 1 | `review-area.star-empty-opacity` = 0.3 |

共 7 组取值、10 次出现。

## <a id="insufficient-attribution-evidence"></a>例外：出处证据不足，暂不新增变量

**决定**：登记为例外，暂不新增语义/组件变量。

**理由**：这 4 组取值的出处只有数字节点 id（设计上下文根屏缺中文 `data-name`，无法判断真正属于哪个
组件/楼层）或所属楼层没有对应的组件文件——与 `componentMap` 现有 43 条映射的构建方法一致
（final-fix-C：只在能核对该 id 下全部取值内容、确认语义内容后才登记映射，其余数字 id 证据不够充分
时不登记，让它落回未覆盖）：本次同样没有找到足够证据支持新增映射或语义变量，代为决定登记为例外，
留待下次普查（真实 REST 普查，或设计上下文补全中文 `data-name` 后）重新核对，不是永久判定这些取值
不需要变量。

**取值清单（按出现次数）**：

| 分组 | 取值 | 次数 | 备注 |
|---|---|---|---|
| `color` | `#999999` | 1 | 「关联一级分类」楼层，无对应组件文件 |
| `color` | `#FFFFFF@0.5` | 1 | 无中文名节点 |
| `gradient` | `GRADIENT_LINEAR\|#9DFF4C:0,#CBF529:1@90` | 1 | 无中文名节点 |
| `gradient` | `GRADIENT_LINEAR\|#FF3133:0,#EC1212:1@90` | 1 | 无中文名节点 |

共 4 组取值、4 次出现。

**登记后追加说明**：本条例外最初还登记了 `typography PingFang SC\|500\|10\|11\|0`×3（出处同样是
无中文名的设计上下文节点 id，与上表其余四条证据同样不足）；D3 另外新增的语义变量 `text.header.10`
（10px/12px、字重·中等，见「按类别补全」一节）落地后，重新核对覆盖率发现这条取值的字号/字重/字族
与 `text.header.10` 完全一致，行高差 1px 落在自动归并容差内——它已经被 `text.header.10`「按规则
归并」命中，不再需要靠这条例外兜底，登记后随即从本例外的取值清单里移除（决定摘要/digest 已同步
更新，避免历史记录与当前覆盖率结果不一致）。

## <a id="menu-triangle-border-css-hack"></a>例外：Menu 三角箭头的 CSS border 三角形技巧，不是描边设计取值

**决定**：登记为例外，不纳入 `size.*` 阶梯。

**理由**：ddds「Menu」组件顶部三角箭头用经典的 CSS border 三角形技巧实现（
`src/components/Menu/Menu.tsx` 第 19-26 行：`width:0; height:0; border-left: 7px solid
transparent; border-right: 7px solid transparent; border-bottom: 6px solid <菜单底色>`），7px 是
三角形的几何宽度（决定箭头多宽），不是视觉描边宽度设计。普查按统一规则把所有 `border*` 属性记成
`size.strokeWeight` 是工具对「描边宽度」这一类别的既定通用规则（对绝大多数真实描边都是对的，不是
针对本例的误判），但这个具体值本身不代表可复用的描边宽度设计意图，代为决定登记为例外。

**取值清单（`group=size.strokeWeight`）**：`7`×2，来自 `src/components/Menu/Menu.tsx` 第 22-23
行三角箭头的 `borderLeft`/`borderRight`（同一箭头的另一条边 `borderBottom`=6px 已精确命中既有
`size.6`，不在未覆盖清单里，不需要登记）。

## <a id="fzcuyuan-decorative-one-off-font"></a>例外：FZCuYuan 手写体，商品卡片图片角标一次性装饰字体

**决定**：登记为例外，不新增字族变量。

**理由**：「商品图-三」图片角标上叠加一段 10px/10.5px 的 `FZCuYuan-M03S`（书法手写风格字体）文字，
与该角标已登记的另外两段文字样式不同（`product-card.image-badge-text-style` 13px bold、
`product-card.image-badge-mini-text` 6.5px semibold）——`FZCuYuan-M03S` 全仓库唯一一处使用，是
这一处角标专属的装饰性字体，不是可复用的字族选择。final-fix-C（I3）已确认这条记录不再是假阳性
命中 `text.strike.10` 的误判（旧版字族比对逻辑允许跨字族撞上数字组合相同的变量），是真实存在但
一次性的装饰字体，不需要为它新增字族变量。

**取值清单（`group=typography`）**：`FZCuYuan-M03S|400|10|10.5|0`×1，来自设计上下文「商品图-三」
图片角标（`text-shadow: 0px 0px 0.5px rgba(39,95,237,0.5)`，与 `product-card.image-badge-shadow`
同一处角标），`census/proxy/dc/048-23635-8904-agent-aade49.txt` 第 294 行（同一节点在
`census/proxy/dc/054-*`、`086-*` 两份重复导出里各出现一次，已按 `data-node-id` 去重只计一次）。

## <a id="review-area-rate-label-tracking-glyph"></a>例外：评价区好评率标签单字符异常字距，Figma 导出的单字符怪异现象

**决定**：登记为例外，不新增变量。

**理由**：「近1个月好评率」标签在设计上下文里被拆成两个 `<span>`：「近1个月好评」（12px/18px/
semibold，与既有 `review-area.rate-label-text` 完全一致）与单独的「率」字（同字号/行高/字重，但
多了 `tracking-[3px]` 的字距）。同一个词的最后一个字单独设了 3px 字距、其余字符没有，视觉上没有
理由让一个词内部字距不一致，判断为 Figma 导出时对单个字符的偶然调整（如选区残留），不是刻意的排版
设计——「率」字的核心样式（字号/行高/字重）已经由 `rate-label-text` 覆盖，只差这个孤立的字距差异，
不为此新增变量。

**取值清单（`group=typography`）**：`PingFang SC|600|12|18|3`×1，来自设计上下文「评价区域」
「近1个月好评率」标签最后一个字「率」，`census/proxy/dc/058-18716-9531-agent-afba1f.txt` 第 53 行。

## <a id="approximate-or-missing-font-family"></a>例外：近似或缺失字族替换，归并到已有组件变量

**决定**：两条都归并到已有变量，不新增变量。

**理由**：2 组取值都是「Figma 设计规格与已登记变量的字族一致，但普查读到了另一个字族」的近似归并，
但成因不同：
1. `quality-traceability.title-text` 的说明本身已写明「Figma 字体为 Alimama FangYuanTi
   Bold-Round（项目未内置），以粗体近似」——这是既有的、有意的字族替换决定；字族严格比对（C1）
   修复后，仍使用原始 Alimama 字族的这条记录不再命中该变量，是 C1 明确预告的已知副作用（简报原文
   「建议 Track D 评估是否要为『有意近似替换字族』的变量登记例外」），归并到 `quality-traceability.
   title-text`。
2. `ingredient-badge.text` 的字族取自设计上下文（Figma 规格为 `Roboto`），但 ddds 组件源码
   （`src/components/配料标识/配料标识.tsx` 第 22 行）本身没有声明任何 `font-family` 覆盖，实际
   渲染继承页面默认 `PingFang SC`——是 ddds 组件实现与 Figma 规格之间的字族缺口（组件没有显式加载
   Roboto 字体），不是普查工具的读数错误（设计上下文侧确实独立记到了 `Roboto|600|12|13|0`，已经
   精确命中 `ingredient-badge.text`；ddds 侧记到的是 `PingFang SC|600|12|13|0`，两条是同一个真实
   设计意图在两个来源上的不同体现）。归并到 `ingredient-badge.text`，供阶段 3/4 组件实现时核实
   是否需要给这段文字补上 `font-family: Roboto` 声明。

**取值清单（`group=typography`）**：

| 取值 | 次数 | 出处 | 归并到 |
|---|---|---|---|
| `Alimama FangYuanTi VF\|700\|13\|18\|0.6` | 1 | 设计上下文「Vega」 | `quality-traceability.title-text` |
| `PingFang SC\|600\|12\|13\|0` | 1 | ddds `src/components/配料标识/配料标识.tsx:22` | `ingredient-badge.text` |

## 本次未登记为例外、已报告的适配器局限

final-fix-D（Track D）核对 Track C report 的 37 组未覆盖取值时，发现以下 6 组、7 次出现的取值
uncovered 的真正原因是 `tools/figma/src/proxy/ddds-source.ts` 的一个共同局限：`scanTsFile`/
`handleStyleObject` 解析 `style={{ fontFamily: 某个标识符 }}` 时，如果这个标识符是引用文件顶层
`const X = "字面量字符串"` 声明（而不是直接写字面量字符串），当前不会解析这个引用，会退回祖先
文字上下文继承的默认字族（多为 `PingFang SC`），而不是标识符实际指向的字符串（如
`DDMC_SANS = "DdmcSans, 'PingFang SC', sans-serif"`）。

已逐条核对确认：这 6 组取值对应的设计变量**全部已经存在**（`text.price.16`/`text.price.28`/
`text.price.14`/`text.price.36`/`review-area.rate-value-text`/`member-badge.number-text`），
只要 `DDMC_SANS` 被正确解析成 `DdmcSans, 'PingFang SC', sans-serif`（首字族 `DdmcSans`），就会
精确命中——这是纯粹的适配器读数问题，不是缺变量、不是设计决策，按「不得把适配器产物登记为例外」
的规则不登记为例外，也不新增变量（新增会是重复登记）：

| 取值 | 次数 | 出处 | 正确解析后应命中 |
|---|---|---|---|
| `PingFang SC\|700\|16\|18\|0` | 2 | `src/components/价格/价格.tsx:21,23` | `text.price.16` |
| `PingFang SC\|700\|28\|36\|0` | 1 | `src/components/价格/价格.tsx:22` | `text.price.28` |
| `PingFang SC\|700\|14\|16\|0` | 1 | `src/components/优惠券卡片/优惠券卡片.tsx:54` | `text.price.14` |
| `PingFang SC\|700\|36\|44\|0` | 1 | `src/components/优惠券卡片/优惠券卡片.tsx:55` | `text.price.36` |
| `PingFang SC\|500\|13\|18\|0` | 1 | `src/blocks/评价区/index.tsx:72` | `review-area.rate-value-text` |
| `PingFang SC\|700\|9\|8\|0.63` | 1 | `src/blocks/评价区/index.tsx:38` | `member-badge.number-text` |

修好 `ddds-source.ts` 对本地字符串常量标识符的解析（Track B 的适配器改动范围）后，这 6 组取值
应该会从「未覆盖」变为「精确命中」，覆盖率会相应提高，不需要任何新变量或例外。已通过
`final-fix-D-report.md` 的关注点一节与一条 `spawn_task` 报告此局限，供后续会话跟进。
