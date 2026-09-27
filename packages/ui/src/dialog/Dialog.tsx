// 视觉源：~/App/ddds/src/components/弹窗/弹窗.tsx（Figma node 3873:17915）。
//
// antd-vs-自研：antd-mobile 的 Dialog（内部是 CenterPopup + Mask）完全没有暴露 aria-modal、
// aria-labelledby/aria-describedby、焦点移入/陷阱/归还、Escape 关闭的任何 props 或扩展点
// （node_modules/antd-mobile/es/components/dialog/dialog.js 只手动转发了 role/aria-label 两个
// 属性给 CenterPopup；center-popup.js/mask.js 全文没有任何 keydown 监听、没有任何 focus() 调用）。
// 要满足 task-10-rulings.md 裁决 3 的 a11y/焦点要求，唯一办法是绕开 antd 的封装边界、直接用
// querySelector 操作它内部未公开的 DOM 结构（.adm-dialog 等实现细节，版本升级可能改变）——这正是
// 总体架构方案 §5.3 退出条件描述的"需要大面积覆盖内部结构"，因此改为自研，对外接口保持声明式
// visible+onClose（与 Sheet/Toast 一致）。退一步走更薄的 CenterPopup+Mask 原语自己拼装也一样：
// 同样的 a11y/焦点缺口在这一层依然成立，还会额外引入 CenterPopup 自带的 useSpring 入场/退场动效
// （ddds 弹窗没有任何动效，本组件也没有）。详细证据、以及为什么 data-ddmc-component 观测标记不算
// 这里的理由之一（fix round 1，P3-R18 更正），见 rules.md「决策：自研而不是封装 antd-mobile」与
// task-10-report.md。
//
// antd 的 Action 模型也不支持三种 tone：dialog-action-button.js 第 18 行硬编码
// `color: action.danger ? 'danger' : 'primary'`，非 danger 的按钮永远是绿色，没有 ddds 的
// secondary（黑色）tone 的公开入口——这一点单独看还能靠 NativeProps 加 className 覆盖，但连同上面
// 的 a11y/焦点缺口一起，足以确认这个组件应该自研。
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { dialogContract } from './dialog.contract.js'

export type DialogActionTone = 'primary' | 'secondary' | 'danger'

export interface DialogAction {
  /** 标识，原样回传给 onAction */
  key: string
  /** 按钮文案 */
  text: string
  /** primary=绿色主操作（默认）、secondary=黑色次要操作、danger=红色破坏性操作 */
  tone?: DialogActionTone
}

export interface DialogProps {
  /** 是否显示 */
  visible: boolean
  /** 标题，居中展示；不传时是反馈类结构（纯文字告知），正文改用强调样式 */
  title?: string
  /** 正文 */
  description?: string
  /**
   * 操作按钮。渲染规则（ddds 弹窗/rules.md「actions 布局」）：
   *   1 个 → 全宽居中；2 个 + !stackActions → 左右平分（竖分割线）；
   *   2 个 + stackActions → 垂直堆叠；3 个以上 → 垂直堆叠
   */
  actions?: DialogAction[]
  /** 强制 2 个按钮垂直堆叠（文案过长场景） */
  stackActions?: boolean
  /** 正文可滚动：超出 dialog.description-max-height 时内部滚动 */
  scrollable?: boolean
  /** 按 Escape，或没有自定义内容（children）时点击遮罩触发；调用方负责把 visible 置为 false */
  onClose: () => void
  /** 点击/键盘激活某个 action 时触发，携带该 action 的 key；是否连带关闭弹窗由调用方决定 */
  onAction?: (payload: { key: string }) => void
  /**
   * 自定义内容（输入类结构的插槽）。ui 的 `Input` 组件在 Task 13 才落地，这之前输入类结构的
   * 示例用原生 `<input>` 组成（只用设计变量样式，标签用可见文案或 aria-label），见
   * dialog.demos.tsx 里的 "Task 13" 注记与 rules.md。
   */
  children?: ReactNode
  className?: string
}

interface ToneStyle {
  textClassName: string
  font: string
}

// primary/danger 用 dialog.button-text-strong（字重·半粗 600，对应 ddds 弹窗.tsx 第 19/21 行
// accentGreen.primary/accentRed.primary 的 fontWeight:600）；secondary 用 dialog.button-text
// （字重·常规 400，对应第 20 行 dark.black90 的 fontWeight:400）。颜色分别复用与 ddds 数值精确相等
// 的语义值：accentGreen.primary(#00B740)=color.brand.default，dark.black90(#1A1A1A)=
// color.text.primary，accentRed.primary(#FF3133)=color.status.error（详细对照见 rules.md）。
const TONE_STYLE: Record<DialogActionTone, ToneStyle> = {
  primary: { textClassName: 'text-brand', font: vars.dialog.buttonTextStrong },
  secondary: { textClassName: 'text-primary', font: vars.dialog.buttonText },
  danger: { textClassName: 'text-status-error', font: vars.dialog.buttonTextStrong },
}

const markers = componentMarkers(dialogContract)

const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** 容器内当前可聚焦的元素，按 DOM 顺序（本组件内没有显式 tabIndex 打乱顺序，与 Tab 顺序一致） */
function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
}

function stopPropagation(e: ReactMouseEvent): void {
  e.stopPropagation()
}

function ActionButton({ action, onAction, fill }: { action: DialogAction; onAction: ((payload: { key: string }) => void) | undefined; fill: boolean }) {
  const tone = action.tone ?? 'primary'
  const style = TONE_STYLE[tone]
  const buttonStyle: CSSProperties = {
    paddingTop: vars.space['12'],
    paddingBottom: vars.space['12'],
    paddingLeft: vars.space['24'],
    paddingRight: vars.space['24'],
    // ddds 每个按钮都有一条自己的顶部分隔线（弹窗.tsx 第 44 行 borderTop: DIVIDER，无论按钮在
    // 哪种布局的哪个位置），border-t 只给出默认宽度，这里覆盖成 ddds 的 0.5px 描边。
    borderTopWidth: vars.size['0-5'],
    font: style.font,
  }
  return (
    <OptionalPressable
      onPress={onAction ? () => onAction({ key: action.key }) : undefined}
      className={['flex items-center justify-center border-t border-subtle bg-transparent text-center', style.textClassName, fill ? 'w-full' : 'min-w-0 flex-1'].join(' ')}
      style={buttonStyle}
    >
      {action.text}
    </OptionalPressable>
  )
}

/**
 * 自研弹窗（对外接口与 antd 封装组件一致：声明式 `visible`+`onClose`，挂载到设备容器）。
 *
 * 遮罩行为决策（task-10-rulings.md 裁决 3）：没有自定义内容（`children`，即非输入类结构）时点击
 * 遮罩触发 `onClose`——ddds 弹窗/rules.md 的反馈类、确认类示例都传了 `onMaskClick`；有自定义内容
 * （输入类结构）时点击遮罩不触发，保护用户已输入但未提交的内容——ddds 弹窗/rules.md 的输入类示例
 * 恰好是唯一没有传 `onMaskClick` 的例子。详细取舍见 rules.md「决策：遮罩点击行为」。
 *
 * 焦点管理（task-10-rulings.md 裁决 3）：打开时，有自定义内容（`children`，即输入类结构）且内容里
 * 有可聚焦元素时聚焦其中第一个（即输入框本身，WAI-ARIA APG 对数据录入对话框的建议）；否则按原规则
 * ——有 action 时聚焦最后一个（布局上的主操作位置），没有 action 时聚焦弹窗容器本身
 * （`tabIndex={-1}`）。Tab/Shift+Tab 只在弹窗内的可聚焦元素间循环（焦点陷阱）；Escape 关闭；关闭后
 * 焦点回到打开前聚焦的元素。全部靠原生 DOM API 实现（antd 完全没有提供这些能力，见文件顶部的自研
 * 决策说明），不依赖任何第三方 focus-trap 库。fix round 1（P3-R18）修正了输入类结构的初始聚焦目标，
 * 之前误聚焦到最后一个 action 按钮（"保存"），见 rules.md「决策：焦点管理」。
 */
export function Dialog({ visible, title, description, actions = [], stackActions = false, scrollable = false, onClose, onAction, children, className }: DialogProps) {
  const container = useDeviceContainer()
  const cardRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const reactId = useId()
  const titleId = `${reactId}-dialog-title`
  const descriptionId = `${reactId}-dialog-description`
  // 提到最前面、先于下面几个 useEffect 计算：是否有自定义内容（输入类结构）决定了打开时聚焦
  // 内容插槽还是最后一个 action 按钮，需要放进焦点管理 effect 的依赖数组，见该 effect 的注释。
  const hasCustomContent = children != null

  // 锁定页面滚动，与 ddds 弹窗.tsx 第 76-81 行行为一致。
  useEffect(() => {
    if (!visible) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [visible])

  // 打开：记录当前聚焦元素；把焦点移入弹窗。
  //   - 有自定义内容（`children`，即输入类结构，`hasCustomContent`）：按 WAI-ARIA APG 对"数据录入
  //     对话框"的建议，聚焦内容插槽（`contentRef`——标题+正文+`children` 所在的容器，不含 action
  //     按钮）里第一个可聚焦元素，即输入框本身，不是"保存"这类 action 按钮；内容插槽里没有任何可
  //     聚焦元素时（`children` 只是纯展示内容，没有可交互控件），退回下面这条通用规则。
  //   - 其余情况（反馈类/确认类结构，或输入类结构里没有可聚焦内容）：有 action 时聚焦最后一个
  //     （布局上的主操作位置），否则聚焦弹窗容器本身。
  // 关闭（visible 变为 false，或组件卸载）：把焦点还给打开前记录的元素。
  //
  // 依赖数组里必须带 container：`useDeviceContainer()` 挂载瞬间会先返回 context 默认值
  // `document.body`（`DeviceProvider` 的真实容器要等它自己的 `useLayoutEffect` 跑完才 setState），
  // 也就是说 Dialog 第一次提交时 `createPortal` 的目标还是 `document.body`，紧接着才会因为
  // container 变化重新提交、把内容挪到真正的设备容器——如果这个 effect 只依赖 `visible`，会在
  // 第一次提交后立刻执行并聚焦到"即将被挪走"的旧节点，等挪到新容器后焦点已经跟丢（表现为
  // document.activeElement 变成 document.body）。带上 container 能保证 container 稳定下来后
  // 这个 effect 会再跑一次，此时 cardRef.current 指向的是最终稳定的节点。带上 hasCustomContent
  // 是常规的 exhaustive-deps 要求（effect 内部读了它）；正常用法里一个 Dialog 实例打开期间不会
  // 从"有 children"切到"没有 children"，不会引入额外的重新聚焦。
  useEffect(() => {
    if (!visible) return
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null

    const card = cardRef.current
    if (card) {
      const contentFocusables = hasCustomContent && contentRef.current ? focusableElements(contentRef.current) : []
      const target = contentFocusables[0] ?? focusableElements(card).at(-1) ?? card
      target.focus()
    }

    return () => {
      // 用 setTimeout 而不是同步调用 focus()：关闭动作常常来自点击一个本身不可聚焦的元素（遮罩
      // div、菜单外部的任意区域）——浏览器对这次点击自己的默认动作是把焦点挪到 document.body
      // （因为点击目标不可聚焦），这个默认动作在同一个事件循环 tick 里、可能晚于 React 同步执行
      // 的这段 cleanup，会把这里刚设置好的焦点又原地冲掉。宏任务把恢复焦点这一步推到浏览器完成
      // 当前点击的默认动作之后，确保这里的 focus() 是最后一个生效的。
      const previous = previouslyFocusedRef.current
      if (!previous) return
      window.setTimeout(() => previous.focus(), 0)
    }
  }, [visible, container, hasCustomContent])

  // Escape 关闭；Tab/Shift+Tab 焦点陷阱：只在弹窗内的可聚焦元素间循环，越过首尾时回绕，不跑到
  // 弹窗外的页面内容上（背景内容对键盘用户而言应该是不可达的，即使没有额外加 inert/aria-hidden）。
  useEffect(() => {
    if (!visible) return

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const card = cardRef.current
      if (!card) return
      const focusables = focusableElements(card)
      if (focusables.length === 0) return
      const first = focusables[0]!
      const last = focusables.at(-1)!
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [visible, onClose])

  if (!visible) return null

  // !!title（而不是 title != null）：与 ddds 弹窗.tsx 第 93 行 hasTitle = !!title 一致，空字符串
  // 也当作"没有标题"处理（避免渲染一个空的、却仍然占用 aria-labelledby 的标题行）。
  const hasTitle = !!title
  const useHorizontal = actions.length === 2 && !stackActions

  function handleMaskClick(): void {
    if (hasCustomContent) return
    onClose()
  }

  function renderActions(): ReactNode {
    if (useHorizontal) {
      const [left, right] = actions as [DialogAction, DialogAction]
      return (
        <div className="flex w-full overflow-hidden">
          <ActionButton action={left} onAction={onAction} fill={false} />
          {/* 竖分割线：高度即 dialog.action-row-height，两侧按钮靠 flex 默认 align-items:stretch
           * 拉伸到同样高度（ddds 弹窗.tsx 第 107/115 行 alignSelf:'stretch'），不是按钮 padding
           * 撑出来的，见 dialog.json 里 action-row-height 的说明。 */}
          <div aria-hidden className="flex items-center justify-center border-t border-subtle" style={{ width: vars.size['1'], borderTopWidth: vars.size['0-5'] }}>
            <div style={{ width: vars.size['1'], height: vars.dialog.actionRowHeight, backgroundColor: vars.color.border.subtle }} />
          </div>
          <ActionButton action={right} onAction={onAction} fill={false} />
        </div>
      )
    }
    return (
      <div className="flex w-full flex-col">
        {actions.map((action) => (
          <ActionButton key={action.key} action={action} onAction={onAction} fill />
        ))}
      </div>
    )
  }

  return createPortal(
    <div
      data-ddmc-dialog-mask
      className="absolute inset-0 z-dialog flex items-center justify-center bg-overlay-mask"
      onClick={handleMaskClick}
    >
      <div
        {...markers}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-describedby={description != null ? descriptionId : undefined}
        tabIndex={-1}
        className={['flex flex-col items-center overflow-hidden rounded-12 bg-card', className].filter(Boolean).join(' ')}
        style={{ width: vars.dialog.width }}
        onClick={stopPropagation}
      >
        <div ref={contentRef} className={['flex w-full flex-col items-center pt-32 px-24', hasCustomContent ? 'gap-16' : 'gap-8'].join(' ')}>
          <div className="flex w-full flex-col items-center gap-8">
            {hasTitle && (
              <p id={titleId} className="type-header-16 text-primary m-0 w-full text-center">
                {title}
              </p>
            )}
            {description != null && (
              <div className={scrollable ? 'w-full overflow-y-auto' : 'w-full'} style={scrollable ? { maxHeight: vars.dialog.descriptionMaxHeight } : undefined}>
                <p
                  id={descriptionId}
                  className={['text-primary m-0 text-center', hasTitle ? 'type-paragraph-16' : ''].filter(Boolean).join(' ')}
                  style={hasTitle ? undefined : { font: vars.dialog.descriptionStrong }}
                >
                  {description}
                </p>
              </div>
            )}
          </div>
          {children}
        </div>
        {actions.length > 0 && renderActions()}
      </div>
    </div>,
    container,
  )
}
