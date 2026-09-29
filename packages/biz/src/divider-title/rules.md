# 分隔标题（DividerTitle）调用规则

> Figma node: `25708:143278`「猜你喜欢标题」（UI-Kits「商品详情主页」猜你喜欢楼层）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 细线颜色 typo 校正：已校正对照表细线颜色为 #E6E6E6（对齐 `vars.color.border.default` 与 `分隔标题.tsx:10`）；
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

## ddds 对照表

基准：`~/App/ddds/src/components/分隔标题/分隔标题.tsx`（参考实例：`25708:143278`）

| 属性 / 元素 | ddds 取值（文件:行） | 新设计变量 / 实现 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器高度 | `h-[36px]` (分隔标题.tsx:14) | `vars.dividerTitle.height` | 36px | 一致 |
| 左侧线至菱形间距 | `ml-[10.83px]` (分隔标题.tsx:16) | `vars.dividerTitle.lineDiamondGapLeft` | 10.83px | 一致 |
| 左侧菱形至文字间距 | `ml-[7.17px]` (分隔标题.tsx:17) | `vars.dividerTitle.diamondTextGapLeft` | 7.17px | 一致 |
| 菱形尺寸与圆角 | `size-[4px] rounded-[0.5px]` (分隔标题.tsx:9) | `vars.dividerTitle.diamondSize` / `vars.dividerTitle.diamondRadius` | 4px / 0.5px | 一致 |
| 菱形上偏移与旋转 | `mt-[17px] rotate-45` (分隔标题.tsx:9) | `vars.dividerTitle.diamondTop` / `rotate(45deg)` | 17px / 45deg | 一致 |
| 菱形颜色 | `bg-dark-black70` (分隔标题.tsx:9) | `vars.color.text.secondary` | #4D4D4D | 一致 |
| 标题文字排版 | `text-[16px] leading-[22px]` (分隔标题.tsx:17) | `vars.dividerTitle.titleText` | 16px/22px regular | 一致 |
| 标题文字颜色 | `text-dark-black90` (分隔标题.tsx:17) | `vars.color.text.primary` | #1A1A1A | 一致 |
| 标题内边距 | `px-px` (分隔标题.tsx:17) | `vars.space['1']` | 1px | 一致 |
| 右侧文字至菱形间距 | `ml-[6.83px]` (分隔标题.tsx:20) | `vars.dividerTitle.diamondTextGapRight` | 6.83px | 一致 |
| 右侧菱形至线间距 | `ml-[10.17px]` (分隔标题.tsx:21) | `vars.dividerTitle.lineDiamondGapRight` | 10.17px | 一致 |
| 细线厚度与上偏移 | `h-[0.5px] mt-[18.5px]` (分隔标题.tsx:10) | `vars.dividerTitle.lineThickness` / `vars.dividerTitle.lineTop` | 0.5px / 18.5px | 一致 |
| 细线颜色 | `bg-dark-black10` (分隔标题.tsx:10) | `vars.color.border.default` | #E6E6E6 | 一致 |

## 示例

```tsx
<DividerTitle text="猜你喜欢" />
```
