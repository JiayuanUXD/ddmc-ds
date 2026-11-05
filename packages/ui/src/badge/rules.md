# 徽标（Badge）使用规则

## 什么时候用

叠加在 icon、头像、商品图片角落的提示角标。组件本身不做定位，绝对定位（`position: absolute` + 偏移）由调用方通过 `className`/`style` 完成——Badge 只负责角标本身的形状、文字与颜色。

## 什么时候不用

- 独立展示的状态标签（不叠加在别的元素角落）→ 用 `Tag`
- 商品图片角落、需要跟图片边缘对齐做特殊裁切的场景 → 用商品图标签组件（尚未迁移）

## 变体选择

**`type`（类型，核心决策）：**

| 问题 | 类型 |
|------|------|
| 有没有新内容，不需要知道数量 | `dot` |
| 需要知道具体有几条/几件 | `count` |
| 贴在卡片/图片角落的文字状态（如"上新啦"） | `text` |

**`size`（尺寸）：**

| 搭配的 icon | 尺寸 |
|------------|------|
| 24px 及以上（导航栏、头像） | `large` |
| 18px 及以下 | `small` |

**`bordered`（描边）：**

| 背景 | bordered |
|------|------|
| 所有背景 | `true`（默认，0.5px 白色内描边） |
| 明确需要无描边的场景 | `false` |

## 关键 Props

- `count`：`type="count"` 时显示的数值；不传时不渲染任何内容
- `max`（默认 `99`）：超过这个值显示 `"<max>+"`（如 `99+`），不是设计稿徽标原本的 `···` 三点省略——`NavBar`/`AddToCartBar` 迁移前的角标实现已经是 `"99+"` 文案，这里延续现有约定，不引入两套溢出视觉
- `showZero`（默认 `false`）：`count` 为 `0` 时默认隐藏整个角标（很多场景下"0 件"不需要提示）；需要"购物车为空也要显示 0"这类场景时传 `true`
- `text`：`type="text"` 时的文字内容，如"上新啦"；建议 3 字以内；不传时不渲染任何内容（Track C：移除了掩盖缺失数据的默认文案"标签"，与 `count` 不传时的行为对称，见下方决策）
- `aria-label`：见下方"无障碍名称"

## 决策：溢出显示 `"99+"` 而不是设计稿的 `···`

设计稿徽标的"数字"类型超过 99 时切换成"更多"类型的三点省略号（`···`），不再展示具体数字。`NavBar`/`AddToCartBar` 在阶段 1 迁移时就已经统一为更直观的 `"99+"` 文案（调用方一眼能看出"很多，具体数字不重要，但比 99 多"），Badge 组件延续这个既有约定，不单独实现设计稿的"更多"类型。

## 决策：移除 `text` 的默认文案（Track C，fix-wave.md）

`text` 曾经默认 `"标签"`（照抄徽标组件示例的默认值）。final-review.md 把它点名为"掩盖缺失数据的 mock 默认值"：调用方如果忘记传 `text`，页面上会真的渲染出一个和业务毫不相关的"标签"字样，而不是暴露出"这里少传了一个必要的 prop"。修正为不传默认值，`type="text"` 且没有 `text` 时直接不渲染（`return null`），与 `count` 类型不传 `count` 时的既有行为完全对称。所有现有 demo/契约变体都已经显式传了 `text`（如`"上新啦"`），这个改动不影响任何既有画面。

## 无障碍名称

- `count` 类型：数字本身就是文字内容，默认不需要额外的 `aria-label`（屏幕阅读器直接读出这段文字）；超过 `max` 时视觉上是 `"99+"`，但直接朗读"九十九加"不是一句通顺的中文，因此默认附加 `aria-label="超过 99"` 这类朗读文案，不需要调用方自己传
- `dot` 类型：默认是纯装饰性的（`aria-hidden`，不朗读）——一个红点通常伴随着旁边图标自己的无障碍名称（如"购物车"），红点本身不携带调用方需要单独朗读的信息。如果这个红点确实代表需要播报的信息（如"有新消息"），通过 `aria-label` 传入朗读文案，这时组件会改为正常朗读，不再 `aria-hidden`
- `text` 类型：文字内容本身就是无障碍名称，不需要传 `aria-label`
- Badge 不是可交互元素（没有 `role="button"`、不接受焦点），不会抢 Tab 顺序

## 示例

```tsx
import { Badge, Icon } from '@ddmc-ds/ui'

// 消息入口红点
<span className="relative inline-flex">
  <Icon name="Bell" size={24} />
  <Badge type="dot" size="large" className="absolute -top-2 -right-2" />
</span>

// 购物车数量角标
<span className="relative inline-flex">
  <Icon name="Cart" size={24} />
  <Badge type="count" size="large" count={cartCount} className="absolute -top-4 -right-4" />
</span>

// 商品图左上角状态
<span className="relative inline-flex">
  <img src={productImage} />
  <Badge type="text" size="large" text="上新啦" className="absolute left-0 top-0" />
</span>

// 深色背景上的角标，加描边
<Badge type="count" size="large" count={cartCount} bordered className="absolute -top-4 -right-4" />
```

## 常见误用

- 用 Badge 展示商品属性文字（Badge 只适合短数字/点/3 字以内文字，属性说明应该用 `Tag`）
- 不用 Badge 而手写 `position: absolute` 的红点/数字角标，丢失设计一致性（`NavBar`/`AddToCartBar` 迁移前就是这样，见两者 rules.md 的迁移说明）
- `count` 为 `0` 时以为会显示"0"：默认是隐藏的，需要显示请传 `showZero`
- 把 `text` 类型用在 icon 上（这个类型左下角是直角，专为图片左上角状态设计，搭配图标的圆润角标应该用 `count`/`dot`）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 独立展示的状态标签 | `Tag` |
| 商品图片角落文字角标（贴合图片边缘裁切） | 商品图标签组件（尚未迁移） |

## 全圆角统一（2026-10-19）

固定尺寸的胶囊/圆形位置统一使用 `radius.full`，保持其尺寸、颜色、布局与非对称圆角不变。具体适用位置见组件实现。

## 白色内描边（2026-11-04）

数字、红点、文字徽标默认增加 0.5px 白色内描边，复用 `size.0-5` 与 `color.text.inverse`。采用 inset box-shadow，避免浏览器将原生半像素 border 取整；不改变徽标外尺寸、文字空间或位置。`bordered={false}` 可关闭。
