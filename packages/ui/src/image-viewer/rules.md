# 图片查看器（ImageViewer）使用规则

> ddds 没有全屏看图组件可比对——首页 Banner（`~/App/ddds/src/dev/pages/首页.tsx:309-318`）、商品
> 主图区（`~/App/ddds/src/blocks/商品主图区/index.tsx:30`）都只是静态单图，没有点击放大的交互（同
> `swiper/rules.md`「决策：指示点样式的证据来源」引用的同一处证据）。本组件因此没有 ddds 视觉
> 证据表，关闭按钮/遮罩不透明度等取值是本组件新写的最小可用样式，不是从 ddds 量出来的。
> 封装 antd-mobile `ImageViewer.Multi`。

## 什么时候用

需要全屏查看一张或多张图片，支持缩放、左右切换：商详主图点击放大、商品图集预览等。

## 什么时候不用

- 只是横向浏览多图/多卡片，不需要放大查看 → 用 `Swiper`

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `visible` | `boolean` | 必填 | 是否显示 |
| `images` | `string[]` | 必填，至少 1 张 | 图片地址列表；单图场景传长度为 1 的数组 |
| `defaultIndex` | `number` | `0` | 初始索引；每次打开（`visible` 由 `false` 变 `true`）都会跳转到这个索引 |
| `onIndexChange` | `(payload: { index }) => void` | — | 索引变化时触发（拖动切换，或调用 ref 的 `swipeTo`）；对象参数（CONVENTIONS.md §1；封装的 antd-mobile ImageViewer 自身以位置参数回调，本组件在边界转换成对象） |
| `onClose` | `() => void` | 必填 | 点击关闭按钮、点击遮罩、点击图片本体或按 Escape 时触发；由调用方负责把 `visible` 置为 `false` |

`ref`（`ImageViewerRef`）：`{ swipeTo(index) }`，供编程式切换（如测试、或外部按钮控制）。

## 决策：统一走 `ImageViewer.Multi`，不区分单图/多图两个 antd 组件

antd-mobile 导出两个组件：`ImageViewer`（单图，`image: string`）与 `ImageViewer.Multi`（多图，
`images: string[]`）。本组件的公开 API 只有一个 `images: string[]`，单图场景传长度为 1 的数组，
内部固定使用 `ImageViewer.Multi`——避免对外暴露两套 props 形状，且 `Multi` 已经把切换手势/计数器都
处理好，单图只是"总数恰好为 1"的特例（见下面「决策：单图隐藏计数器」）。

## 决策：封装而不是自研

antd-mobile 的 `Slide`/`Slides`（`node_modules/antd-mobile/es/components/image-viewer/{slide,slides}.js`）
用 `@use-gesture/react` 实现了双指缩放、拖动平移、边界回弹、左右滑动切换——这部分价值高、实现复杂，
是封装 antd 而不是自研的主要理由（对比 Dialog：`task-10-report.md` 的自研决策成立是因为 antd 的
`CenterPopup`/`Mask` 除了一个 ddds 不需要的入场动效之外没有提供任何有价值的能力）。

## 决策：无法把观测标记挂到真实弹出的 DOM 上，改用 Toast 的占位 `<span>` 技术

antd-mobile 的 `image-viewer.js`（`ImageViewer`/`MultiImageViewer` 两个组件的源码）在
`React.createElement(Mask, {...})` 时手工列了一份固定属性表（`visible`/`afterClose`/`className`/
`onMaskClick`/`disableBodyScroll`/`opacity`/`destroyOnClose`），没有 `...props` 展开——与 Dialog
自研决策证据 2（`dialog.js` 同样手工列属性表）同一个模式。区别是这里唯一能生效的透传入口是
`classNames.mask`/`classNames.body`（分别落在 `.adm-mask`/`.adm-image-viewer-content` 这两个真实
节点上），没有任何入口能把 `data-ddmc-component`/`data-ddmc-version` 转发到真实 DOM——因此复用
`Toast.tsx` 的占位 `<span>` 技术：渲染一个不显示任何内容、只携带观测标记的 `<span>`，代表这个组件
在树中的逻辑位置，不代表弹出内容本身的 DOM 节点。

## 决策：焦点管理与 Escape 关闭消费共享 hooks（Track C，此前自己实现）

`Mask`/`Slide`/`Slides` 全文（`node_modules/antd-mobile/es/components/{mask,image-viewer}/*.js`）
没有任何 `keydown` 监听、没有任何 `focus()` 调用——同 Dialog 自研决策的证据同一个模式（见
`task-10-report.md`）。Track C 之前本组件自己用原生 DOM API 实现了一遍；现在改用共享的
`useOverlayFocus`/`useEscape`（`packages/ui/src/behavior/`，与 Dialog/Menu/Sheet 同一份实现），
行为不变：打开时记录当前聚焦元素并把焦点移入关闭按钮，Tab/Shift+Tab 焦点陷阱（容器内只有关闭按钮
一个可聚焦元素，陷阱的效果是 Tab/Shift+Tab 都保持焦点原地，不会带出浮层），关闭时把焦点还给打开前
记录的元素；Escape 触发 `onClose`（浮层栈，同时开着更上层浮层时只有最上层响应）。

**打开时聚焦关闭按钮用 `requestAnimationFrame` 重试，不是读一次就结束**：antd-mobile 的 `Mask`
（`mask.js`）只在内部 `active` 状态为真时才渲染 `children`（`ShouldRender`，`image-viewer.js` 传了
`destroyOnClose: true`），而 `active` 由 `Mask` 自己的淡入 spring 的 `onStart` 回调异步置真——
`visible` 从 `false` 变 `true` 这一次 React 提交时，`Mask` 内部的 `active` 还没跟上（要等 spring
真正开始动画的那一帧），这时候 `renderFooter` 渲染出的关闭按钮还不存在于 DOM 里，直接聚焦会是
空操作。直接从 `visible=true` 挂载（本组件多数示例/测试的场景）不受影响——这种情况下 `active`
初始值就是 `useState(props.visible)`，与 `visible` 同步，没有这一拍异步延迟；只有"先挂载
`visible=false`、之后再切到 `true`"的重新打开场景会踩到这个时序缺口。用几帧内重试覆盖两种情况，
不需要区分是哪一种——这个坑是 TDD 过程中被一条"点击触发状态切换按钮打开、断言焦点移入"的浏览器
测试测出来的，之前只在 effect 里读一次 `footerRef.current` 会測试超时。

## 决策：`patchAntdMaskAccessibility`——本文件唯一直接编辑 antd DOM 的地方（Track C 扩展）

`Mask`（`mask.js`）不管有没有传 `getContainer`/`onMaskClick`，都在自己的根节点上硬编码
`"aria-hidden": true`，`MaskProps` 没有任何 prop 能关掉它。这个属性会让**整个弹层子树**（包括
`renderFooter` 渲染的关闭按钮、甚至 antd 自己那个"背景蒙层"可点击区域 `.adm-mask-aria-button`）
对无障碍树不可见——是"`aria-hidden` 元素不能是可聚焦元素、也不能包含可聚焦元素"这条 WAI-ARIA
规则的真实违反，真机场景表现为屏幕阅读器/切换到辅助功能浏览模式的用户能用 Tab 键聚焦到一个对讲
屏幕不可见的按钮。这不只是本组件浏览器测试踩到的坑（Playwright 的 `getByRole` 走无障碍树查询，
`aria-hidden` 祖先下的按钮直接查不到，`.click()` 超时）——不修的话，前面做的焦点移入/焦点归还
在真实用户面前也没有意义：聚焦到的元素对辅助技术形同不存在。

Track C 追加了两项、同一个函数一起做：补 `role="dialog"`、补 `aria-modal="true"`——antd 同样没有
任何 prop 入口能设置这两个属性，只能在焦点确实移入（`useOverlayFocus` 的 `onFocused` 回调）时
顺带修正。`ImageViewer.tsx` 的 `patchAntdMaskAccessibility(mask)` 是**本文件里唯一**直接编辑 antd
渲染出的 DOM 的地方，只做这三件事、只碰 `.adm-mask` 这一个节点（通过
`footerRef.current?.closest('.adm-mask')` 精确定位，不查询/依赖更深的未公开内部结构），不改动
其它任何 DOM/属性。

## 决策：`.adm-image-viewer-content`/`.adm-mask-content` 的高度覆盖（两处叠加的坑）

antd-mobile 的 `.adm-image-viewer-content` 默认 `width: 100vw; height: 100vh`——是相对**浏览器
视口**的视口单位，不是相对它的父节点。本组件已经把 `.adm-mask` 覆盖成相对设备容器
`absolute + inset:0`（layout.screen，390×844，D-7），但子节点用视口单位撑出的 100vw/100vh 仍然按浏览器窗口大小渲染，
超出设备容器边界（`.adm-mask` 自己没有 `overflow:hidden`，超出的内容不会被裁掉，只是布局上跑到
容器之外）——`renderFooter` 里的关闭按钮因此被撑到设备容器可视区域以外，点不到（浏览器测试用
Playwright 的可操作性检查等它进入视口，等不到就超时，正是这样测出来的）。

把 `.adm-image-viewer-content` 覆盖成 `width/height: 100%` 还不够：它的父节点 `.adm-mask-content`
（`Mask` 内部渲染，没有任何 `className` 透传入口）自己没有设置任何高度
（`node_modules/antd-mobile/es/components/mask/mask.css` 里 `.adm-mask-content` 只有
`z-index: 1`），也不是绝对定位——一个 `height:auto` 的静态定位元素不会自动撑满父节点剩余空间，
`.adm-image-viewer-content` 的 `height:100%` 因此仍然拿不到可解析的百分比参照对象（同
`swiper/rules.md`"包装层不撑满导致内容塌缩"是同一类问题，这次是 antd 自己内部缺了一层，不是
我们插入的包装层缺了）。`image-viewer.css` 因此有两条规则：一条用**祖先选择器**给
`.adm-mask-content` 补 `height:100%`（这条不需要复合选择器——antd 自己的样式表从未给
`.adm-mask-content` 设置过 `height`，不存在特异性竞争）；另一条用**复合选择器**
（`.adm-image-viewer-content.ddmc-image-viewer-body`）把 `.adm-image-viewer-content` 自己的
`width/height` 改成 `100%`（这条需要复合选择器：`classNames.body` 与 antd 自己的类名并列合并在
同一个节点上，单类名选择器的特异性和 antd 自己的规则相同，覆盖结果会依赖两份样式表谁先被打包/
加载，复合选择器的特异性更高、不依赖顺序，与 `sheet.css` 的 `.adm-popup.ddmc-sheet` 同理）。

## 决策：单图隐藏计数器

`Slides`（`slides.js`）不管 `images.length` 是多少，都无条件渲染 `.adm-image-viewer-indicator`
（"N / M" 文案）。只有 1 张图片时没有"切换到第几张"这个概念，显示"1 / 1"没有信息量——ddds 没有
对应证据，这是纯粹的可用性判断。`classNames.body` 在单图时额外附加一个
`ddmc-image-viewer-body-single` 类，`image-viewer.css` 用它隐藏 `.adm-image-viewer-indicator`。

## 决策：关闭按钮放在 `renderFooter`，不是右上角

antd-mobile 的 `ImageViewer.Multi` 没有内置任何关闭按钮，只提供 `renderFooter(image, index)` 一个
插槽（渲染进 `.adm-image-viewer-footer`，固定贴底）。没有能在顶部/右上角插入自定义内容的公开入口，
ddds 也没有真实的全屏看图组件可参考"关闭按钮应该在哪"，因此关闭控件（图标 + "关闭" 文字，白色，
最小触控 44px）放在底部 `renderFooter` 里，这是 antd 公开 API 唯一给出的插入点，不是刻意的视觉
选择。

**触控热区（Track B：CONVENTIONS.md §8）**：这个按钮不需要 `hit-area-*` 工具类——它不是一个视觉
上刻意做小的裸图标，而是"图标 + 文字"的自然内容尺寸；`min-h-touch-min`（Tailwind 由
`--spacing-touch-min` 生成的常规 `min-height` 工具类，不是热区伪元素）已经让按钮自身的高度真实达到
44px，横向由 `px-16` 内边距 + 图标 + 间距 + 文案天然远超 44px。这与"裸小图标+负 margin/伪元素热区"
的场景不同：这里按钮本身没有实色背景需要担心撑大，`min-height` 直接增大按钮自身的可见（但透明）
盒子是安全的，不会引入任何可见变化，因此本轮迁移没有改动这一处的尺寸实现，只把可见文字与
`aria-label` 都换成新增的 `closeLabel` prop（默认「关闭」）。

**`closeLabel` prop（Track B 收口）**：关闭按钮的文案曾经是写死的字符串常量（可见文字与
`aria-label` 各自硬编码同一个"关闭"）。按 CONVENTIONS.md §5 改成 `closeLabel?: string` prop，
同时驱动这两处，保持两者永远一致（避免"可见文字与无障碍名称不同步"这种反模式）；默认「关闭」，
不传时行为与之前完全一致。

## 决策：每次打开都跳到 `defaultIndex`

`MultiImageViewer` 内部的当前索引只在挂载时读取一次 `props.defaultIndex`
（`useState(props.defaultIndex)`），组件本身在 `visible=false` 期间不会卸载（与 Sheet/Popup 同样
的常驻挂载模式）。第二次打开如果 `defaultIndex` 变了、或者上一次关闭前用户手动滑动过，不会自动
回到调用方这次指定的索引。本组件在 `visible` 变为 `true` 时用 `ref.swipeTo(defaultIndex, true)`
（无动画）显式跳转一次，确保"打开"这个动作总是从 `defaultIndex` 开始。

## 决策：图片的 `alt` 用中文序号

antd-mobile 默认的 `Slide`（`slide.js`）渲染 `<img src={image} alt={image} />`，`alt` 就是图片 URL，
读屏会念出一长串地址。本组件用 `imageRender` 渲染等价的 `<img>`：原样转发 antd 给的 `ref`（antd 用
它计算缩放边界；双指缩放/拖动绑定在外层控制元素 `controlRef` 上，对任何渲染内容同样生效，见
`slide.js`），保留 `draggable={false}`，只把 `alt` 换成「图片 N/M」。Task 13b 最初把这记为"antd 的
限制、改了就会失去缩放"，复审核对 antd 源码后确认这个说法不成立，已更正。

仍然存在的较小限制：`images: string[]` 不携带每张图的说明文字，所以 `alt` 只能是序号而不是图片内容
描述；需要逐张说明时再把数据形状扩展为 `{ src, alt }[]`（YAGNI，目前没有页面需要）。

## 组件状态：draft

图片查看器没有可比对的 ddds 或 Figma 证据（task-13b-report.md 的对照表逐项为「不存在」），视觉沿用 antd-mobile 默认并映射设计变量。按 task-14-rulings.md 裁决 5「没有证据即 draft」保持 draft（与 Pressable 同样不开例外）。交互、键盘（Escape、焦点进出）与示例覆盖均已满足；变成 stable 需要：取得商详「看大图」相关的 Figma 设计上下文并逐项核对。

## 示例

```tsx
import { useState } from 'react'
import { DeviceProvider, ImageViewer } from '@ddmc-ds/ui'

function ProductGallery({ images }: { images: string[] }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  return (
    <DeviceProvider>
      <img src={images[0]} alt="商品主图" onClick={() => setOpen(true)} />
      <ImageViewer visible={open} images={images} defaultIndex={index} onIndexChange={({ index }) => setIndex(index)} onClose={() => setOpen(false)} />
    </DeviceProvider>
  )
}
```

## 常见误用

- 在 `DeviceProvider` 之外单独渲染 `ImageViewer`（浮层会退回挂到 `document.body`，预览裁切场景下
  位置不对，同 Sheet/Dialog）
- 只想横向浏览、不需要放大查看时仍然用 `ImageViewer`（应该用更轻的 `Swiper`）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 只是横向浏览多图/多卡片，不需要放大查看 | `Swiper` |
