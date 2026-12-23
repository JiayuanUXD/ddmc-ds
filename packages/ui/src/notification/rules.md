# 页内提示（Notification）使用规则

> 设计参考：Figma An7YbG0EWIpL2ha3r1Wd0B 4131:63108

## 用这个组件的条件

页面顶部或模块内的单行提示条，不可换行，不打断用户操作。

## 不用这个组件的条件

- 轻量自动消失的操作反馈 → 用 `Toast`（`Notification` 是固定展示，`Toast` 是临时弹出）
- 页面顶部系统/活动通知（更醒目、占满宽度的场景） → 用 `NoticeBar`
- 弹窗内部 → 弹窗有自己的内容区域，不放 `Notification`

## 变体选择

### `importance`（重要度，对应背景色）

| importance | 背景 | 适用场景 |
|------------|------|---------|
| `default` | 白色半透明 + 模糊（默认） | 叠在图片/渐变背景上 |
| `general` | 浅灰 | 外部容器已是白色，需与背景区分 |
| `important` | 浅红 | 警示、错误、重要通知 |

> `importance="default"` 且 `leading="tag"` 时背景改为纯白（不带模糊）——这是单独的一个特例，
> 不是随 `leading` 派生的通用规则，本组件按这个特例单独判断，其余 `leading` 取值不受影响。

### `leading`（左侧修饰）

| leading | 效果 | 使用时机 |
|---------|------|---------|
| `default` | 仅文案（默认） | 普通提示 |
| `icon` | Icon(16px) + 文案 | 有明确语义图标辅助理解时 |
| `tag` | pill 标签 + 文案 | 需要强调提示类别（如"温馨提示"） |

标签颜色随 `importance`：`default`/`general` 用深灰底 + 白字；`important` 用浅粉底 + 红字。

### `closable`

默认 `false`，用户主动关闭时传 `closable` + `onClose`。

## 决策：关闭图标的可选交互（task-9-rulings.md 裁决 2）

与 `NoticeBar` 同一套规则：`closable` 这个数据 prop 决定关闭图标画不画（默认 `false`），
`onClose` 这个回调 prop 决定它能不能交互——有回调时是 `OptionalPressable` 渲染出的真实按钮
（`aria-label={closeAriaLabel}`，可聚焦、Enter/Space 可激活）；没有回调时是视觉相同、不可交互、不进
Tab 顺序的 `<span>`（mockup 场景）。设计稿本身没有 CTA/箭头这类第二个交互点，`Notification`
只有关闭这一个可选交互区域。

**无障碍名称**：`closeAriaLabel?: string`，默认「关闭通知」，可覆盖（CONVENTIONS.md §5，Track B
收口——这处硬编码字符串曾在 Track A 记录为"未处理"）。

## 决策：触控热区扩展但不改变视觉（Track B：CONVENTIONS.md §8，纯 CSS 机制）

关闭图标视觉上是裸 16px 图标（设计稿关闭按钮无内边距），小于 `size.touch.min`（44px）。
四周都有富余空间（左边是文案，右边是行内边距），用对称的 `hit-area-min` 工具类（居中的透明
`::before`，`max(100%, var(--size-touch-min))`）把命中盒扩到 44×44——不需要 JS 知道"这个图标
是 16px"，也不会撑开旁边的文案或让容器看起来变宽。与 `NoticeBar` 关闭图标用的是同一个工具类
（`packages/ui/src/styles.css`）。

## 决策：语义角色统一用 `role="status"`

通知条固定展示、不打断用户操作——即使 `importance="important"`（警示/错误
场景），它仍然是常驻展示、不需要立即处理的静态提示条，不满足 `role="alert"`（assertive live
region，语义是"打断当前朗读、立即宣读"）的紧迫性。三种重要度统一使用 `role="status"`
（polite live region），容器本身不可聚焦。

## 决策：颜色取值——尽量复用语义值，缺口才登记组件值

| 属性 | 设计取值 | 解析 |
|------|-----------|------|
| `important` 底色 | `accentRed.opacity5` = `#FFF5F5` | 精确等于 `color.status.error-subtle`，直接复用 |
| `general` 底色 | `dark.black4` = `#F5F5F5` | 精确等于 `color.bg.page`，直接复用 |
| `default`+`标签` 底色 | `light.white` = `#FFFFFF` | 精确等于 `color.bg.card`，直接复用 |
| `default`+ 非标签 底色 | `rgba(255,255,255,.8)` | 无匹配语义值（透明度阶梯只有 93/65/35/10/2），登记 `notification.bg-default` |
| 模糊半径 | `backdrop-blur-sm`（Tailwind v3 默认 4px） | 无匹配语义值（`blur.glass` 是另一个场景的 9.7px），登记 `notification.blur` |
| 主文字色 | `dark.black90` = `#1A1A1A` | 精确等于 `color.text.primary`，直接复用 |
| icon 颜色 | `dark.black90` | 精确等于 `color.icon.primary`，直接复用 |
| 标签（非 important）底色 | `dark.black50` = `#808080` | 精确等于 `color.neutral.500`，但语义层没有"背景用途"的别名（`text.tertiary`/`icon.tertiary` 是文字/图标语义），登记 `notification.tag-bg`（引用同一原始色阶） |
| 标签（非 important）文字色 | `light.white` | 精确等于 `color.text.inverse`，直接复用 |
| 标签（important）底色 | `TAG_IMPORTANT_BG` = `#FFE9EA` | 标注为"Figma 专属值，不在全局 token 中"；ddmc-ds 不允许局部常量例外，登记 `notification.tag-bg-important` |
| 标签（important）文字色 | `accentRed.primary` = `#FF3133` | 精确等于 `color.status.error`，直接复用 |

逐行对照记录见历史报告 `task-9-report.md`。

## 示例

```tsx
// 最简
<Notification text="您的订单正在配送中" />

// 重要 + 图标
<Notification importance="important" leading="icon" iconName="Danger" text="支付失败，请重试" />

// 一般 + 标签（在白色容器内）
<Notification importance="general" leading="tag" tagText="温馨提示" text="支持7天无理由退换货" />

// 可关闭
<Notification importance="general" text="活动即将结束" closable onClose={() => setVisible(false)} />
```

## 常见误用

- 用 `Notification` 替代 `Toast` 显示操作反馈（`Notification` 是固定展示，`Toast` 是临时弹出）
- 在弹窗内部放 `Notification`（弹窗有自己的内容区域）
- 白色容器内用 `importance="default"`（模糊背景在白色上没有实际效果，应用 `general`——本组件
  自己的 `closable`/`no-callback` 两个示例特意选用 `general`，避开这个误用，见 demos）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 轻量自动消失反馈 | `Toast` |
| 页面顶部系统/活动通知 | `NoticeBar` |

## 使用现状：预留（设计负责人 2026-12-06 定）

截至 2026-12-06，没有任何楼层、业务组件或页面配置使用页内提示（Notification）。设计负责人决定先保留并标注为「预留」，不删除：它是为以后的页面准备的，等有楼层真正用到时再按实际需求补齐示例和设计对照。

- 状态不变（该组件的「组件状态」一节照旧），「预留」只说明目前没有使用方，不代表已废弃。
- 要退场，必须走「先找替代变量/组件、改完所有引用再删」的流程，并由设计负责人决定。
