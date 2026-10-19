# 分隔标题（DividerTitle）调用规则

> Figma node: `25708:143278`「猜你喜欢标题」（UI-Kits「商品详情主页」猜你喜欢楼层）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 细线颜色 typo 校正：已校正对照表细线颜色为 #E6E6E6（对齐 `vars.color.border.divider`，原来是浅色同值的 `color.border.default`；分割线夜间 #515151，设计负责人 2026-10-14）；
- 转为 stable 的条件：归档阶段性任务测试证据，并通过全量视觉回归审查。

## 用这个组件的条件
信息流/推荐商品流上方的居中分隔标题（如“猜你喜欢”、“为你推荐”），两侧菱形点 + 细线把上下内容分开。

## 不用这个组件的条件
- 首页功能区块的艺术字标题 → 用 `ModuleTitle`（`模块标题`）
- 页面顶部导航标题 → 用 `NavBar`（`标题栏`）
- 白色卡片内的楼层标题（左对齐 16px） → 直接写文字或用楼层标题，不用本组件

## 变体与属性
- `text`：居中标题文本，建议 2–6 字，单行不换行，默认“猜你喜欢”
- `onPress`：点击回调事件，遵循单对象入参规范 `{ text: string }`

## 实现取值

设计参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143278。下表列出各项用的设计变量与解析值；此前的逐项核对记录见历史报告。

| 属性 / 元素 | 设计变量 / 实现 | 解析值 |
|---|---|---|
| 容器高度 | `vars.dividerTitle.height` | 36px |
| 左侧线至菱形间距 | `vars.dividerTitle.lineDiamondGapLeft` | 10.83px |
| 左侧菱形至文字间距 | `vars.dividerTitle.diamondTextGapLeft` | 7.17px |
| 菱形尺寸与圆角 | `vars.dividerTitle.diamondSize` / `vars.radius['0']` | 4px / 直角 |
| 菱形上偏移与旋转 | `vars.dividerTitle.diamondTop` / `rotate(45deg)` | 17px / 45deg |
| 菱形颜色 | `vars.color.text.secondary` | #4D4D4D |
| 标题文字排版 | `vars.dividerTitle.titleText` | 16px/22px regular |
| 标题文字颜色 | `vars.color.text.primary` | #1A1A1A |
| 标题内边距 | `vars.space['1']` | 1px |
| 右侧文字至菱形间距 | `vars.dividerTitle.diamondTextGapRight` | 6.83px |
| 右侧菱形至线间距 | `vars.dividerTitle.lineDiamondGapRight` | 10.17px |
| 细线厚度与上偏移 | `vars.dividerTitle.lineThickness` / `vars.dividerTitle.lineTop` | 0.5px / 18.5px |
| 细线颜色 | `vars.color.border.divider` | #E6E6E6 |

## 示例

```tsx
<DividerTitle text="猜你喜欢" />
```

## 菱形直角化（2026-10-19）

用户确认两侧 4×4px 菱形装饰改为直角，复用 `radius.0`；移除原 `divider-title.diamond-radius` 与 `radius.0-5`。
