# ProductWaterfall 双列商品瀑布流


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 ProductCard 处于 draft 状态；
- 转为 stable 的条件：底层 ProductCard 转正后，归档瀑布流交错排版与加购事件测试证据。

## 什么时候用

双列交错的商品瀑布流，放在页面 `content` 的末尾做商品推荐。目前首页、`full-discount`、`new-arrivals`、`pay-success` 四个页面各用一个。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 想让两列按卡片高度自动平衡 → 做不到：按 `products` 的下标分列（偶数下标在左、奇数在右），要换列只能调整数组顺序
- `products` 传空数组 → 不合法（至少 1 项）；没有推荐商品时整个楼层不放
- 在楼层外再包一层页面边距 → 楼层自带 `9px 9px 16px` 外边距，会叠加
- 没绑定 `cardPress`、`add` → 卡片和加购按钮渲染成不可交互；楼层固定是双列卡片，没有布局参数可改

## 视觉与实现对照

| 属性 / 区域 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 瀑布流外边距 | `vars.space['9']`, `vars.space['16']` | `padding: 9px 9px 16px` |
| 列间距与卡片垂直间距 | `vars.space['9']` | `gap: 9px` |
| 双列商品卡片 | `<ProductCard layout="double-col" />` (`@ddmc-ds/biz`) | 完整双列卡片（主图、标题、利益点、营销标签、价格、加购按钮） |
| 两列按奇偶索引分发 | `i % 2 === 0` / `i % 2 === 1` | 经典双列交错分发 |

## 事件交互

- `cardPress`: 点击商品卡片，携带 `{ id: string }`
- `add`: 点击加购按钮，携带 `{ id: string }`

## 触控热区

加购按钮用 `hit-area-min`。商品卡有 `overflow-hidden`，热区伸到卡片外的一个角会被裁掉（CONVENTIONS §8.4），有效命中盒大约 44×44 缺一角。探针允许这 1 个落点。
