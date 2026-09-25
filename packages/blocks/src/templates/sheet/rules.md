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

## 示例

```tsx
import { templates } from '@ddmc-ds/blocks'

templates.sheet.render(
  { title: '优惠明细' },
  { content: <div>预估价明细 / 优惠活动 / 优惠券列表</div> },
  { closeOverlay: () => setOpen(false) },
)
```
