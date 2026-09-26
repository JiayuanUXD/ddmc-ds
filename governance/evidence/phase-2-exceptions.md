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
| `PingFang SC\|700\|20\|auto\|0` | 1 | src/blocks/预估价明细/index.tsx:25 |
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
