# 定位（LocationBar）使用规则

> 视觉源：ddds `src/components/定位/`（Figma node `22716:7743`）。**注意消歧义**：对应的是 ddds
> `src/components/定位` 这个组件，不是页面楼层 `src/blocks/定位栏`（那是包了一层业务事件的楼层，
> 阶段 3 任务 11 只迁移组件本身，见 task-11-rulings.md 裁决 3）。

## 什么时候用

首页顶部地址栏，显示收货地址 + 站点名称，含消息入口。固定叠在首页头图（深色/彩色背景）上。

## 什么时候不用

- 地址列表/编辑页 → 不用此组件，用 `Cell` + `NavBar`
- 此组件仅用于首页顶部固定位置，不要放在白色/浅色背景上（文字/图标固定反白，见「常见误用」）

## 变体选择

无布局变体，结构固定。只有 `address`/`site` 两个数据 prop，都是必填（Track C：见下方「决策：
address/site 改为必填」）。

## 关键 Props

- `address`/`site`：必填；地址超长时省略号截断（`min-w-0` +
  `overflow-hidden text-ellipsis whitespace-nowrap`，两层 flex 子元素都要 `min-w-0` 才能让截断
  真正生效）
- `onAddressPress`：点击地址区域（地址文字 + 站点胶囊 + 下拉箭头，是**同一个**点击目标，与 ddds
  一致）时触发
- `onMessagePress`：点击右侧消息图标时触发

## 决策：address/site 改为必填（Track C，fix-wave.md）

原来 `address`/`site` 都是可选 prop，默认值取 ddds 组件自身的示例数据（"张建创业工坊"/"唐镇站"）。
final-review.md 把这个默认值点名为"掩盖缺失数据的 mock 默认值"：调用方如果忘记传，页面上会真的渲染
出一个看起来是真实门店/地址的文案，而不是暴露出"这里漏传了数据"这个问题——不像"标签角标"那种真的
可以没有数据、合理表现为空的场景（对照 `Badge.text`），收货地址/站点对这个组件而言是核心内容，不存在
"合理地什么都不显示"的空状态。改为必填后，遗漏在编译期就会报错，而不是等到线上渲染出一个错的地址。
所有既有 demo 已经显式传入原来的默认值，画面不受影响。

## 决策：两个可选交互点都用 OptionalPressable，福利中心图形不是（task-11-rulings.md 裁决 3）

- **地址区域**：`onAddressPress` 缺席时渲染视觉相同但不可交互的 `<span>`（mockup 场景），不是渲染
  一个按下去没反应的假按钮（P1-R11）。
- **站点胶囊**：只是地址按钮内部的一个装饰性文字块（半透明底色 + 文字），ddds 里它和地址文字、下拉
  箭头共享同一个 `<button onClick={onAddressPress}>`（`定位.tsx` 第 30-61 行），**不是**独立的可点击
  目标——task-11-rulings.md 裁决 3"a station/site badge if ddds makes it tappable"这句话的"if"在
  ddds 里不成立，因此没有给它单独的 `onSiteClick` 之类的 API。
- **消息图标**：`onMessagePress` 缺席时同理不可交互。
- **福利中心装饰图形**（右侧带渐变底的圆形图标）：ddds 源码里这个元素是纯 `<div>`（`定位.tsx`
  第 66-94 行），从未有过 `onClick`，本组件的契约里也没有为它设计任何回调——它不是"回调恰好没传"的
  可选交互点，是**从设计上就没有交互语义**的纯装饰。因此不用 `OptionalPressable`（那是给"这个点击
  目标本来就是可选的"场景用的），直接渲染成 `aria-hidden` 的 `<div>`，不参与 Tab 顺序。

## 决策：地址区域无障碍名称——去掉覆盖用的静态 aria-label（fix round 1，P3-R19）

**fix round 1 之前的问题：** 地址按钮曾经写死 `aria-label="查看收货地址"`。有 `aria-label` 时，
无障碍名称**完全**由它决定，可见内容（地址文字"张建创业工坊"、站点"唐镇站"）会被整个覆盖掉——屏幕
阅读器永远只念"查看收货地址"，念不出用户实际收货地址是什么，违反 WCAG 2.5.3（Label in Name：可见
文案必须包含在无障碍名称里，语音输入用户需要能用看到的文字去匹配控件）。

**修复：** 去掉这个 `aria-label`，让无障碍名称改由可见内容自动算出（浏览器的 name-from-content
规则：把按钮内所有文本节点拼起来）——也就是地址文字 + 站点文案。为了不丢失"这是地址"这层上下文
（原来的 `aria-label` 至少说明了这是"收货地址"，不只是一段文字），在按钮内容最前面加一个视觉隐藏的
`<span className="sr-only">{addressPrefixLabel}</span>`（Tailwind 内置的 `sr-only` 工具类，
`dialog.demos.tsx` 已有先例）——视觉上不可见，但仍然是可访问树里的文本节点，参与 name-from-content
计算，最终无障碍名称是"收货地址：张建创业工坊唐镇站"这样的拼接，既保留了上下文，又完整包含可见
文案。

**`addressPrefixLabel` prop（Track B 收口）：** 这个视觉隐藏前缀曾经是写死的字符串常量，
final-review.md 把它与 NoticeBar/Notification 关闭图标、ImageViewer 关闭按钮、Keyboard 归为
同一类"硬编码无障碍名称"问题。按 CONVENTIONS.md §5 改成 `addressPrefixLabel?: string` prop，默认
「收货地址：」，可覆盖；不传时行为与 fix round 1 完全一致。

## 决策：福利中心图形——ddds 原始三层资产（fix round 1，P3-R19 更正）

**fix round 1 之前的做法（已废弃，原文保留供参考）：** ddds 的福利中心图标是 3 层叠加的复杂插画
（外层渐变圆 `welfare-outer1.svg` + 白色遮罩 `welfare-outer2.svg`（裁切内部插画的可见范围）+ 内部
多色蔬果/丝带插画 `welfare-inner.svg`，共用了 6+ 种渐变/纯色）。本设计系统当时没有"组件自带一批多层
插画资源"的先例，简化成了两层：最外层渐变圆用 `location-bar.welfare-gradient`（`$type:"gradient"`，已于 fix round 1 后删除）
CSS 还原，内部插画替换成 `<Icon name="Gift" size={12} className="icon-brand">`。

**fix round 1 更正：** P3-R19 裁决把资产搬运扩展到了 `packages/ui/src/<component>/assets/`（`MindBelt`/
`CouponCard` 已经是"组件自带 svg 资源"的先例，见 `mind-belt/assets/`/`coupon-card/assets/`——之前说
"没有先例"的前提本身就不成立），因此不再需要简化：`welfare-outer1.svg`/`welfare-outer2.svg`/
`welfare-inner.svg` 三个文件按 ddds 原样搬运到 `location-bar/assets/`（byte-for-byte），照抄
`底部导航.tsx:51-55` 的 `LayerImg` 写法按 outer1→outer2→inner 的顺序绝对定位叠放，层的位置换算自
`定位.tsx:71,77,81` 的像素值（24×24 容器，见 `location-bar/assets/layers.ts` 的换算注释），不再用
`<Icon name="Gift">` 替代内部插画，也不再用 CSS 渐变还原外层。外层渐变现在是资产自身的一部分，
`location-bar.welfare-gradient` 这个组件值随之失去消费者；它是本任务新增、从未发布过的组件值，因此由主会话
在 fix round 1 之后直接删除（commit 711f6c8，同 Task 10 删除 `menu.top` 的先例），ddds 的渐变取值仍保存在
资产文件 `welfare-outer1.svg` 里。

"免费菜"印章文字保留（ddds 明确写了这行字，且阶段 2 census 已经为它登记了专属颜色
`location-bar.badge-text`），字号/字重继续用组件值 `location-bar.welfare-stamp-text`（6.5px、
bold，ddds `定位.tsx` 第 88-91 行）。**两处此前"未复刻"的细节，fix round 1 已经补上**（详见下一节
「决策：字间距与衬线字体——更正此前的错误结论」）：`letterSpacing: -0.5px` 和衬线字族
`"Source Han Serif CN", "Noto Serif CJK SC", serif` 现在都按 ddds 原样登记，不再退化成
`font.family.base` 无衬线小字。文字位置也改为绝对定位（`top:14.5` 换算成 60.4167%，水平方向仍是
`left:50%`+`translateX(-50%)` 居中），与三层图像资产用同一套定位方式，不再依赖 flex 居中——
`welfare-inner.svg` 描绘的插画本身占据容器上半部分，文字需要贴着底部才能落在正确的视觉位置。

## 决策：字间距与衬线字体——更正此前的错误结论（fix round 1，P3-R19）

Task 11 曾经认为"本仓库的 `typography` 组合样式没有字间距这个字段"、"本仓库未注册衬线字族，不能用
字面量"，两条都是**没有查证据就下的结论，均为假**：

- `letterSpacing` 早就是 `typography` 组合的可选字段（`packages/tokens/scripts/build.ts` 的
  `typographyLetterSpacing()`），阶段 2 任务 5 的普查阶段就已经为 `member-badge.number-text`/
  `unit-text`、`product-card.image-badge-text-style`、`quality-traceability.title-text` 登记过
  带字间距的排版值，不是这次才新增的能力；
- 装饰性字体字面量（不别名到任何 `font.family.*`）也早有先例：`dingdong-features.tile-label-text`
  （`packages/tokens/src/component/dingdong-features.json` 第 77 行）就是同一个
  `"Source Han Serif CN", "Noto Serif CJK SC", serif`。"没有注册衬线字族"这句话本身没错（本仓库确实
  没有 `font.family.serif` 这样的别名），但由此推出"所以不能用这个字面量"是错的——`fontFamily` 字段
  接受任意字符串字面量，不要求先注册成命名字族。

fix round 1 按 `定位.tsx` 第 89-90 行原样登记：`location-bar.welfare-stamp-text` 的 `fontFamily`
改成字面量 `"Source Han Serif CN", "Noto Serif CJK SC", serif`，新增 `letterSpacing: "-0.5px"`。
读取方式对称于 `font`：`font: vars.locationBar.welfareStampText` 取字重/字号/行高/字族，
`letterSpacing: vars.locationBar.welfareStampTextLetterSpacing` 单独取字间距——与
`vars.memberBadge.numberTextLetterSpacing` 这类已有 `letterSpacing` 字段的组件值用法完全一致。
这条更正同样已经同步到 `location-bar.json` 的 `$description` 与 task-11-report.md。

## 决策：地图钉/消息图标沿用图标库 `Location`/`Bell`，未新增裸图标资产（fix round 1，P3-R19）

ddds `icon-map-pin.svg`/`icon-message.svg` 都是单色纯白填充（`fill="var(--fill-0,white)"`），设计上
就是给换色用的——这类"单色、意图被换色"的图形，按 CLAUDE.md「图标必须用 `<Icon>` 组件」，应该走
`<Icon>`，不是搬运成组件私有资产（与福利中心那 3 层多色插画性质不同：那 3 层各自锁死了具体颜色/渐变，
换色会破坏设计，这才是资产搬运的候选）。P3-R19 要求把 ddds 图形与当前使用的库内图标（`Location`/
`Bell`）在 4× 放大下逐一比对轮廓：

- **地图钉**：ddds 是实心填充的水滴形（外轮廓圆润，尖端朝下）+ 中心镂空圆孔（`fill-rule="evenodd"`
  裁出的孔洞），`viewBox="0 0 11.25 13.6696"`（宽高比 0.823）。库内 `Location` 是描边轮廓的水滴形
  （同样圆润顶部、尖端朝下）+ 内部一个描边圆环，`viewBox="0 0 16 16"` 里的路径实际包围盒约
  10.1×12（宽高比 0.84）。两个宽高比几乎相等（0.823 vs 0.84，相差 2%），"水滴+中心圆"这个轮廓构成
  完全一致，唯一差异是渲染手法：ddds 是实心填色，`Location` 是线性描边——这是本设计系统整个 Icon
  库统一的单色线性风格（对比 `Home`/`Category`/`Cart`/`User` 等，全部走 `stroke`，只有极少数图标用
  `fill` 画装饰性小圆点），不是这一个图标的特例，也不是需要另开一套"实心地图钉"图标族来解决的问题。
- **消息/铃铛**：ddds `icon-message.svg` 的路径是钟形穹顶 + 下方展开的底座横杆 + 底座下方一个独立的
  小矩形（钟舌/铃锤），实心填充。库内 `Bell` 是同样"穹顶 + 底座横杆 + 底座下方一小段"的三段式构图，
  换成描边线条。两者的部件构成、相对位置、相对比例都一致，同样只是实心填色 vs 线性描边的库级风格
  差异。
- **结论**：两组轮廓在放大对比下是同一个图形概念、同一套相对比例，差异只来自"ddds 单色填充资产"与
  "本设计系统统一的单色线性图标库"这两种渲染范式本身的区别，采用这套图标库就必然带来这个差异，不是
  `Location`/`Bell` 这两个具体选择的问题。继续沿用 `Location`/`Bell`，不新增裸图标族。
- **地图钉尺寸偏差**：ddds 渲染 15×15（`定位.tsx` 第 37 行），`<Icon>` 只有 12/16/24/32 四档，15 介于
  12 和 16 之间但更接近 16——取 `size={16}`，比 ddds 大 1px（16 vs 15，偏大方向，约 +6.7%），不是往小
  取整。

## 决策：地址区域触控热区——扩展量只加在纵向（Track B：CONVENTIONS.md §8，纯 CSS 机制）

ddds 整条组件高度固定 24px（`定位.tsx` 第 27 行），远低于 44px 触控标准。地址区域的可点击宽度已经
足够大（`flex-1` 占满剩余空间），只用 `hit-area-min-y` 工具类纵向扩展（透明 `::before`，
`max(100%, var(--size-touch-min))`，视觉不变），不需要横向扩展；消息图标是独立的 24×24 小图标，
用 `hit-area-min` 四边对称扩展到 44×44。两者相距足够远（中间隔着福利中心装饰图形与 `space.12`
间距），扩展后不会互相重叠，也不会侵入福利中心的可见范围（消息图标向左的扩展量 10px 小于两者
间距 12px）。与旧的 `touchTargetExpansion` 不同，这两个工具类都不需要 JS 知道地址区域/消息图标
各自的可见高度是多少。

## 示例

```tsx
<LocationBar
  address="上海市浦东新区世纪大道XX号"
  site="陆家嘴站"
  onAddressPress={() => navigate('/address')}
  onMessagePress={() => navigate('/message')}
/>
```

## 常见误用

- 在非首页顶部使用（此组件文字/图标固定反白，设计上叠于绿色/深色背景）
- 放在白色/浅色背景之外使用（文字/图标不可见）
- 用这个组件展示非地址信息
- 给福利中心装饰图形接回调（它在设计上就没有交互语义，见「决策」）
- 给地址按钮加一个描述性的静态 `aria-label`（会覆盖掉可见的地址/站点文案，违反 WCAG 2.5.3，见
  「决策：地址区域无障碍名称」）——需要上下文时用可见内容前面的 `sr-only` 前缀，不要用 `aria-label`

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 二级页面顶部导航 | `NavBar` |
| 地址列表行 | `Cell` |
