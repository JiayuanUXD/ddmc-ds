// 视觉源：~/App/ddds/src/components/Menu/Menu.tsx（Figma node 10479:16891）。自研组件——Menu 从未
// 出现在总体架构方案 §5.3 的 antd-mobile 封装候选名单里（日期选择/级联选择/选择器/下拉刷新/
// 无限滚动/轮播/图片预览/索引栏/底部弹出层/对话框/Toast），task-10-brief.md/task-10-rulings.md 也
// 都没有给 Menu 指定 `base`，从一开始就按自研组件设计。
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { MENU_ARROW_RIGHT_PX } from '../token-values.js'
import { menuContract } from './menu.contract.js'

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

const markers = componentMarkers(menuContract)

// 顶部偏移（fix round 1，P3-R18）：菜单出现在标题栏正下方 = 安全区高度 + 标题栏高度，两个加数都是
// 已登记的设计变量（layout.safe-area.top、nav-bar.height），用 CSS calc() 相加取代之前单独登记的
// menu.top(86px)——旧的 menu.top 是本组件自己把两个来源加好之后再登记一遍的一个新值，fix round 1
// 之前 rules.md 把它标成「本任务里唯一一个需要推算的取值」，但 nav-bar.height 落地后这里已经不需要
// 推算，也不需要重复登记一个"和两个已知变量加起来的值恰好相等"的组件值，直接引用两个 vars.* 计算，
// 见 Menu/rules.md「决策：顶部偏移」。
const MENU_TOP = `calc(${vars.layout.safeArea.top} + ${vars.navBar.height})`

/** 从 from 按 direction（+1/-1）移动一步，越界回绕；length 为 0 时返回 -1（没有可移动的目标） */
export function wrapIndex(length: number, from: number, direction: 1 | -1): number {
  if (length === 0) return -1
  return ((from + direction) % length + length) % length
}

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
  // ddds Menu.tsx 第 42 行：只有第一项没有分隔线，其余每项顶部都有一条 0.5px 分隔线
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
 * （与 Sheet/Toast/Dialog 一致）。与 `弹窗`/`Dialog` 的关键区别（ddds Menu/rules.md）：深色半透明、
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
 * 三角形，宽高分别是组件值 `menu.arrow-width`(14px)/`menu.arrow-height`(6px)，与 ddds 边框技巧
 * （7px+7px 透明边框拼出 14px 底边、6px 高的三角）视觉等效，见 rules.md「三角技法」。
 */
export function Menu({ visible, items, arrowRight = MENU_ARROW_RIGHT_PX, onSelect, onClose, ariaLabel = '更多操作', className }: MenuProps) {
  const container = useDeviceContainer()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLElement | null>>([])
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const interactive = onSelect != null

  // 打开：记录当前聚焦元素；聚焦第一项（不可交互时聚焦菜单容器本身）。
  // 关闭（visible 变为 false，或组件卸载）：把焦点还给打开前记录的元素。
  //
  // 依赖数组里必须带 container，原因与 Dialog.tsx 同一处注释一致：`useDeviceContainer()` 挂载
  // 瞬间先回退到 `document.body`，`DeviceProvider` 的 `useLayoutEffect` 跑完才切到真实设备容器，
  // 期间 `createPortal` 的目标会变、菜单主体节点也会跟着换掉；不带 container 的话这个 effect
  // 只在第一次提交后跑一次，聚焦到的是即将被丢弃的旧节点。
  useEffect(() => {
    if (!visible) return
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null
    setActiveIndex(0)
    const target = (interactive ? itemRefs.current[0] : null) ?? bodyRef.current
    target?.focus()

    return () => {
      // 宏任务延后，原因同 Dialog.tsx 同一处注释：点击菜单外部（不可聚焦的目标）关闭菜单时，
      // 浏览器对这次点击自己的默认动作会把焦点挪到 document.body，可能晚于这段同步 cleanup、
      // 把刚恢复好的焦点又冲掉；推到下一个宏任务确保这里的 focus() 最后生效。
      const previous = previouslyFocusedRef.current
      if (!previous) return
      window.setTimeout(() => previous.focus(), 0)
    }
  }, [visible, interactive, container])

  // Escape 关闭；点击菜单外部（含三角箭头以外、菜单主体以外的任意区域）关闭——Menu 没有全屏遮罩
  // （ddds Menu/rules.md：「遮罩/关闭逻辑由调用方实现」，本组件改为自己监听），只能靠 document 级
  // 指针事件判断点击目标是否落在菜单容器内。
  useEffect(() => {
    if (!visible) return

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    function handlePointerDown(e: MouseEvent): void {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [visible, onClose])

  if (!visible) return null

  function moveFocus(target: number): void {
    if (target === -1) return
    setActiveIndex(target)
    itemRefs.current[target]?.focus()
  }

  function handleItemKeyDown(e: ReactKeyboardEvent<HTMLElement>, index: number): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveFocus(wrapIndex(items.length, index, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveFocus(wrapIndex(items.length, index, -1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      moveFocus(items.length > 0 ? 0 : -1)
    } else if (e.key === 'End') {
      e.preventDefault()
      moveFocus(items.length > 0 ? items.length - 1 : -1)
    }
  }

  return createPortal(
    <div ref={wrapperRef} className={['absolute right-0 z-dropdown flex flex-col items-end', className].filter(Boolean).join(' ')} style={{ top: MENU_TOP }}>
      {/* 顶部三角箭头，右对齐指向触发按钮（ddds Menu.tsx 第 13-27 行） */}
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
        style={{ backgroundColor: vars.menu.bg, maxWidth: vars.menu.maxWidth }}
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
            itemRef={(el) => {
              itemRefs.current[index] = el
            }}
          />
        ))}
      </div>
    </div>,
    container,
  )
}
