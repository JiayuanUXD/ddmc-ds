# 半屏面板（Sheet）使用规则

封装 antd-mobile `Popup`（`position="bottom"`）。参考：设计稿「半屏面板」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144098）、
「弹窗」（Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915）。

## 什么时候用

需要在页面内以半屏浮层展示一组内容/操作，且不需要打断到必须先做选择才能继续（对比 `弹窗`）——
典型场景：优惠面板（预估价明细、优惠活动、优惠券列表）、筛选面板、规格选择。

## 什么时候不用

- 需要用户先确认/输入才能继续的打断式对话框 → 用 `弹窗`（尚未迁移）
- 轻量非打断反馈 → 用 `Toast`
- 内容能在一行内说清楚、不需要占用半屏空间 → 考虑 `Cell`/`Notification` 等更轻的组件

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `visible` | `boolean` | 必填 | 是否显示 |
| `title` | `string` | — | 头部居中标题；不传则头部只保留右上角关闭图标 |
| `height` | `'auto' \| 'max85'` | `'auto'` | 见下 |
| `onClose` | `() => void` | 必填 | 点遮罩或点关闭图标时触发；调用方负责把 `visible` 置为 `false` |
| `children` | `ReactNode` | — | 内容区域（可滚动） |

**`height`（高度，互斥）：**

| 场景 | height |
|------|--------|
| 内容不定长、希望随内容收缩，但不超过设备容器高度的 85%（默认） | `auto` |
| 内容较多、希望面板始终占满设备容器高度的 85%，内部滚动（如优惠券列表） | `max85` |

85% 这个比例登记为组件值 `sheet.max-height`（`packages/tokens/src/component/sheet.json`），不是写死数值。

## 挂载容器

浮层通过 `getContainer={() => useDeviceContainer()}` 挂载到 `DeviceProvider` 提供的「手机框」容器，
不是 `document.body`——预览、导出（页面被缩放/裁切展示）时浮层才能正确对齐、被裁切。调用 `Sheet`
的页面/楼层必须在 `DeviceProvider` 内部渲染；没有 `DeviceProvider` 时会退回 `document.body`（不报错，
但预览裁切场景下位置会不对）。

## 决策：不用 `Popup` 自带的关闭按钮

`Popup` 的 `showCloseButton` 用 `antd-mobile-icons` 渲染关闭图标，不是本设计系统的 `<Icon>` 组件。
`Sheet` 固定 `showCloseButton={false}`，改为在头部自己用 `<Pressable aria-label="关闭">` 包一个
`<Icon name="Close" size={16}>`——`Pressable` 内部是原生 `<button>`，键盘 Tab 能聚焦到、Enter/Space
能触发 `onClose`，不是手写 `role="button"` 的 span/div。标题栏结构（54px 高、标题居中、关闭图标
`top:18/right:12`）按设计稿半屏面板视觉还原。

## 决策：关闭按钮触控热区扩到 44px（Track B：CONVENTIONS.md §8，纯 CSS 机制）

关闭图标视觉是 16px（`Icon name="Close" size={16}`），触控面积因此只有 16×16，低于 `size.touch.min`
（44px）。用 `packages/ui/src/styles.css` 的 `hit-area-min-s` 工具类——一个纵向对称、横向只往左
（起始方向）扩展的透明 `::before`，`max(100%, var(--size-touch-min))`——视觉（图标位置、大小）
完全不变，基准截图字节不变。

关闭图标是 `position: absolute; top: var(--space-18); right: var(--space-12)`（`.ddmc-sheet-close`，
`sheet.css`）：右边只有 12px 就是 `.ddmc-sheet-body` 的 `overflow-hidden` 裁切边界，四周对称扩展
会让右侧探出去的部分被裁掉、等于没扩到（这正是 fix-wave.md Track B 点名的裁切祖先场景）。
`hit-area-min-s` 把热区右缘钉死在图标自身右缘（零扩展），44px 全部落在左侧——右边永远不会探出
`.ddmc-sheet-body` 的裁切边界，不需要在 JS 里算"12px 的右边距够不够扩 14px"这种数值判断。上下
两侧对称扩展不受这个限制（标题栏高 54px，图标已经在其中垂直居中，两侧都还有余量）。这个工具类
与 `NoticeBar` 关闭图标用的 `hit-area-min-e` 是同一对"钉死一侧、另一侧扩展"机制的镜像版本，见
`notice-bar/rules.md`「决策：关闭图标只往右扩，不与 CTA 重叠」。

## 决策：Escape 关闭 + 焦点移入/陷阱/归还（Track C，fix-wave.md）

`Popup` 和 `弹窗`/图片查看器封装的 `Mask` 一样完全没有提供这些能力（antd-mobile 的 `Mask`/`Slide`
全文没有任何 `keydown` 监听、没有任何 `focus()` 调用）；此前 `Sheet` 完全没有这一整块，final-review.md
把它点名为一处 a11y 缺口。现在消费共享的 `useOverlayFocus`/`useEscape`（`packages/ui/src/behavior/`，
与弹窗/Menu/图片查看器同一份实现）：

- **Escape**：按下时触发 `onClose`；如果同时开着更上层的浮层（浮层栈），只有最上层响应。
- **焦点移入**：有标题时聚焦标题（`tabIndex=-1`、无焦点环）；没有标题时聚焦 `children` 内容区里第一个
  可聚焦元素，再没有则聚焦关闭按钮。聚焦标题是 WAI-ARIA APG 允许的"浮层顶部静态元素"做法：直接聚焦
  关闭按钮或第一个按钮会在原型截图/导出页面的打开态里留下一圈 `:focus-visible` 焦点环，聚焦输入框则会在
  真机上一打开就弹出键盘（修复轮 Track C 之后主会话的修正）。
- **滚动锁定**：打开时调用 `useDeviceScrollLock(visible)`，与 `Dialog` 一致地锁住设备框里模板自己的
  滚动容器。
- **关闭按钮名称**：`closeLabel` 可覆盖，默认「关闭」（CONVENTIONS.md 第 5 节）。
- **Tab/Shift+Tab 焦点陷阱**：只在标题栏 + 内容区这个整体范围内循环，不会跑到面板外的背景页面上。
- **关闭后归还焦点**：还给打开前聚焦的元素（通常是触发这个面板的按钮）。

实现细节：`Sheet.tsx` 内部用一个 `<div className="contents">`（CSS `display: contents`）包住标题栏 +
内容区，只是给焦点陷阱一个可以一次查询到两个区域的边界，`display: contents` 让它在渲染树/布局计算里
"消失"，不影响 `.ddmc-sheet-body` 原有的 flex 布局，不改变任何像素。

## 决策：样式覆盖只在 `.ddmc-sheet` 作用域

`sheet.css` 把 antd-mobile 消费的 CSS 变量（`--adm-color-background` 等）映射到设计变量，并覆盖
`.adm-popup`/`.adm-mask`/`.adm-popup-body` 默认的 `position: fixed`（改 `absolute`，相对设备容器定位/
裁切）。遮罩颜色（`rgba(0,0,0,0.6)`，即 `color.overlay.mask`）由 antd-mobile 以内联样式写入、不是
CSS 变量驱动，只能用 `!important` 覆盖——过渡动画用的是元素自身另一个属性（`opacity`，逐帧内联更新），
不受这条规则影响。详细取舍写在 `sheet.css` 的注释里。

## 层级

`Sheet` 的 `--z-index` 显式设为 `var(--z-sheet)`（组件值 `z.sheet`，200），`Toast` 设为
`var(--z-toast)`（300）——保证半屏面板打开时如果同时弹出轻提示（如"已加入购物车"），轻提示总在
面板之上。不设置的话 antd-mobile 两者都退回各自的默认值（Popup body 1010、Toast mask 1000），
反而是 Toast 更低，会被面板盖住。

## 组件文档里的示例

组件文档的示例与「全部组件」的缩略图里只画面板本身（宽度仍是设备宽、圆角顶边照旧、高度与页面里一样，没有遮罩）；在页面里用的时候照旧带整屏遮罩、从屏幕底部弹出。

## 示例

```tsx
import { DeviceProvider, Sheet } from '@ddmc-ds/ui'

function CouponPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <DeviceProvider>
      {/* 页面其余内容 */}
      <Sheet visible={open} title="优惠明细" onClose={onClose}>
        <div>预估价明细 / 优惠活动 / 优惠券列表</div>
      </Sheet>
    </DeviceProvider>
  )
}
```

## 常见误用

- 在 `DeviceProvider` 之外单独渲染 `Sheet`（浮层会退回挂到 `document.body`，预览裁切场景下位置不对）
- 需要用户先确认/输入才能继续的场景用 `Sheet` 而不是 `弹窗`
- 自己再传 `showCloseButton`/`closeIcon`：这两个 prop 不在 `Sheet` 的公开接口里，`Sheet` 固定用自己的
  头部结构

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 打断式确认/输入对话框 | `弹窗`（尚未迁移） |
| 轻量非打断反馈 | `Toast` |

## 组件状态：draft

视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`），按 task-14-rulings.md 裁决 5
「absence of evidence means draft」保持 draft。交互与键盘测试齐全（`test/browser/overlays.test.tsx`
的「Sheet（半屏面板）」describe 块，含触控热区测试与 Track C 新增的 Escape/焦点移入/陷阱/归还测试）。
Track C 曾让 `packages/blocks` 的 3 张 `template-sheet-*` 截图基准多出关闭图标上的 `:focus-visible`
描边；改为聚焦标题后这 3 张基准已与 Track C 之前逐字节一致。**升级为 stable 需要**：补一份
`Sheet` vs 设计稿「半屏面板」/「弹窗」的属性级对照表
（标题行高度、圆角、遮罩颜色、`max85` 高度比例等），格式同 `component-standard.md` 规则 5。
