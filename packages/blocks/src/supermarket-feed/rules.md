# SupermarketFeed 超市商品流

## 组件状态：draft

- 为什么是草稿：叮咚超市页首版；依赖的 ProductCard 也还是草稿
- 转为 stable 的条件：ProductCard 转正，并由设计负责人确认海报位与空态；由设计负责人批准。

## 什么时候用

超市页的主列表：按一级分类换一组商品，二级分类在组内筛选（选「全部」不筛）。

## 常见误用

- 另放 `ProductWaterfall` 拼在下面 → 页头靠本楼层判断吸顶位置，超市页只用本楼层。
- 想让两列按高度自动平衡 → 做不到：按顺序左右交替；海报固定占左列第一格。

## 视觉与实现对照

| 属性 / 区域 | 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 外边距与间距 | `space.9`，底部 `space.16` | 同首页瀑布流 |
| 商品卡 | `<ProductCard layout="double-col" />` | 加购按钮底色覆盖为 `supermarket-theme.cart-fill`（#FD840A） |
| 海报 | `rounded-9`、比例 2:3 | 设计稿 182×273 |
| 最小高度 | `supermarket-feed.min-height`（620） | 非设计稿取值：商品少时也能滚到吸顶位置 |

空态文案「该分类暂无商品」设计稿没有给，待确认。

## 事件交互

- `cardPress`、`add`：携带 `{ id }`
- `posterPress`：携带 `{ categoryId }`

## 触控热区

同商品卡：加购按钮用 `hit-area-min`，卡片 `overflow-hidden` 会裁掉热区一个角（CONVENTIONS §8.4）。

## 出处

Figma AJikPirZmrpaP59L6Gqhnn 27004:54915（信息流）、27004:54918（海报）。
