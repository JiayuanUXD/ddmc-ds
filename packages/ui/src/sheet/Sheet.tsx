import type { ReactNode } from 'react'
import { useRef } from 'react'
import { Popup } from 'antd-mobile'
import { useEscape } from '../behavior/escape-stack.js'
import { focusableElements, useOverlayFocus } from '../behavior/overlay-focus.js'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { useDeviceContainer, useDeviceScrollLock } from '../device/index.js'
import { useOverlayInPlace } from '../device/overlay-in-place-context.js'
import { OptionalPressable, Pressable } from '../pressable/Pressable.js'
import { sheetMeta } from './sheet.meta.js'
import { useSheetScrollbar } from './use-sheet-scrollbar.js'
import { useSheetMotion } from './use-sheet-motion.js'
import './sheet.css'

export type SheetHeight = 'auto' | 'max85' | 'max70'

/**
 * 额外转发的 data-* 属性：目前唯一的消费方是骨架 `defineTemplate`（`@ddmc-ds/blocks`）的
 * `ctx.markers`——Sheet 内部用 `Popup`/`createPortal` 把内容传送到设备容器，骨架没法像
 * `secondary` 那样直接在自己的根节点上 spread 标记，只能转交给 Sheet 转发到它实际的 portal 根节点
 * （与 Sheet 自己的 `data-ddmc-component`/`data-ddmc-version` 同一个元素）。用模板字面量索引签名
 * 精确限定只接受 `data-*` 键，不放开成任意 props。
 */
export type SheetDataAttributes = { [key: `data-${string}`]: string | undefined }

export interface SheetProps extends SheetDataAttributes {
  /** 是否显示 */
  visible: boolean
  /** 标题，居中展示在头部；不传则头部只保留右上角关闭图标 */
  title?: string
  /** 输入类抽屉的标题说明。 */
  subtitle?: string
  /** 默认沿用标题焦点；输入类抽屉可直接聚焦内容中的输入框。 */
  initialFocus?: 'default' | 'input'
  /** auto=按内容自适应，最小为设备容器高度的 25%、最高 85%（默认）；max85=固定为设备容器高度的 85%，内容区域内部滚动 */
  height?: SheetHeight
  /** 关闭按钮的无障碍名称（CONVENTIONS.md 第 5 节：可覆盖、带默认值），默认「关闭」 */
  closeLabel?: string
  /** 点遮罩、关闭图标、Escape 或下拉达到阈值时触发，由调用方把 visible 置为 false */
  onClose: () => void
  headerContent?: ReactNode
  className?: string
  headerVariant?: 'default' | 'compact'
  leadingLabel?: string
  onLeadingPress?: () => void
  footer?: ReactNode
  children?: ReactNode
}

const markers = componentMarkers(sheetMeta)

/**
 * 半屏面板：封装 antd-mobile `Popup`（`position="bottom"`）。浮层挂载到 `DeviceProvider` 的
 * 「手机框」容器（`useDeviceContainer()`），不是 `document.body`，预览/导出裁切时表现正确。
 * 视觉（标题行高度、圆角、遮罩颜色）按设计稿「半屏面板」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144098）；
 * antd-mobile 的 CSS 变量到设计变量的映射与其余样式覆盖集中写在 `sheet.css`（`.ddmc-sheet` 作用域）。
 *
 * 不使用 `Popup` 自带的 `showCloseButton`（内部用 antd-mobile-icons 渲染，不是本设计系统的 `<Icon>`），
 * 标题栏与关闭图标改为在 `children` 里自行渲染。
 *
 * 焦点管理与 Escape 关闭（Track C，fix-wave.md）：antd-mobile 的 `Popup` 和 `Dialog`/`ImageViewer`
 * 封装的 `Mask` 一样完全没有提供（见 `Dialog.tsx` 文件顶部的自研决策说明同一份证据），此前 Sheet
 * 完全没有这两块——打开时聚焦 `children` 里第一个可聚焦元素（没有则聚焦关闭按钮，与 `Dialog` 对
 * 输入类结构的处理同一个思路）、Tab/Shift+Tab 只在面板（标题栏+内容）内循环、Escape 关闭（浮层栈，
 * 同时开着的更上层浮层优先响应）、关闭后把焦点还给打开前聚焦的元素，全部消费共享的
 * `useOverlayFocus`/`useEscape`（与 Dialog/Menu/ImageViewer 同一份实现）。
 *
 * `panelRef` 包的 `<div className="contents">` 只是焦点陷阱需要的查询边界（一次性覆盖标题栏 + 内容
 * 两个区域），`display: contents` 让它在渲染树里"消失"，不参与 `.ddmc-sheet-body` 的 flex 布局
 * 计算（`ddmc-sheet-header`/`ddmc-sheet-content` 视觉上仍然是它的直接 flex 子项），不改变任何像素。
 *
 * 文档画布的「浮层就地展示」（`device/overlay-in-place.tsx`，设计负责人 2026-10-14）：在那个上下文里只画面板本身——同一个 `Popup`，
 * 不画遮罩（`mask={false}`）、就地渲染（`getContainer={null}`）、不锁 body 的触摸滚动（`disableBodyScroll={false}`），根节点多一个
 * `ddmc-sheet-in-place` 类，`device/overlay-in-place.css`（只随文档画布的 Provider 引入）据此把面板从「贴设备容器底边的绝对定位」改成普通文档流，宽度仍是设备宽、高度上限仍按整屏高算；
 * 焦点、Escape、设备容器的滚动锁都不做。面板（`.ddmc-sheet-body`）的 DOM 与真实面板逐字相同。不在上下文里时 `floating` 就是 `visible`，行为不变。
 */
export function Sheet({ visible, title, subtitle, initialFocus = 'default', height = 'auto', closeLabel = '关闭', onClose, children, footer, headerVariant = 'default', leadingLabel, onLeadingPress, headerContent, className, ...dataAttrs }: SheetProps) {
  const inPlace = useOverlayInPlace()
  // 作为真浮层打开：可见且不在「浮层就地展示」里。焦点、Escape、滚动锁都只在这时生效
  const floating = visible && !inPlace
  const container = useDeviceContainer()
  const panelRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLSpanElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const present = useSheetMotion(visible, inPlace, panelRef, contentRef, container, onClose)
  useSheetScrollbar(contentRef, trackRef, thumbRef, present, container, children)
  // markers 与 data-ddmc-sheet-height 通过展开一个本地变量传入：Popup 的 TS 类型（PopupBaseProps &
  // NativeProps<'--z-index'>）没有声明 data-* 索引签名，直接写成具名 JSX 属性会被 tsc 拒绝；
  // antd-mobile 的 withNativeProps 在运行时按前缀转发 data-*/aria-* 键到根节点，不检查 TS 类型，
  // 展开一个变量（而不是对象字面量）不会触发多余属性检查，两边都满足。
  // dataAttrs（调用方透传的额外 data-* 属性，如骨架的 data-ddmc-template）排在最前面展开，
  // markers/data-ddmc-sheet-height 排在后面——两者都可能出现同名键（如 data-ddmc-version）时，
  // Sheet 自己的组件观测标记必须保留，不能被调用方传入的同名键覆盖。
  const nativeAttrs = { ...dataAttrs, ...markers, 'data-ddmc-sheet-height': height, 'data-ddmc-sheet-header': headerVariant, 'data-ddmc-sheet-motion': inPlace ? 'static' : present ? 'active' : 'hidden' }

  // deps 里必须带 container，原因与 Dialog/Menu/ImageViewer 同一处注释一致：`useDeviceContainer()`
  // 挂载瞬间先回退到 document.body，`DeviceProvider` 的 useLayoutEffect 跑完才切到真实设备容器；
  // Popup 的 `getContainer={() => container}` 在这之后会把整棵内容重新传送到新容器，panelRef/
  // contentRef 指向的节点也跟着换掉——不带 container 的话这个 effect 只在第一次提交后跑一次，
  // 聚焦到的是即将被丢弃的旧节点。
  //
  // retryFrames：antd-mobile 的 Popup 内部 `active` 状态从 `false` 切到 `true` 要经过它自己的
  // useLayoutEffect（`useState(props.visible)` 初值只覆盖"从一开始就是 visible"的场景，从
  // false→true 重新打开时 `active` 落后一帧），`ddmc-sheet-header`/`ddmc-sheet-content` 要等这一帧
  // 过后才真正出现在 DOM 里——与 ImageViewer 等 antd Mask 异步渲染同一类问题（那边是 spring 动画
  // 回调，这里是一次同步的 setState 级联），量级小得多，几帧内必定完成，不需要 ImageViewer 那么大的
  // 重试次数。
  useOverlayFocus({
    visible: floating,
    containerRef: panelRef,
    getInitialFocus: () => {
      if (initialFocus === 'input') return contentRef.current?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled])') ?? null
      // 有标题时先聚焦标题（tabIndex=-1、无焦点环）：WAI-ARIA APG 允许把初始焦点放在浮层顶部的静态
      // 元素上；直接聚焦关闭按钮会在原型截图/导出页面的打开态里留下一圈 :focus-visible 焦点环
      // （修复轮 Track C 之后的主会话修正）。Tab 从标题继续走到关闭按钮与内容里的可聚焦元素。
      if (titleRef.current) return titleRef.current
      const contentFocusables = contentRef.current ? focusableElements(contentRef.current) : []
      // 关闭按钮是 Pressable（普通函数组件，不转发 ref），改按它自己稳定的类名查询，不是给它加 ref
      // ——.ddmc-sheet-close 是本组件自己声明的类（sheet.css），不是查询 antd 的内部结构。
      return contentFocusables[0] ?? panelRef.current?.querySelector<HTMLElement>('.ddmc-sheet-close') ?? null
    },
    retryFrames: 10,
    deps: [container, initialFocus],
  })

  useEscape(floating, onClose)
  // 与 Dialog 一致：有遮罩的浮层打开时请求锁定设备框里模板自己的滚动容器（不只是 document.body）
  useDeviceScrollLock(present && !inPlace)

  // 就地展示只改这几项（见上面组件说明）；不在上下文里时不传，Popup 用自己的默认值（有遮罩、锁 body 的触摸滚动），与原来逐字一样
  const inPlaceProps = inPlace ? { mask: false, disableBodyScroll: false } : {}

  return (
    <Popup
      {...nativeAttrs}
      {...inPlaceProps}
      visible={present}
      position="bottom"
      className={[inPlace ? 'ddmc-sheet ddmc-sheet-in-place' : 'ddmc-sheet', className].filter(Boolean).join(' ')}
      bodyClassName="ddmc-sheet-body flex flex-col overflow-hidden"
      getContainer={inPlace ? null : () => container}
      onMaskClick={onClose}
      showCloseButton={false}
    >
      <div ref={panelRef} className="contents" role="dialog" aria-label={title}>
        <div className={'ddmc-sheet-header' + (subtitle ? ' ddmc-sheet-header-with-subtitle' : '')}>
          {leadingLabel && <OptionalPressable onPress={onLeadingPress} className="ddmc-sheet-leading type-paragraph-12 text-secondary">{leadingLabel}</OptionalPressable>}
          {(title != null || headerContent != null) && (
            <span ref={titleRef} tabIndex={-1} className={(headerVariant === 'compact' ? 'type-header-18' : 'type-header-16') + ' text-primary outline-none'}>
              {headerContent ?? title}
            </span>
          )}
          {subtitle && <p className="type-standard-12 text-tertiary text-center">{subtitle}</p>}
          <Pressable aria-label={closeLabel} onPress={onClose} className="ddmc-sheet-close">
            <Icon name="Sheet Close" size={24} className="icon-tertiary" />
          </Pressable>
        </div>
        <div className="ddmc-sheet-scroll-area">
          <div ref={contentRef} className="ddmc-sheet-content">{children}</div>
          <div ref={trackRef} className="ddmc-sheet-scrollbar" aria-hidden="true" hidden>
            <div ref={thumbRef} className="ddmc-sheet-scrollbar-thumb" />
          </div>
        </div>
        {footer && <div className="shrink-0 bg-card">{footer}</div>}
      </div>
    </Popup>
  )
}
