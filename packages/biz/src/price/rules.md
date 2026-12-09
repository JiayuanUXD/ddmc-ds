# 价格（Price）使用规则

## 组件状态：draft

本次补齐 Figma Uj1oD0tCaUB7X71nbJKpWw 9:1195 中商卡、商详及购物车的 47 组价格组合。保持 draft，由设计负责人审核后决定是否转 stable。

## 新楼层怎么用（设计负责人 2026-12-03 确认）

新建的楼层和业务组件里，**商品价格**（现价、划线价、绿卡价、预估价、折算单价）一律用 `Price`，不要再手写 `¥${价格}`。选 `size`：商详、迷你商卡用 `detail`；单、双列商卡用 `card`；三列及以上用 `compact`；购物车列表用 `cart`。

已有楼层里手写的约 31 处（整串同一字号，与 `Price` 的「¥ 小 + 整数大 + 小数中」排版不同）**保持现状，不为统一而改**：换过去会改变像素，没有设计负责人逐处确认前不动。非商品价格（优惠金额、已省金额、优惠券面额、「已减¥」）`Price` 不负责，仍按各楼层的现有写法。

## 场景与组合

- `size="detail"`：商详/迷你商卡，¥16/18 + 整数28/36 + 小数16/18，单位14/16，底部偏移5。
- `size="card"`：单/双列，¥14/16、固定宽8；整数20/20、小数16/18、单位11/14。
- `size="compact"`：三列/多列，¥10/12、完整价格14/14，绿卡价复用14/14（设计为14/15，行高差1px，按复用规则归并）；单位10/12、划线价10/10。
- `size="cart"`：完整价格16/18、单位11/14，可附带原价、绿卡标识、预估到手第二行或折算单价。

`layout` 的 inline 是单行，stacked 把对比售价、原价及绿卡价放到第二行。`originalPrice` 为划线价，`regularPrice` 为不划线的对比售价，`memberPrice` 为次要绿卡价。`tone="member"` 表示主价格是绿卡价。`prefix` 配合 prefixStyle 支持抢购价纯文字与省心价红底标签。`estimate` 为预估文案，购物车另用 estimatedValue 提供第二行价格。`extra` 是折算单价，extraPlacement 指定同排或下排。

## 数据与交互

value 等价格均由业务提供，不自行计算优惠金额、不补零或截断。value 不要包含 ¥。保留 splitPrice 按第一个小数点拆分的行为。仅使用旧的 value/unit/extra 时保持已有外观。新增样式显式传 size。

商详预估参考价旁的箭头可通过 onEstimatePress 打开业务说明；没有回调时不可交互。会员标识为装饰，不替代可见价格数据。

## 设计依据与变量

逐项组合及节点见 price.examples.ts，每组在文档站有同名示例。字体、字号、行高、间距和颜色优先复用既有语义变量；精确缺口登记在 price.*，所有值注明对应 Figma 节点。#228E48 的个别会员文字复用 #218F47 的 color.price.member，属于近似合并，不改全局颜色；夜间继续遵守已有会员文字对比度规则。会员 SVG 保留原生尺寸与路径，不缩放；来源与图层见 assets/README.md。

今日疯抢的专属价格标签继续使用 FrenzyPriceTag / PriceTextTag，不用通用价格组件替换其专有轮廓。

```tsx
import { Price } from '@ddmc-ds/biz'
<Price size="card" value="38.76" unit="/份" originalPrice="40.76" />
<Price size="card" tone="member" value="36.76" unit="/份" regularPrice="38.76" layout="stacked" />
<Price size="cart" value="8.9" unit="/份" originalPrice="12.8" estimatedValue="8.9" estimate="预估到手价" />
```

取值归并：商详前置标签设计偏移 6.5px 复用 space.6（差 0.5px），划线原价偏移 4.5px 复用 space.5（差 0.5px）；紧凑绿卡价设计14/15复用 text.price.14-tight 的14/14（差1px）。均不新增相近阶梯。

商详前置标签/预估文案款的符号与小数为16/20，使用 price.detail-emphasis-part-text；常规商详仍为16/18。绿卡价补充视觉隐藏的中文语义，会员图形保留装饰属性。

## 移除重复的定高商卡（2026-11-05）

按用户确认移除 13 组定高商卡示例及 layout=fixed 配置，保留单列/双列的 inline 与 stacked 排版。当前设计对应组合共 47 组。其余场景和取值不变。

## 单/双列活动价的基线对齐（2026-11-05）

Figma Uj1oD0tCaUB7X71nbJKpWw 9:1196：整体高20px，单位与划线原价文字框均从 y=6 开始、高14px。普通红色活动价 + 单位 + 划线原价的 inline 排版使用嵌套 items-baseline，不给单位额外添加底部留白。其他场景沿用各自排版。

## 单列普通价与折算单价对齐（2026-11-05）

Figma Uj1oD0tCaUB7X71nbJKpWw 9:1212：主价格20px高，折算单价文字11/14，容器从 y=5 开始、高15px，底部留白1px；与主价格水平间距2px。普通价、不带单位及其他价格组合的 card/inline 折算单价按此规则上移1px，其余组合不受影响。

## 会员折算单价、复合价格与前置标签对齐（2026-11-05）

- Figma Uj1oD0tCaUB7X71nbJKpWw 9:1294、9:1344：会员主价20px高；折算单价容器17px高、居中、顶部留白3px，文字相对首行 y=4.5。第二行从 y=21 开始。
- Figma Uj1oD0tCaUB7X71nbJKpWw 9:1321、9:1333：折算单价容器18px高、居中、顶部留白4px，文字 y=5。有第二行时从 y=21 开始。
- Figma Uj1oD0tCaUB7X71nbJKpWw 9:1358：首行单位与划线原价均 y=6、同基线；第二行会员价容器从 y=20 开始、高16px。
- Figma Uj1oD0tCaUB7X71nbJKpWw 9:1370、9:1378、9:1388：前置标签容器高18px，在20px首行中垂直居中，顶部留白4px；文字 y=5，与金额水平间隔1px。行内原价 y=6，换行原价 y=22。

这些组合分别按各自设计节点处理，不统一添加整行位移，不改变商详、紧凑款或购物车款的排版。

失效品新增tone=unavailable：来源Figma fucM4mOhsEJgHxHLEqcnhd 8510:115150、8510:115782，价格取price.unavailable-text（#FF9899），单位与划线价取text-disabled。secondary仍为灰色参考售价，其他价格场景不变。
