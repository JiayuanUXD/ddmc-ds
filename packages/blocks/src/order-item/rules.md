# 订单商品项（OrderItem）使用规则

> 草稿（2026-09-30）：依据本目录的契约 `order-item.contract.ts`、实现 `index.tsx`、示例 `order-item.demos.tsx`，以及页面配置 `content/pages/order-detail/page.json`（及其引用的 `content/mocks/order-detail.json`）整理；设计意图参考提交 `f330ac0` 与修复波记录 `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md` §4.4、§4.8，其余出处就地注明。只写这些来源能核实的内容，待设计负责人 / Antigravity 确认。
>
> 视觉源：Figma DDMC APP UI Kits「商品卡片」（component `10204:25180`），所在页面为订单详情_配送中（节点 `25708:175995`）。

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约 `status` 为 `draft`。提交 `f330ac0` 与修复波记录 §4.8 没有写明定为 draft 的理由，以下只列对照 P3-R25 四条、在仓库里能核实的现状；
- 视觉证据：按 Figma 实测（节点见开头），2 个示例各有一张截图基准；仓库里没有本楼层的逐项对照表（`docs/handoff/2026-09-28-antigravity-handoff.md` §5.4 把这张表作为判定 stable 的依据）；
- 示例：契约只声明了一个变体 `default`，有同名示例，另有 `long-list`；
- 测试（接手 T4 更新）：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:134`、`:141`（`addToCart` `{ id: 'oi1' }`，用例只留第一件商品，「加购物车」按钮名才唯一；`itemPress` `{ id: 'oi1' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约；「事件全部未绑定时不渲染可交互控件」守卫（`packages/blocks/test/blocks.test.tsx`）与触控热区探针（`packages/blocks/test/browser/touch-targets.test.tsx`）都遍历全部变体，另有交接 §5.5 的卡片按钮守卫（`packages/blocks/test/browser/card-buttons.test.tsx`）；截图基准每个示例一张；
- 设计变量：用到的 6 个组件值 `order-item.*` 都带 `provisional`，按 P3-R25 这是独立维度，不影响组件状态；
- 转为 stable 的条件：P3-R25 四条同时满足——API 符合 `packages/ui/CONVENTIONS.md`、视觉对照有证据、示例覆盖全部变体与状态、有点击和键盘测试。

## 什么时候用

订单详情页（`order-detail`）列出这笔订单买了哪些商品：只读展示，没有勾选框和数量步进器，每件商品下面可以带一个「加购物车」按钮。放在 `content` 插槽；订单详情页里接在 `OrderActionBar` 之后、`PriceEstimate` 之前。

一个实例渲染整份商品列表：`items` 里有几件就排几行，都在同一张白底圆角卡片里，相邻两行之间有分隔线，最后一行没有。

它是从 `CartItemGroup` 拆出来的订单专用版本（契约注释）。订单详情页原先复用 `CartItemGroup`，修复波记录 §4.4 记下视觉上仍有勾选框与数量步进器，§4.8 引用的评审原话是「已下单的订单里出现了勾选框和数量步进器」；提交 `f330ac0` 起订单详情页改用本楼层。购物车里要勾选、改数量的商品列表仍用 `CartItemGroup`；提单页的商品清单用 `OrderItemCorridor`。

## Props 与期望的 mock 路径

订单详情页用 `content/mocks/order-detail.json` 的 `items`，整份作为 props（`{ "$mock": "order-detail.items" }`）。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `items` | 数组（必填） | `order-detail.items.items` | 订单里的商品，按数组顺序从上到下排列 |

`items` 每一项：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `string`（必填） | 商品 ID；事件载荷 `{ id }` 靠它区分点的是哪一件，也用作列表的 key，同一个实例里保持唯一 |
| `title` | `string`（必填） | 商品标题，单行，超出截断；也用于商品图的替代文本和「查看…」无障碍名称 |
| `spec` | `string`（可选） | 规格，如「500g/盒」，标题下一行灰色小字，单行截断；不传不显示 |
| `image` | `string`（必填） | 商品图地址；页面配置里用 `$asset` 引用 `content/assets/` 下的图（订单详情页用的是 `cart/product-*.png`） |
| `price` | `string`（必填） | 售价，交给 `@ddmc-ds/biz` 的 `Price` 渲染；不带 ¥，如 `"29.90"` |
| `originPrice` | `string`（可选） | 划线原价，显示在售价下面；楼层自己加 ¥，所以也不带 ¥，如 `"38.00"`；不传不显示 |
| `showAddToCart` | `boolean`（默认 `true`） | 这一行底部是否显示「加购物车」按钮 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `itemPress` | `{ id }` | 点商品图或标题 |
| `addToCart` | `{ id }` | 点某一行的「加购物车」 |

- 订单详情页把两个事件都绑到了 toast（「查看商品详情」「已加入购物车」）。
- 没有绑定动作的事件，对应控件渲染成不可交互元素（`ctx.handler` 返回 `undefined`，交给 `OptionalPressable`）：商品图、标题和「加购物车」外观照常，但不能点、不能聚焦。

## 结构与设计变量

- 卡片：`bg-card rounded-card`，宽度固定为 `order-item.card-width`（372px，Figma 设计宽度），左右内边距 `space.15`、上下 `space.12`，行与行之间 `space.9`。
- 每一行：上下内边距 `space.12`，除最后一行外底部有分隔线（`border-b border-default`）。
- 商品图：`order-item.image-size`（75×75），圆角 `order-item.image-radius`（9px），图上叠一层 `order-item.image-overlay`（rgba(0,0,0,0.03)）；图与文字间隔 `space.9`。
- 文字：标题 `type-header-14 text-primary`；规格 `type-standard-11 text-tertiary`；售价用 `Price`；划线原价 `type-strike-10 text-disabled`，与售价一起靠右。
- 「加购物车」按钮：靠右，与上面的商品信息间隔 `space.9`；高 `size.30`，左右内边距 `space.12`，`color.bg.brand` 底，文字 `type-standard-14 text-inverse`、行高 `order-item.cart-button-text-line-height`（18px），圆角 `order-item.cart-button-radius`（100px）。
- 6 个组件值见 `packages/tokens/src/component/order-item.json`，都带 `provisional`。

## 常见误用

- 每件商品放一个 `OrderItem` → 一个实例渲染整份 `items`，多件商品写进同一个数组（订单详情页 3 件、示例 `long-list` 6 件都是一个实例）
- 订单详情里继续用 `CartItemGroup` 列已下单的商品 → 会出现勾选框和数量步进器（修复波记录 §4.4、§4.8 记下的问题），改用本楼层
- `price`、`originPrice` 带「¥」→ 会显示两个 ¥
- 放进 `footer` 插槽 → 契约 `slots` 只有 `content`，页面引擎报 `E_BLOCK_SLOT`
- 在代码里直接调用 `render` 时省略 `showAddToCart` → 默认值 `true` 只在页面引擎按契约解析 props 时补上，直接调用不会补，按钮不显示；示例都显式写了 `showAddToCart: true`

## 示例

文档站有 2 个示例：`default`（常规订单商品，2 件，第二件没有划线原价）与 `long-list`（六件订单），各有截图基准。

订单详情页 mock 里的一件商品（`content/mocks/order-detail.json` 的 `items.items[0]`）：

```json
{
  "id": "od1",
  "title": "崇明生态草莓 500g 精装盒",
  "spec": "500g/盒",
  "image": { "$asset": "cart/product-yuanqi.png" },
  "price": "29.90",
  "originPrice": "38.00",
  "showAddToCart": true
}
```

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'
import { placeholderImage } from '@ddmc-ds/ui'

blocks.OrderItem.render(
  {
    items: [
      { id: 'oi1', title: '崇明生态草莓 500g 精装盒', spec: '500g/盒', image: placeholderImage('生态草莓', 300, 300), price: '29.90', originPrice: '38.00', showAddToCart: true },
      { id: 'oi2', title: '日日鲜冷藏鲜牛奶 950ml', spec: '950ml/瓶', image: placeholderImage('鲜牛奶', 300, 300), price: '12.80', showAddToCart: true },
    ],
  },
  demoBlockContext('order-item-1'),
)
```

## 触控热区

标题与「加购物车」按钮挂 `hit-area-min-y`，纵向扩到 44px（按钮视觉约 80×30，标题视觉高 16px）；商品图 75×75 本身超过 44px，不挂。触控热区守卫（`packages/blocks/test/browser/touch-targets.test.tsx`）没有为本楼层登记例外。
