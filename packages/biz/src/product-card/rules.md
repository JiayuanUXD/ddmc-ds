# 商品卡片（ProductCard）调用规则

> Figma node: 单列 `4079:54295` / 双列 `4079:54736` / 三列 `4079:55465`

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例覆盖（接手 T3，2026-10-01 按当前契约核对；原写「示例仅覆盖 single-col 与 double-col」已过时）：契约变体 6 个（double-col、single-col、out-of-stock、three-col、swimlane、new-user）、状态 2 个（default、out-of-stock），示例 7 个（`product-card.demos.tsx:19` default、`:38` double-col、`:60` single-col、`:85` out-of-stock、`:102` three-col、`:118` swimlane、`:135` new-user）；5 种布局（single-col、double-col、three-col、swimlane、new-user）都有同名示例与截图基准；
- 契约与实现载荷一致（接手 T3 核对；原写「Track 3 正在对齐」已过时）：`onPress`、`onCartPress` 的载荷都声明为 `{ title, price }`（`product-card.contract.ts:54`–`:66`），与实现 `ProductCard.tsx:73`、`:75` 一致，`packages/biz/test/callback-signatures.types.ts:49`–`:50` 在类型层面检查；
- 视觉偏差已校正：次要文字已对齐 #808080，删除线已使用 `<s>` 标签与 #808080，橙色/蓝色营销标签已映射至准确颜色 token，绿卡返现右侧描边与文字已对齐，缺货状态已支持 4 种胶囊与字号差异（C2 修复）；
- 转为 stable 的条件：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/` 下的对照表 §2.6，10 行）按复验收逐行核对（`2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）有 3 行出处不符、2 行部分一致，需要改正；并通过全量视觉与可访问性审查。

## 用这个组件的条件
需要展示可购买商品（有图片、价格、加购操作）时使用，覆盖搜索列表、双列瀑布流、三列紧凑位、横滑泳道与新人专区。

## 不用这个组件的条件
- 购物车列表、订单列表行 → 改用 `Cell`
- 纯展示无加购操作 → 改用普通图文布局
- 菜谱内容卡片 → 不是商品，不用此组件

## 新楼层怎么用（设计负责人 2026-12-04 确认）

新建的楼层里，只要画的是「图 + 标题 + 价格 + 加购」这一类商品卡，一律复用 `ProductCard`（单列、双列、三列等变体），不要再各自手写一遍。已有楼层里各自画的那些（`ProductWaterfall`、`FrenzyDealList`、`QualityChannelFeed`、`MiniProductFeed`、`RecommendMatchGrid`、`CartGatherPanel`、`CategoryView` 等）**保持现状，不为统一而改**：换过去会改变像素，没有设计负责人逐处确认前不动。

## 变体与布局
- `single-col`：单列横向卡片（搜索结果页、分类列表）
- `double-col`：双列瀑布流卡片（推荐流）
- `three-col`：三列紧凑卡片（CMS 运营位、横滑楼层）
- `swimlane`：横向滚动泳道商卡
- `new-user`：新人专区卡片

## 状态与交互
- **缺货售罄态**（`outOfStock`）：主图覆盖半透明遮罩（`vars.productCard.outOfStockMask`，解决 P3-R9 遗留），居中展示状态 pill（如“缺货公告”、“补货中”），加购按钮自动切换为禁用/缺货状态。
- **点击区划分**：卡片整体点击触发 `onPress({ title, price })`；点击加购按钮仅触发 `onCartPress({ title, price })` 并阻止冒泡。

## 实现取值

设计参考：Figma An7YbG0EWIpL2ha3r1Wd0B 4079:54295。下表列出各项用的设计变量与解析值；此前的逐项核对记录见历史报告。

| 属性 / 元素 | 设计变量 / 实现 | 解析值 | 说明 |
|---|---|---|---|
| 单列主图尺寸 | `vars.productCard.singleColImageSize` | 90px × 90px |  |
| 单列卡片内边距 | `vars.space['9']` | 9px |  |
| 双列卡片圆角 | `vars.radius['12']` | 12px |  |
| 标题前标签 | ui `TitleTag` `size="small"` | 类型与文案锁定 |  |
| 推荐理由 | `recommendReason`，`type-standard-11` | 有值才显示 | 可选字段，如「免费宰杀｜高蛋白｜干净无沙」 |
| 榜单标签 | `rankTag`，`rank-tag-bg` / `rank-tag-text` | #F6EACE / #955931 |  |
| 双列卡片内边距 | `vars.space['6']` / `vars.space['9']` | 6px 9px 9px |  |
| 下单数金色文字 | `vars.productCard.orderCountText` | #B28E60 |  |
| 榜单横幅底色 | `vars.productCard.rankBannerBg` | rgba(255,199,69,0.1) |  |
| 绿卡返现渐变 | `vars.productCard.greenCashbackGradient` | 绿卡返现左块渐变 |  |
| 疯抢专享价渐变 | `vars.productCard.frenzyPriceGradient` | 疯抢底色渐变 |  |
| 缺货遮罩底色 | `vars.productCard.outOfStockMask` | rgba(255,255,255,0.5) |  |
| 加购按钮尺寸与状态 | `<CartButton size="large" />` | 26px 购物车按钮 |  |

## 示例

```tsx
<ProductCard
  layout="double-col"
  image="https://..."
  title="特选有机草莓 500g"
  price="29.90"
  unit="/盒"
  onPress={({ title, price }) => console.log('查看商品', title)}
  onCartPress={({ title, price }) => console.log('加购', title)}
/>
```

## 已登记、尚未使用的设计变量

下面这些组件值登记在 `packages/tokens/src/component/product-card.json`，本组件的实现目前没有用到（它们来自设计上下文「商品图-三」图片角标与「商品卡片」参考画布，角标这部分还没有实现），所以本页「设计变量」一节（只列实现真正用到的）里没有它们。保留的原因：最新代理普查（`governance/census/2026-09-26-proxy-5/`）里各有一个取值只靠它精确命中，删掉设计变量覆盖率就会下降（`image-tag-right-gap`、`image-badge-text-dark` 删了覆盖率不降，但取值会归到不相干的变量，见表）。以后实现图片角标时直接引用，不要另行登记。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它们）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `product-card.image-badge-text` | `#FF4E15` | 「商品图-三」右上角标文字色（节点 23635:8959） | 普查颜色 #FF4E15（1 次）只靠它覆盖 |
| `product-card.image-badge-gradient-green` | `#01784C 2% → #015F42 86%` | 「商品图-三」图片角标绿色渐变，角度 105°（节点 I23635:8969;2260:3653） | 普查里这道渐变（1 次）只靠它覆盖 |
| `product-card.image-badge-gradient-blue` | `#3F72F2 18% → #265BE1 96%` | 「商品图-三」图片角标蓝色渐变，角度 164°（节点 23635:8961） | 普查里这道渐变（1 次）只靠它覆盖 |
| `product-card.image-badge-shadow` | `0px 0px 0.5px 0px rgba(39,95,237,0.5)` | 「商品图-三」蓝色角标的细投影（节点 I23635:8961;2142:3451） | 普查阴影（1 次）只靠它覆盖 |
| `product-card.image-badge-text-style` | `13px/17.39px · 字重 700 · 字间距 -0.13px` | 「商品图-三」图片角标文字，字族 DdmcSans（节点 I23635:8967;2260:3734） | 普查文字样式（1 次）只靠它覆盖 |
| `product-card.image-badge-mini-text` | `6.5px/6.55px · 字重 600` | 「商品图-三」缩略角标上的极小号文字（节点 I23635:8967;2260:3735） | 普查文字样式（1 次）只靠它覆盖 |
| `product-card.image-badge-text-dark` | `#333333` | 「商品图-三」图片角标上两段文字（上面两行的 13px 粗体与 6.5px 半粗体）的颜色（节点 I23635:8967;2260:3734、I23635:8967;2260:3735） | 普查颜色 #333333（3 次）主归属是它；删了会归到语义无关的缺货胶囊底色 `product-card.out-of-stock-dark-bg`，主会话 2026-10-09 裁定保留 |
| `product-card.light-green-badge-bg` | `#E6F8EC` | 「商品卡片」参考画布（23635:8992）里的浅绿角标底色（节点 23635:9001） | 普查颜色 #E6F8EC（1 次）只靠它覆盖 |
| `product-card.image-tag-right-gap` | `69px` | 「商品图-三」右标签相关间距（节点 23635:8960） | 普查间距 69（1 次）精确命中它；删了会按 ≤1px 规则巧合地归到语义无关的 `product-card.new-user-content-height`（68px），主会话 2026-10-09 裁定保留 |

## 搜索大字版

textSize="large"仅提升单列/双列标题到16/18px Medium，复用text.header.16；其他价格、营销标签保持原稿。来源：Figma SqyZjJ4dOJ6cPnzsD5iDFP 11843:241511，已读取设计上下文。默认不变。

凑单商品的 `cartAction="grab"` 使用公共 Button 展示「抢」并保留 `onCartPress` 载荷；缺货时禁用。默认 `cart` 继续使用 CartButton。单列与双列价格行有 `originPrice` 时展示原价划线。出处：`Figma usBvCSYldbv2uJ3lINQbgm 5214:41761、5214:41765`。
