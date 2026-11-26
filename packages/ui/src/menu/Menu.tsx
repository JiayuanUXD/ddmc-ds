// 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 10479:16891。自研组件——Menu 从未
// 出现在总体架构方案 §5.3 的 antd-mobile 封装候选名单里（日期选择/级联选择/选择器/下拉刷新/
// 无限滚动/轮播/图片预览/索引栏/底部弹出层/对话框/Toast），task-10-brief.md/task-10-rulings.md 也
// 都没有给 Menu 指定 `base`，从一开始就按自研组件设计。
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { useEscape } from '../behavior/escape-stack.js'
import { useOverlayFocus } from '../behavior/overlay-focus.js'
import { useRovingFocus } from '../behavior/roving-focus.js'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { useOverlayInPlace } from '../device/overlay-in-place-context.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { MENU_ARROW_RIGHT_PX } from '../token-values.js'
import { menuMeta } from './menu.meta.js'

export interface MenuItemData {
  /** 标识，原样回传给 onSelect */
  key: string
  /** 文案 */
  label: string
  /** 16px 图标 */
  icon?: IconName
}

export interface MenuProps {
  /** 是否显示 */
  visible: boolean
  /** 菜单项列表 */
  items: MenuItemData[]
  /** 箭头距菜单右边的像素偏移，用于对齐页面上实际的触发按钮位置；默认 18px（组件值 menu.arrow-right） */
  arrowRight?: number
  /** 点击/键盘激活某个菜单项时触发，携带该项的 key；是否连带关闭菜单由调用方决定 */
  onSelect?: (payload: { key: string }) => void
  /** 按 Escape 或点击菜单外部时触发；调用方负责把 visible 置为 false */
  onClose: () => void
  /** 菜单容器（role="menu"）的无障碍名称；默认"更多操作"（CONVENTIONS.md §5），可覆盖 */
  ariaLabel?: string
  className?: string
}

const markers = componentMarkers(menuMeta)

// 顶部偏移（fix round 1，P3-R18）：菜单出现在标题栏正下方 = 安全区高度 + 标题栏高度，两个加数都是
// 已登记的设计变量（layout.safe-area.top、nav-bar.height），用 CSS calc() 相加取代之前单独登记的
// menu.top(86px)——旧的 menu.top 是本组件自己把两个来源加好之后再登记一遍的一个新值，fix round 1
// 之前 rules.md 把它标成「本任务里唯一一个需要推算的取值」，但 nav-bar.height 落地后这里已经不需要
// 推算，也不需要重复登记一个"和两个已知变量加起来的值恰好相等"的组件值，直接引用两个 vars.* 计算，
// 见 Menu/rules.md「决策：顶部偏移」。
const MENU_TOP = `calc(${vars.layout.safeArea.top} + ${vars.navBar.height})`

/** Track C（fix-wave.md）：与 tabs/Tabs.js、tab-bar/TabBar.js、select-button/SelectButton.js 共用
 * 同一份实现（`behavior/roving-focus.ts`）。这个重新导出只是公开桶（index.ts）之外的深路径兼容——
 * `menu/index.ts` 不再重新导出它（避免与 `src/index.ts` 的 `export * from './behavior/index.js'`
 * 撞出 TS2308），单测改从这里（`menu/Menu.js`）或直接从 `behavior/roving-focus.js` 导入都可以。 */
export { wrapIndex } from '../behavior/roving-focus.js'

function MenuItemRow({
  item,
  index,
  tabIndex,
  interactive,
  onSelect,
  onKeyDown,
  itemRef,
}: {
  item: MenuItemData
  index: number
  tabIndex: number
  interactive: boolean
  onSelect: (payload: { key: string }) => void
  onKeyDown: (e: ReactKeyboardEvent<HTMLElement>, index: number) => void
  itemRef: (el: HTMLElement | null) => void
}) {
  // 设计稿：只有第一项没有分隔线，其余每项顶部都有一条 0.5px 分隔线
  // （DIVIDER=rgba(255,255,255,0.2)，登记为组件值 menu.divider，语义色板没有匹配的 20% 白）。
  const dividerStyle: CSSProperties | undefined = index > 0 ? { borderTopWidth: vars.size['0-5'], borderTopColor: vars.menu.divider } : undefined
  const className = ['flex w-full items-center gap-6 px-12 py-12 text-left', index > 0 ? 'border-t' : ''].filter(Boolean).join(' ')
  const content = (
    <>
      {item.icon != null && <Icon name={item.icon} size={16} className="icon-inverse shrink-0" />}
      <span className="type-standard-14 text-inverse whitespace-nowrap">{item.label}</span>
    </>
  )

  // P1-R11：没有 onSelect（Menu 整体没有传选中回调）时渲染不可交互的 <span>——不聚焦、没有
  // role="menuitem"（不是一个操作不了的假控件），视觉与文案照常展示，与 Button/OptionalPressable
  // 的既有约定一致。
  if (!interactive) {
    return (
      <span className={className} style={dividerStyle}>
        {content}
      </span>
    )
  }

  return (
    <button
      ref={itemRef}
      type="button"
      role="menuitem"
      tabIndex={tabIndex}
      onClick={() => onSelect({ key: item.key })}
      onKeyDown={(e) => onKeyDown(e, index)}
      className={['bg-transparent', className].join(' ')}
      style={dividerStyle}
    >
      {content}
    </button>
  )
}

/**
 * 自研组件：标题栏右上角"更多"按钮触发的弹出操作菜单。声明式 `visible`+`onClose`，挂载到设备容器
 * （与 Sheet/Toast/Dialog 一致）。与 `弹窗`/`Dialog` 的关键区别：深色半透明、
 * 无全屏遮罩、不锁定页面滚动。
 *
 * 语义与键盘（task-10-rulings.md 裁决 5）：`role="menu"` 包一组 `role="menuitem"`，roving
 * tabindex（只有当前激活项在 Tab 顺序里，与 SelectButton 的 radiogroup 模式同一套约定，见
 * select-button/SelectButton.tsx）。打开时聚焦第一项（没有任何一项可交互时聚焦菜单容器本身，
 * `tabIndex={-1}`，与 Dialog"没有 action 时聚焦容器"同一套防御性兜底）。ArrowUp/ArrowDown 移动
 * 焦点并越界回绕，Home/End 跳到首/尾项，Enter/Space 由原生 `<button>` 自带行为触发（不需要手动
 * 分支处理，同 SelectButton 的理由）。Escape 与点击菜单外部都关闭菜单，且把焦点还给打开前聚焦的
 * 元素（实践中就是触发这个菜单的"更多"按钮）。
 *
 * 三角箭头（task-10-rulings.md 裁决 5：不用 CSS 边框技巧的写死数值）：用 `clip-path` 画一个真正的
 * 三角形，宽高分别是组件值 `menu.arrow-width`(14px)/`menu.arrow-height`(6px)，与边框技巧
 * （7px+7px 透明边框拼出 14px 底边、6px 高的三角）视觉等效，见 rules.md「三角技法」。
 *
 * 文档画布的「浮层就地展示」（`device/overlay-in-place.tsx`，设计负责人 2026-10-14）：在那个上下文里三角箭头与菜单卡片就地渲染（不 portal），
 * 不贴着标题栏右上角绝对定位，而是按自己的大小放在画布中间（主会话裁定）；焦点、Escape、点外部关闭都不做。箭头与卡片的 DOM 与真实菜单逐字相同。
 * 不在上下文里时 `floating` 就是 `visible`，行为不变。
 */
export function Menu({ visible, items, arrowRight = MENU_ARROW_RIGHT_PX, onSelect, onClose, ariaLabel = '更多操作', className }: MenuProps) {
  const inPlace = useOverlayInPlace()
  // 作为真浮层打开：可见且不在「浮层就地展示」里。焦点、Escape、点外部关闭都只在这时生效
  const floating = visible && !inPlace
  const container = useDeviceContainer()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const interactive = onSelect != null
  // Track C：roving tabindex 的索引计算/DOM 焦点移动、浮层打开时移入+Tab 陷阱+关闭归还焦点、
  // Escape 栈式关闭，三者分别交给 useRovingFocus/useOverlayFocus/useEscape（与 Dialog/ImageViewer/
  // Sheet 共用同一份实现）。
  const { itemRef, getItem, handleKeyDown: rovingKeyDown } = useRovingFocus<HTMLElement>({ length: items.length, orientation: 'vertical' })

  // 每次打开都从第一项开始（与旧实现一致）；焦点移入哪个节点由下面的 useOverlayFocus 决定。
  useEffect(() => {
    if (visible) setActiveIndex(0)
  }, [visible])

  // 打开时移入（可交互聚焦第一项，否则聚焦菜单容器本身，tabIndex={-1}，与 Dialog"没有 action 时
  // 聚焦容器"同一套防御性兜底）、Tab/Shift+Tab 只在菜单主体（bodyRef）内循环、关闭时把焦点还给打开
  // 前聚焦的元素。依赖数组里必须带 container，原因见 Dialog.tsx 同一处注释：`useDeviceContainer()`
  // 挂载瞬间先回退到 `document.body`，`DeviceProvider` 的 `useLayoutEffect` 跑完才切到真实设备容器，
  // 期间 `createPortal` 的目标会变、菜单主体节点也会跟着换掉；不带 container 的话只在第一次提交后
  // 聚焦一次，聚焦到的是即将被丢弃的旧节点。
  useOverlayFocus({
    visible: floating,
    containerRef: bodyRef,
    getInitialFocus: () => (interactive ? getItem(0) : null) ?? bodyRef.current,
    deps: [interactive, container],
  })

  // Escape 关闭：只有当前最上层可见浮层才响应（浮层栈，见 escape-stack.ts）。
  useEscape(floating, onClose)

  // 点击菜单外部（含三角箭头以外、菜单主体以外的任意区域）关闭——Menu 没有全屏遮罩（关闭逻辑
  // 不交给调用方，本组件自己监听），只能靠 document 级指针事件
  // 判断点击目标是否落在菜单容器内。用 pointerdown 而不是 mousedown（Track C）：触屏/笔/鼠标统一
  // 走同一个事件，比只覆盖鼠标的 mousedown 更完整。
  useEffect(() => {
    if (!floating) return

    function handlePointerDown(e: PointerEvent): void {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) onClose()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [floating, onClose])

  if (!visible) return null

  function handleItemKeyDown(e: ReactKeyboardEvent<HTMLElement>, index: number): void {
    const target = rovingKeyDown(e, index)
    if (target === undefined) return
    setActiveIndex(target)
  }

  // 三角箭头 + 菜单主体：真实菜单与「浮层就地展示」用同一份
  const panel = (
    <>
      {/* 顶部三角箭头，右对齐指向触发按钮 */}
      <div className="flex w-full justify-end" style={{ paddingRight: arrowRight }}>
        <div aria-hidden style={{ width: vars.menu.arrowWidth, height: vars.menu.arrowHeight, backgroundColor: vars.menu.bg, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
      </div>

      {/* 菜单主体 */}
      <div
        {...markers}
        ref={bodyRef}
        role="menu"
        aria-label={ariaLabel}
        tabIndex={-1}
        className="flex flex-col overflow-hidden rounded-12"
        style={{ backgroundColor: vars.menu.bg, maxWidth: vars.menu.maxWidth, minWidth:vars.menu.minWidth }}
      >
        {items.map((item, index) => (
          <MenuItemRow
            key={item.key}
            item={item}
            index={index}
            tabIndex={index === activeIndex ? 0 : -1}
            interactive={interactive}
            onSelect={onSelect ?? (() => {})}
            onKeyDown={handleItemKeyDown}
            itemRef={itemRef(index)}
          />
        ))}
      </div>
    </>
  )

  // 文档画布：箭头与卡片就地画、按自己的大小水平居中（外面一层居中的布局盒子），这一层去掉贴标题栏右上角的绝对定位
  if (inPlace) {
    return (
      <div className="flex items-center justify-center">
        <div ref={wrapperRef} className={['flex flex-col items-end', className].filter(Boolean).join(' ')}>
          {panel}
        </div>
      </div>
    )
  }

  return createPortal(
    <div ref={wrapperRef} className={['absolute right-0 z-dropdown flex flex-col items-end', className].filter(Boolean).join(' ')} style={{ top: MENU_TOP }}>
      {panel}
    </div>,
    container,
  )
}
