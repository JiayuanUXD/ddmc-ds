# 底部加购栏（BottomActionBar）使用规则

参考：ddds `src/blocks/底部加购栏/index.tsx`。是 `@ddmc-ds/biz` `AddToCartBar` 的薄封装
（透传全部 props 与事件），本身不做额外渲染逻辑。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `add`、`cart`、`favorite`、`assistant`，都没有载荷；透传的 AddToCartBar 回调已按 CONVENTIONS §2 改名（`onPress`、`onCartPress`、`onFavoritePress`、`onAssistantPress`，`index.tsx:22`–`:25`，接手 T4）；楼层事件名是页面配置的公开接口，没有改；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；视觉全部由 AddToCartBar 负责；
- (c) 示例：契约变体 2 个（default、out-of-stock），示例 2 个（`bottom-action-bar.demos.tsx:7`、`:12`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:57`–`:60`（`add`、`cart`、`favorite`、`assistant` 各一条），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；另有 `packages/blocks/test/browser/blocks.test.tsx:103`（add）、`:110`（cart）两条点击用例；
- 转为 stable 的条件：随 AddToCartBar 补逐项对照表。

## 什么时候用

商品详情页底部固定操作栏，`footer` 插槽唯一楼层。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `badge` | Badge 数据形状（可选，`{ count?, type?, max?, showZero?, text? }`） | 页面变量 `{ "count": { "$var": "cartCount" } }` | 透传给 `AddToCartBar`；不传不显示（CONVENTIONS.md §7；原名 `cartCount`，number，必填） |
| `outOfStock` | `boolean`（可选，默认 `false`） | `product.summary.outOfStock` | 透传给 `AddToCartBar` |
| `favorited` | `boolean`（可选，默认 `false`） | 通常来自页面变量而不是静态 mock（收藏态会变化） | 透传给 `AddToCartBar` |

`badge.count`/`favorited` 是会随用户操作变化的运行时状态，页面配置更可能通过 `$var` 引用页面变量
而不是 `$mock` 引用静态 mock 文件；页面变量本身仍是一个数字（如 `cartCount`），`$var` 引用可以出现
在 `badge.count` 这样的嵌套路径里，不需要把变量本身也建成对象（见 `product-detail/page.json`、
`packages/ui/CONVENTIONS.md` §7.1）。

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

blocks.BottomActionBar.render({ badge: { count: 2 } }, demoBlockContext('bar-1'))
```

## 触控热区

图标热区由 `AddToCartBar` 负责，约束见该组件 `rules.md`「触控热区」。加入购物车按钮用 `Button` 的 `hit-area-min`，高度不足 44px 的尺寸会扩到 44。
