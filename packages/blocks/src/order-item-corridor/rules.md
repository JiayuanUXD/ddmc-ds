# 提单页商品泳道（OrderItemCorridor）使用规则

> 草稿（2026-09-30）：依据本目录的契约 `order-item-corridor.contract.ts`、实现 `index.tsx`、示例 `order-item-corridor.demos.tsx`，以及页面配置 `content/pages/checkout/page.json`（及其引用的 `content/mocks/checkout.json`）整理；设计意图参考提交 `f330ac0` 与修复波记录 `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md` §4.4、§4.8，其余出处就地注明。只写这些来源能核实的内容，待设计负责人 / Antigravity 确认。
>
> 视觉源：Figma DDMC APP UI Kits「甬道商卡」（component `4470:134365`），所在页面为提单页（节点 `25720:188895`）。

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约 `status` 为 `draft`。提交 `f330ac0` 与修复波记录 §4.8 没有写明定为 draft 的理由，以下只列对照 P3-R25 四条、在仓库里能核实的现状；
- 视觉证据：按 Figma 实测（节点见开头），2 个示例各有一张截图基准；仓库里没有本楼层的逐项对照表（`docs/handoff/2026-09-28-antigravity-handoff.md` §5.4 把这张表作为判定 stable 的依据）；
- 示例：契约只声明了一个变体 `default`，有同名示例，另有 `more-items`；
- 测试（接手 T4 更新）：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:144`–`:147`（`titlePress`、`deliveryPress`、`itemPress` `{ id: 'c1' }`、`morePress` `{ count: 4 }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约；「事件全部未绑定时不渲染可交互控件」守卫（`packages/blocks/test/blocks.test.tsx`）与触控热区探针（`packages/blocks/test/browser/touch-targets.test.tsx`）都遍历全部变体，另有交接 §5.5 的卡片按钮守卫（`packages/blocks/test/browser/card-buttons.test.tsx`）；截图基准每个示例一张（见「触控热区」）；
- 设计变量：用到的 8 个组件值 `order-item-corridor.*` 都带 `provisional`，按 P3-R25 这是独立维度，不影响组件状态；
- 转为 stable 的条件：P3-R25 四条同时满足——API 符合 `packages/ui/CONVENTIONS.md`、视觉对照有证据、示例覆盖全部变体与状态、有点击和键盘测试。

## 什么时候用

提单页（`checkout`）的商品清单：顶部一行「送达时间」与配送时效，下面一排横向滚动的 54×54 商品图，右侧叠着「共 N 件」。只读，没有勾选框和数量步进器。放在 `content` 插槽；提单页里接在 `CheckoutAddressDelivery` 之后、`PriceEstimate` 之前。

它是从 `CartItemGroup` 拆出来的提单页专用版本（契约注释）。提单页原先复用 `CartItemGroup`，修复波记录 §4.8 引用的评审原话是「提单页商品形态还是购物车形态」；提交 `f330ac0` 起提单页改用本楼层。订单详情页逐件列商品（带「加购物车」）用 `OrderItem`；购物车用 `CartItemGroup`。

## Props 与期望的 mock 路径

提单页用 `content/mocks/checkout.json` 的 `items`，整份作为 props（`{ "$mock": "checkout.items" }`）。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string`（默认 `"送达时间"`） | `checkout.items.title` | 顶部左侧标题 |
| `deliveryNotice` | `string`（默认 `"尽快送达（预计 18:30）"`） | `checkout.items.deliveryNotice` | 顶部右侧配送时效，品牌绿字，后面跟一个右箭头 |
| `items` | 数组（必填） | `checkout.items.items` | 泳道里的商品图，按数组顺序从左到右；超出卡片宽度时横向滚动。契约注释写的是通常 3–10 张 |
| `totalCount` | 正整数（可选） | `checkout.items.totalCount` | 「共 N 件」里的 N，也是 `morePress` 载荷里的 `count`；不传时等于 `items` 的个数。提单页 mock 放了 3 张图、`totalCount` 写 10 |

`items` 每一项：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `string`（必填） | 商品 ID；`itemPress` 载荷 `{ id }` 靠它区分点的是哪一张，也用作列表的 key，同一个实例里保持唯一 |
| `title` | `string`（必填） | 不显示在界面上，只用于商品图的替代文本和「查看…」无障碍名称 |
| `image` | `string`（必填） | 商品图地址；页面配置里用 `$asset` 引用 `content/assets/` 下的图（提单页用的是 `cart/product-*.png`） |
| `temperatureTag` | `string`（可选） | 温层标签，如「冰鲜」「冷冻」「常温」，显示在商品图右上角；不传不显示 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `titlePress` | 无 | 点顶部左侧标题 |
| `deliveryPress` | 无 | 点顶部右侧配送时效（含右箭头）。契约说明是「打开配送时段选择浮层」 |
| `itemPress` | `{ id }` | 点某一张商品图 |
| `morePress` | `{ count }` | 点右侧「共 N 件」，`count` 就是显示的 N |

- 楼层只发出事件，自己不切换时间、不打开浮层。提单页目前四个事件都绑的是 toast（「查看配送时间」「打开选择配送时段浮层」「查看商品详情」「查看全部商品」）；同一页的配送时段浮层 `deliveryTime` 现在由 `CheckoutAddressDelivery` 的 `deliveryTimePress` 打开。
- 占位浮层（接手 T5 核实，D-6）：本楼层的事件在页面里**没有**打开任何占位浮层——提单页的 `deliveryPress` 只绑了 toast「打开选择配送时段浮层」，并没有打开浮层（这条只弹 toast 的绑定由 `packages/page/test/no-toast-only.test.ts` 的待修名单记在 checkout 名下，接手 T12 按帧重做提单页时处理）；同一页的占位浮层 `deliveryTime`（选择配送时段需要时间选择器，尚未封装）由 `CheckoutAddressDelivery` 的 `deliveryTimePress` 打开。订单详情页不使用本楼层。
- 没有绑定动作的事件，对应控件渲染成不可交互元素（`ctx.handler` 返回 `undefined`，交给 `OptionalPressable`）：标题、配送时效、商品图和「共 N 件」照常显示，但不能点、不能聚焦。

## 结构与设计变量

- 卡片：`bg-card rounded-card`，宽度固定为 `order-item-corridor.card-width`（372px，Figma 设计宽度），上下内边距 `space.12`。
- 标题行：左右留 `space.9`，两端对齐；左边标题 `type-header-14 text-primary`，右边配送时效 `type-header-14 text-brand` 加 `Right` 图标（16），两者间隔 `space.3`。
- 泳道：与标题行间隔 `space.12`，左边留 `space.9`；商品图 `order-item-corridor.item-size`（54×54），圆角 `order-item-corridor.item-radius`（9px），图与图间隔 `space.9`，超出时横向滚动（`overflow-x-auto`）。
- 温层标签：贴商品图右上角（上、右各 `space.2`），文字 `type-standard-10 text-inverse`、行高 `order-item-corridor.temperature-tag-text-line-height`（12px），底色 `order-item-corridor.temperature-tag-bg`（rgba(0,0,0,0.6)）。
- 「共 N 件」：泳道右侧叠一层从透明到白的渐变（`order-item-corridor.more-overlay-gradient`，宽 `order-item-corridor.more-area-width`，78px），这一层不接收点击；上面是 `type-standard-12 text-secondary` 的「共 N 件」加 `Right` 图标（16），区域高 `order-item-corridor.more-area-height`（54px）。Figma 原稿的渐变是一张 SVG，实现改成了 CSS 渐变（实现注释）。
- 8 个组件值见 `packages/tokens/src/component/order-item-corridor.json`，都带 `provisional`。

## 常见误用

- 提单页继续用 `CartItemGroup` 列商品 → 就是修复波记录 §4.8 引用的「提单页商品形态还是购物车形态」（§4.4 也记了这个问题），改用本楼层
- 以为 `items[].title` 会显示出来 → 它只进无障碍名称和图片替代文本，界面上只有图
- 省略 `deliveryNotice` → 显示默认文案「尽快送达（预计 18:30）」，里面的时间是写死的；提单页 mock 显式写了这一项
- 在代码里直接调用 `render` 时省略 `title`、`deliveryNotice` → 默认值只在页面引擎按契约解析 props 时补上，直接调用不会补，标题与配送时效的位置是空的（只剩右箭头）；示例都显式写了这两项
- 放进 `footer` 插槽 → 契约 `slots` 只有 `content`，页面引擎报 `E_BLOCK_SLOT`

## 示例

文档站有 2 个示例：`default`（常规商品泳道，4 张图，其中两张带温层标签，显示「共 4 件」）与 `more-items`（10 件超长泳道：放 8 张图、`totalCount: 10`，显示「共 10 件」），各有截图基准。

提单页的楼层条目（`content/pages/checkout/page.json`）写的是 `"props": { "$mock": "checkout.items" }`，引用的是 `content/mocks/checkout.json` 里的这一份：

```json
{
  "items": {
    "title": "送达时间",
    "deliveryNotice": "尽快送达（预计 18:30）",
    "totalCount": 10,
    "items": [
      { "id": "ck1", "title": "崇明生态草莓 500g 精装盒", "image": { "$asset": "cart/product-yuanqi.png" } },
      { "id": "ck2", "title": "日日鲜冷藏鲜牛奶 950ml", "image": { "$asset": "cart/product-haoxian.png" }, "temperatureTag": "冰鲜" },
      { "id": "ck3", "title": "崇明小葱 200g 现摘", "image": { "$asset": "cart/product-xiaocong.png" }, "temperatureTag": "常温" }
    ]
  }
}
```

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'
import { placeholderImage } from '@ddmc-ds/ui'

blocks.OrderItemCorridor.render(
  {
    title: '送达时间',
    deliveryNotice: '尽快送达（预计 18:30）',
    items: [
      { id: 'c1', title: '崇明生态草莓', image: placeholderImage('生态草莓', 300, 300) },
      { id: 'c2', title: '日日鲜冷藏鲜牛奶', image: placeholderImage('鲜牛奶', 300, 300) },
      { id: 'c3', title: '赣南脐橙', image: placeholderImage('赣南脐橙', 300, 300), temperatureTag: '常温' },
      { id: 'c4', title: '智利车厘子', image: placeholderImage('车厘子', 300, 300), temperatureTag: '冰鲜' },
    ],
  },
  demoBlockContext('order-item-corridor-1'),
)
```

## 触控热区

标题与配送时效挂 `hit-area-min-y`，纵向扩到 44px（两者视觉高 16px，「送达时间」宽约 56px）；商品图 54×54、「共 N 件」区域（高 54px，实测宽约 58px）本身都超过 44px，不挂。

触控热区守卫（`packages/blocks/test/browser/touch-targets.test.tsx`）给本楼层登记了例外 `TOUCH_EXCEPTIONS.OrderItemCorridor`：所有目标每 5 个探针里允许最多 2 个没落在自己身上。登记理由：顶部标题行按钮高 16px（Figma 设计），上下紧挨标题上沿与商品泳道，热区上下扩到 44 后探针落在相邻容器；修复波记录 §4.8 说明这是设计意图，不是回归。
