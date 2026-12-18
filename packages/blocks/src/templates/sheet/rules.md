# 半屏面板骨架（sheet）使用规则

契约名 `SheetTemplate`（避免与 `@ddmc-ds/ui` 的 `Sheet` 组件在文档站路由/清单里撞名），注册表键与
`data-ddmc-template` 取值均为 `sheet`。参考设计稿「半屏面板」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144098）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。没有事件；关闭走页面的 `closeOverlay`（`index.tsx:13`）；`height` 是英文键（auto/max85）；可选 `placeholder`（占位说明，接手 T5 按 D-6 新增；接手 T6 起契约为 `z.string().min(1).optional()`，空字符串被契约拒绝，不会渲染出空 `<p>`）：设置后面板正文只渲染这段说明（`index.tsx:16`–`:22`，`<p>`，只用已有设计变量 `text.standard.14`、`color.text.tertiary`、`space.15`），不渲染 `content` 插槽；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；视觉由 ui 的 Sheet 负责（Sheet 也是 draft）；设计稿对应「半屏面板」；
- (c) 示例：契约变体 3 个（auto、max85、placeholder），示例 4 个（`sheet.demos.tsx:7`、`:23`、`:36`、`:51`）：多一个 default，内容与 auto 相同（`:21`–`:22` 的注释）；placeholder 示例（接手 T5）的文案与提单页 `deliveryTime` 浮层一致，截图基准 `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/template-sheet-placeholder-chromium-darwin.png`（390×844）；
- (d) 测试：点击——无（关闭按钮触发 `closeOverlay` 没有用例；`packages/page/test/browser/page-view.test.tsx` 的 closeOverlay 用例用的是测试夹具骨架）；键盘测试：无。占位说明（接手 T5）：`packages/blocks/test/browser/blocks.test.tsx:551`（带 `placeholder` 时面板里有一段正好是该说明的 `<p>`，传入的 `content` 插槽不渲染）、`:570`（不带时照常渲染插槽）；页面侧 `packages/page/test/overlay-placeholders.test.ts` 检查 8 个占位浮层都用 `placeholder`、插槽为空、不含 Faq；
- 契约：`packages/blocks/test/blocks.test.tsx` 的「SheetTemplate 的 placeholder 不接受空字符串」（接手 T6）；
- 转为 stable 的条件：补逐项对照表；补关闭（点击与键盘）的测试。

## 什么时候用

浮层页面（`page.json` 的 `overlays.<name>.template.type` 填 `sheet`），承载优惠面板、优惠券列表等
需要在页面内以半屏浮层展示的内容。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 尚未实现的浮层借业务楼层拼说明 → 一律写 `template.props.placeholder`，`slots.content` 留空数组；设了 `placeholder` 就不渲染 `content`，不接受空字符串
- 新增占位浮层 → 占位只覆盖已有的 8 个浮层，新增会被 `packages/page/test/overlay-placeholders.test.ts` 拦下
- 在页面里自己切浮层显示 → 骨架的 `visible` 固定为 `true`，显示与否靠挂载/卸载；关闭走 `ctx.closeOverlay`
- 不传 `title` → 头部只剩右上角关闭图标；`height` 默认 `auto` 按内容，`max85` 固定为设备高度的 85%
- 在 `DeviceProvider` 外渲染 → `Sheet` 要在 `DeviceProvider` 里，页面引擎提供；单独预览自己包一层

## 插槽

| 插槽 | 说明 |
|------|------|
| `content` | 面板内容区（可滚动） |

## Props

| Prop | 类型 | 说明 |
|------|------|------|
| `title` | `string`（可选） | 透传给 `Sheet` 的标题；不传则头部只保留右上角关闭图标 |
| `height` | `'auto' \| 'max85'`（可选，默认 `'auto'`） | 透传给 `Sheet` 的 `height` |
| `placeholder` | `string`（可选，非空） | 占位说明：设置后面板只显示这段中性说明、不渲染 `content` 插槽，用于尚未实现的功能；页面配置里写明原因（D-6）。空字符串不合法（不要占位就不传） |

## 占位说明（D-6）

设计负责人 2026-09-30 决定 D-6：页面里已有的 8 个占位浮层保留并标注，不再借业务楼层（如 Faq）拼装说明。占位浮层一律写成
`template.props.placeholder`，`slots.content` 留空数组：

```json
{
  "template": { "type": "sheet", "props": { "title": "选择配送时段", "height": "max85", "placeholder": "占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）" } },
  "slots": { "content": [] }
}
```

- 文案格式「占位：<为什么没有实现>（<依据，含 D-6>）」，原因写实：只有真要选择器的浮层才写「选择器封装推迟」，没有设计来源的写「没有设计来源，本原型不实现」；
- 渲染：面板正文是一段 `<p className="type-standard-14 text-tertiary">`，四周留 `space.15`；只用已有设计变量，不登记新变量；
- 只覆盖已有的 8 个浮层（`category/allCategories`、`checkout/addressSelector`、`checkout/deliveryTime`、`order-detail/orderTracking`、`order-detail/riderContact`、`profile/memberBenefits`、`profile/memberUpgrade`、`profile/settingsPanel`），不新增占位浮层（P9）；守卫 `packages/page/test/overlay-placeholders.test.ts`。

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

## 暗黑模式（组件暗黑模式 D3）

半屏面板骨架也放一个 `NightDim`，请求整屏 16% 黑蒙层。设备容器只画一层：页面骨架与打开的半屏面板同时请求，也不会叠成两层 16%。
这一层的层级 `z.night-dim` 比半屏面板（`z.sheet`）高，盖在面板与它的遮罩之上——与夜间稿一致：Figma 暗黑模式文件分类页打开底部弹框的夜间帧里，
图层自下而上是页面、弹框遮罩、底部弹框、全局遮罩（全局遮罩是屏帧最后一个图层）。黑色蒙层层层相乘，顺序不影响最终颜色，但这样每个像素只压暗一次，
面板上的关闭按钮也照样点得到（蒙层不接收指针）。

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

2026-12-07：增加可选 footer 插槽，供提单选券放置固定确认按钮；content 继续独立滚动，未提供底栏时沿用原布局。

## 新提单接入

透传 max70、compact 与 leadingLabel；leadingPress 事件由页面绑定到实际优惠说明浮层。滚动内容与固定 footer 沿用原插槽。

close 事件可覆盖默认关闭行为；新提单的说明面板通过该事件返回选券，保留当前选择和金额。未绑定时沿用关闭当前浮层。
