# 半屏面板骨架（sheet）使用规则

契约名 `SheetTemplate`（避免与 `@ddmc-ds/ui` 的 `Sheet` 组件在文档站路由/清单里撞名），注册表键与
`data-ddmc-template` 取值均为 `sheet`。参考 ddds `src/page-engine/templates/半屏面板.tsx`。

## 什么时候用

浮层页面（`page.json` 的 `overlays.<name>.template.type` 填 `sheet`），承载优惠面板、优惠券列表等
需要在页面内以半屏浮层展示的内容。

## 插槽

| 插槽 | 说明 |
|------|------|
| `content` | 面板内容区（可滚动） |

## Props

| Prop | 类型 | 说明 |
|------|------|------|
| `title` | `string`（可选） | 透传给 `Sheet` 的标题；不传则头部只保留右上角关闭图标 |
| `height` | `'auto' \| 'max85'`（可选，默认 `'auto'`） | 透传给 `Sheet` 的 `height` |

## 实现要点

内部直接渲染 `@ddmc-ds/ui` 的 `Sheet`，`visible` 固定为 `true`——页面引擎（Task 7）通过挂载/卸载
本骨架来控制浮层的显示与隐藏，而不是切换一个内部的 `visible` 状态。`onClose` 调用
`ctx.closeOverlay?.()`：共享接口 C 把 `closeOverlay` 声明为可选（`ctx: { closeOverlay?: () => void }`），
但 `Sheet.onClose` 要求一个非可选的 `() => void`，因此用可选链包一层适配，语义上等价于"关闭时调用
`ctx.closeOverlay`"（阶段方案 P1-R4）。

## 挂载容器

`Sheet` 必须在 `DeviceProvider` 内部渲染（见 `packages/ui/src/sheet/rules.md`）。本骨架自己不渲染
`DeviceProvider`——页面引擎在页面级别提供"手机框"容器，本骨架的示例（`index.tsx` 的 `demos`）为了能
独立预览/截图，自行包了一层 `DeviceProvider`。

## 决策：`data-ddmc-template`/`data-ddmc-version` 转交给 `<Sheet>` 转发，不外包 div

`Sheet` 内部是 antd-mobile `Popup`，用 `createPortal` 把内容传送到设备容器，不是原地渲染——如果
`defineTemplate` 像 `secondary` 那样外包一层 `<div data-ddmc-template="sheet">`，这层 div 会是空壳
（零子节点、零尺寸），真正可见的面板在 DOM 的另一个位置，`[data-ddmc-template="sheet"]` 选择器找到
的元素毫无意义（fix round 1 #1 修复的问题）。因此本骨架把 `ctx.markers` 直接 spread 到
`<Sheet {...ctx.markers}>` 上；`@ddmc-ds/ui` 的 `Sheet` 已扩展为把额外的 `data-*` 属性转发到它自己
的 `Popup` 根节点——与 `Sheet` 自身的 `data-ddmc-component`/`data-ddmc-version` 观测标记同一个元素。
两者都可能出现 `data-ddmc-version` 这个键时，`Sheet` 自己的组件版本标记优先（不会被这里的骨架版本
覆盖），实际落地的属性是：`data-ddmc-component="Sheet"`、`data-ddmc-version="<Sheet 自己的版本>"`、
`data-ddmc-template="sheet"`（骨架的短名，不冲突，正常透传）。骨架自身的版本号因此不会单独出现在
这个 DOM 节点上，只能从 `templates.sheet.version` 读取——这是两套观测标记共享同一个宿主元素时的
必然取舍，不是遗漏。

## 示例

```tsx
import { templates } from '@ddmc-ds/blocks'

templates.sheet.render(
  { title: '优惠明细' },
  { content: <div>预估价明细 / 优惠活动 / 优惠券列表</div> },
  { closeOverlay: () => setOpen(false) },
)
```
