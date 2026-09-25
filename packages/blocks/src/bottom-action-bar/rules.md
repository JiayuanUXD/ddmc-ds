# 底部加购栏（BottomActionBar）使用规则

参考：ddds `src/blocks/底部加购栏/index.tsx`。是 `@ddmc-ds/biz` `AddToCartBar` 的薄封装
（透传全部 props 与事件），本身不做额外渲染逻辑。

## 什么时候用

商品详情页底部固定操作栏，`footer` 插槽唯一楼层。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `cartCount` | `number`（必填） | `product.cartCount` 或页面变量 `$var:cartCount` | 透传给 `AddToCartBar` |
| `outOfStock` | `boolean`（可选，默认 `false`） | `product.summary.outOfStock` | 透传给 `AddToCartBar` |
| `favorited` | `boolean`（可选，默认 `false`） | 通常来自页面变量而不是静态 mock（收藏态会变化） | 透传给 `AddToCartBar` |

`cartCount`/`favorited` 是会随用户操作变化的运行时状态，页面配置更可能通过 `$var` 引用页面变量
而不是 `$mock` 引用静态 mock 文件；具体取决于 Task 9 的 page.json 设计。

## 事件

透传 `AddToCartBar` 的四个事件，载荷均为空：

| 事件 | 说明 |
|------|------|
| `add` | 点击"加入购物车"/"到货提醒"主按钮 |
| `cart` | 点击购物车图标 |
| `favorite` | 点击收藏图标 |
| `assistant` | 点击 AI 助手图标 |

## 决策：不再保留 ddds 的"按钮文案"自定义参数

ddds 的 `底部加购栏` 有一个 `按钮文案`（默认"加入购物车"）参数。新版 `@ddmc-ds/biz` 的 `AddToCartBar`
把按钮文案固定为"加入购物车"/"到货提醒"（由 `outOfStock` 决定），不再支持自定义文案（见
`packages/biz/src/add-to-cart-bar/rules.md` 的决策说明）。本楼层作为 `AddToCartBar` 的薄封装，
不重新引入这个已经被上游组件废弃的参数。

## 常见误用

- 放进 `content` 插槽 → 只用于 `footer`
- 期望能自定义按钮文案 → 见上面的决策说明

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.BottomActionBar.render({ cartCount: 2 }, demoBlockContext('bar-1'))
```
