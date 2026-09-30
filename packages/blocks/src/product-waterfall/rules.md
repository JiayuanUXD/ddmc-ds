# ProductWaterfall 双列商品瀑布流


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 ProductCard 处于 draft 状态；
- 转为 stable 的条件：底层 ProductCard 转正后，归档瀑布流交错排版与加购事件测试证据。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 瀑布流外边距 | `src/blocks/商品瀑布流/index.tsx:42` | `vars.space['9']`, `vars.space['16']` | `padding: 9px 9px 16px` | 一致 |
| 列间距与卡片垂直间距 | `src/blocks/商品瀑布流/index.tsx:42`, `44` | `vars.space['9']` | `gap: 9px` | 一致 |
| 双列商品卡片 | `src/blocks/商品瀑布流/index.tsx:30` | `<ProductCard layout="double-col" />` (`@ddmc-ds/biz`) | 完整双列卡片（主图、标题、利益点、营销标签、价格、加购按钮） | 一致 |
| 两列按奇偶索引分发 | `src/blocks/商品瀑布流/index.tsx:40` | `i % 2 === 0` / `i % 2 === 1` | 经典双列交错分发 | 一致 |

## 事件交互

- `cardPress`: 点击商品卡片，携带 `{ id: string }`
- `add`: 点击加购按钮，携带 `{ id: string }`

## 触控热区

加购按钮用 `hit-area-min`。商品卡有 `overflow-hidden`，热区伸到卡片外的一个角会被裁掉（CONVENTIONS §8.4），有效命中盒大约 44×44 缺一角。探针允许这 1 个落点。
