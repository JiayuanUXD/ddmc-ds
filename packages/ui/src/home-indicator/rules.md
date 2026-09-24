# 横条（HomeIndicator）使用规则

## 什么时候用

在 mockup / 文档站示例中，需要还原 iOS 底部横条时使用。所有全屏页面底部都应包含。

## 什么时候不用

- 真实 App 内无需手动添加，系统自动渲染
- 非全屏页面（如弹窗、半屏 sheet）→ 不用此组件

## 变体选择

| 场景 | mode |
|------|------|
| 白色/浅色背景页面 | `light`（黑色横条，默认） |
| 深色/黑色背景页面 | `dark`（白色横条） |

## 关键取值说明

容器总高（34px）复用 `layout.safe-area.bottom`（与 ddds 组件高度一致，语义上就是底部安全区）；横条宽度（134px）是本组件专属的结构尺寸，登记为组件值 `home-indicator.bar-width`；横条高度复用已有的 `5`（dimension 阶梯）。

## 示例

```tsx
// 浅色页面底部
<HomeIndicator mode="light" />

// 深色页面底部
<HomeIndicator mode="dark" />
```

## 常见误用

- 与 `键盘`（尚未迁移）同时手动添加，`键盘` 组件内已内置 Home Indicator，重复叠加
- 浅色页面用 `dark` 模式（白色横条在白色背景上不可见）
- 在真实 App 代码中渲染（系统级，仅用于 mockup）

## 可替代组件

无。Home Indicator 仅用于 mockup 展示，无业务替代场景。
