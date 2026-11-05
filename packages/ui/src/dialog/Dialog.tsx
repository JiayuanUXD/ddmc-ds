// 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915。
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
// （本组件不做任何动效）。详细证据、以及为什么 data-ddmc-component 观测标记不算
// 这里的理由之一（fix round 1，P3-R18 更正），见 rules.md「决策：自研而不是封装 antd-mobile」与
// task-10-report.md。
//
// antd 的 Action 模型也不支持三种 tone：dialog-action-button.js 第 18 行硬编码
// `color: action.danger ? 'danger' : 'primary'`，非 danger 的按钮永远是绿色，没有设计稿的
// secondary（黑色）tone 的公开入口——这一点单独看还能靠 NativeProps 加 className 覆盖，但连同上面
// 的 a11y/焦点缺口一起，足以确认这个组件应该自研。
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { useEscape } from '../behavior/escape-stack.js'
import { focusableElements, useOverlayFocus } from '../behavior/overlay-focus.js'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer, useDeviceScrollLock } from '../device/index.js'
import { useOverlayInPlace } from '../device/overlay-in-place-context.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { dialogMeta } from './dialog.meta.js'

export type DialogActionTone = 'primary' | 'secondary' | 'danger'

export interface DialogAction {
  /** 标识，原样回传给 onSelect */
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
   * 操作按钮。渲染规则（见 rules.md「actions 布局」）：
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
  /** 点击/键盘激活某个 action 时触发，携带该 action 的 key；是否连带关闭弹窗由调用方决定
   * （CONVENTIONS.md §2：原名 onAction，actions 是一组条目，统一按"从一组条目里选中"命名为 onSelect） */
  onSelect?: (payload: { key: string }) => void
  /** 自定义内容（输入类结构的插槽），如 ui 的 `Input`/`TextArea`；见 dialog.demos.tsx 的 `input` 示例与 rules.md。 */
  children?: ReactNode
  className?: string
}

interface ToneStyle {
  textClassName: string
  font: string
}

// primary/danger 用 dialog.button-text-strong（字重·半粗 600，对应设计稿
// accentGreen.primary/accentRed.primary 两种按钮，Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915）；secondary 用 dialog.button-text
// （字重·常规 400，dark.black90）。颜色分别复用与设计稿数值精确相等
// 的语义值：accentGreen.primary(#00B740)=color.brand.default，dark.black90(#1A1A1A)=
// color.text.primary，accentRed.primary(#FF3133)=color.status.error（详细对照见 rules.md）。
const TONE_STYLE: Record<DialogActionTone, ToneStyle> = {
  primary: { textClassName: 'text-brand', font: vars.dialog.buttonTextStrong },
  secondary: { textClassName: 'text-primary', font: vars.dialog.buttonText },
  danger: { textClassName: 'text-status-error', font: vars.dialog.buttonTextStrong },
}

const markers = componentMarkers(dialogMeta)

function stopPropagation(e: ReactMouseEvent): void {
  e.stopPropagation()
}

function ActionButton({ action, onSelect, fill }: { action: DialogAction; onSelect: ((payload: { key: string }) => void) | undefined; fill: boolean }) {
  const tone = action.tone ?? 'primary'
  const style = TONE_STYLE[tone]
  const buttonStyle: CSSProperties = {
    paddingTop: vars.space['12'],
    paddingBottom: vars.space['12'],
    paddingLeft: vars.space['24'],
    paddingRight: vars.space['24'],
    // 设计稿每个按钮都有一条自己的顶部分隔线（无论按钮在
    // 哪种布局的哪个位置），border-t 只给出默认宽度，这里覆盖成设计稿的 0.5px 描边。
    borderTopWidth: vars.size['0-5'],
    font: style.font,
  }
  return (
    <OptionalPressable
      onPress={onSelect ? () => onSelect({ key: action.key }) : undefined}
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
 * 遮罩触发 `onClose`——反馈类、确认类的用法示例都允许点遮罩关闭；有自定义内容
 * （输入类结构）时点击遮罩不触发，保护用户已输入但未提交的内容——输入类的用法示例
 * 恰好是唯一没有传 `onMaskClick` 的例子。详细取舍见 rules.md「决策：遮罩点击行为」。
 *
 * 焦点管理（task-10-rulings.md 裁决 3）：打开时，有自定义内容（`children`，即输入类结构）且内容里
 * 有可聚焦元素时聚焦其中第一个（即输入框本身，WAI-ARIA APG 对数据录入对话框的建议）；否则按原规则
 * ——有 action 时聚焦最后一个（布局上的主操作位置），没有 action 时聚焦弹窗容器本身
 * （`tabIndex={-1}`）。Tab/Shift+Tab 只在弹窗内的可聚焦元素间循环（焦点陷阱）；Escape 关闭（浮层栈，
 * 同时开着的更上层浮层优先响应）；关闭后焦点回到打开前聚焦的元素。焦点移入/陷阱/归还交给
 * `useOverlayFocus`，Escape 交给 `useEscape`（Track C，与 Menu/ImageViewer/Sheet 共用同一份实现，
 * 见 `behavior/overlay-focus.ts`/`behavior/escape-stack.ts`），antd 完全没有提供这些能力（见文件
 * 顶部的自研决策说明），两个 hook 内部都不依赖任何第三方 focus-trap 库。fix round 1（P3-R18）
 * 修正了输入类结构的初始聚焦目标，之前误聚焦到最后一个 action 按钮（"保存"），见 rules.md
 * 「决策：焦点管理」。
 *
 * 文档画布的「浮层就地展示」（`device/overlay-in-place.tsx`，设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」）：
 * 在那个上下文里卡片就地渲染（不 portal、不画遮罩），上面这些真浮层的行为（锁滚动、焦点移入/陷阱/归还、Escape）都不做；卡片本身与真实弹窗完全相同。
 * 不在上下文里时 `floating` 就是 `visible`，行为不变。
 */
export function Dialog({ visible, title, description, actions = [], stackActions = false, scrollable = false, onClose, onSelect, children, className }: DialogProps) {
  const inPlace = useOverlayInPlace()
  // 作为真浮层打开：可见且不在「浮层就地展示」里。锁滚动、焦点、Escape 都只在这时生效
  const floating = visible && !inPlace
  const container = useDeviceContainer()
  const cardRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const reactId = useId()
  const titleId = `${reactId}-dialog-title`
  const descriptionId = `${reactId}-dialog-description`
  // 是否有自定义内容（输入类结构）决定了打开时聚焦内容插槽还是最后一个 action 按钮，见下面
  // useOverlayFocus 的 getInitialFocus。
  const hasCustomContent = children != null

  // 锁定页面滚动：真实页面（没有 DeviceProvider 包裹）里锁 document.body；额外请求设备容器的滚动锁定信号（Track C）——预览/测试的"手机框"内，
  // `document.body` 之外还有页面模板自己的 `.overflow-y-auto` 内容区是一个独立滚动上下文，body 锁
  // 不到它，`useDeviceScrollLock` 让消费这个信号的模板自己决定怎么把 overflow 切成 hidden（见
  // device/DeviceProvider.tsx、templates/secondary/index.tsx）。两者同时生效，互不冲突。
  useEffect(() => {
    if (!floating) return
    const body = document.body
    const prev = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    }
    const scrollY = window.scrollY

    body.style.overflow = 'hidden'
    // iOS Safari 的橡皮筋滚动（P3-R18，阶段 4–5 修复波 Track 5.6）：只把 `overflow` 切成 hidden
    // 挡不住 iOS 上的整页回弹与穿透，必须把 body 变成 fixed 并用负 top 补回原来的滚动偏移，
    // 关闭时再还原并把滚动位置放回去（否则整页会跳到顶部）。
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.width = '100%'

    return () => {
      body.style.overflow = prev.overflow
      body.style.position = prev.position
      body.style.top = prev.top
      body.style.width = prev.width
      window.scrollTo(0, scrollY)
    }
  }, [floating])
  useDeviceScrollLock(floating)

  // 打开：记录当前聚焦元素；把焦点移入弹窗。
  //   - 有自定义内容（`children`，即输入类结构，`hasCustomContent`）：按 WAI-ARIA APG 对"数据录入
  //     对话框"的建议，聚焦内容插槽（`contentRef`——标题+正文+`children` 所在的容器，不含 action
  //     按钮）里第一个可聚焦元素，即输入框本身，不是"保存"这类 action 按钮；内容插槽里没有任何可
  //     聚焦元素时（`children` 只是纯展示内容，没有可交互控件），退回下面这条通用规则。
  //   - 其余情况（反馈类/确认类结构，或输入类结构里没有可聚焦内容）：有 action 时聚焦最后一个
  //     （布局上的主操作位置），否则聚焦弹窗容器本身。
  // Tab/Shift+Tab 焦点陷阱只在 cardRef 内的可聚焦元素间循环；关闭（visible 变为 false，或组件卸载）
  // 时把焦点还给打开前记录的元素。三者都由 useOverlayFocus 提供（Track C）。
  //
  // deps 里必须带 container：`useDeviceContainer()` 挂载瞬间会先返回 context 默认值
  // `document.body`（`DeviceProvider` 的真实容器要等它自己的 `useLayoutEffect` 跑完才 setState），
  // 也就是说 Dialog 第一次提交时 `createPortal` 的目标还是 `document.body`，紧接着才会因为
  // container 变化重新提交、把内容挪到真正的设备容器——如果不带 container，会在第一次提交后立刻
  // 聚焦到"即将被挪走"的旧节点，等挪到新容器后焦点已经跟丢。带上 container 能保证它稳定下来后
  // 重新聚焦一次，此时 cardRef.current 指向的是最终稳定的节点。
  useOverlayFocus({
    visible: floating,
    containerRef: cardRef,
    getInitialFocus: () => {
      const card = cardRef.current
      if (!card) return null
      const contentFocusables = hasCustomContent && contentRef.current ? focusableElements(contentRef.current) : []
      return contentFocusables[0] ?? focusableElements(card).at(-1) ?? card
    },
    deps: [container, hasCustomContent],
  })

  // Escape 关闭：只有当前最上层可见浮层才响应（浮层栈，见 escape-stack.ts）。
  useEscape(floating, onClose)

  if (!visible) return null

  // !!title（而不是 title != null）：空标题与没有标题同样处理，空字符串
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
          <ActionButton action={left} onSelect={onSelect} fill={false} />
          {/* 竖分割线：高度即 dialog.action-row-height，两侧按钮靠 flex 默认 align-items:stretch
           * 拉伸到同样高度，不是按钮 padding
           * 撑出来的，见 dialog.json 里 action-row-height 的说明。 */}
          <div aria-hidden className="flex items-center justify-center border-t border-subtle" style={{ width: vars.size['1'], borderTopWidth: vars.size['0-5'] }}>
            <div style={{ width: vars.size['1'], height: vars.dialog.actionRowHeight, backgroundColor: vars.color.border.subtle }} />
          </div>
          <ActionButton action={right} onSelect={onSelect} fill={false} />
        </div>
      )
    }
    return (
      <div className="flex w-full flex-col">
        {actions.map((action) => (
          <ActionButton key={action.key} action={action} onSelect={onSelect} fill />
        ))}
      </div>
    )
  }

  // 卡片：真实弹窗与「浮层就地展示」用同一份（结构、样式、观测标记、role 等完全相同）。
  // 文字区上下留白都是 32（py-32，space.32）：Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915 每个变体的文字区上内边距 32，文字区与按钮行之间是卡片自动布局的
  // 间距 32；原来只写了上面的 32，文字贴着按钮行上边线、整体偏上（设计负责人 2026-10-14「弹窗标题看上去没有垂直居中」）。写成文字区的下内边距而不是
  // 卡片的子项间距：有按钮时两者一样，没有按钮时（Figma 没有这个变体）文字到卡片下沿也是 32，上下仍相等。见 rules.md「决策：文字区上下留白」。
  const card = (
    <div
      {...markers}
      ref={cardRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={hasTitle ? titleId : undefined}
      aria-describedby={description != null ? descriptionId : undefined}
      tabIndex={-1}
      className={['flex flex-col items-center overflow-hidden bg-card', className].filter(Boolean).join(' ')}
      style={{ width: vars.dialog.width, borderRadius: vars.dialog.radius }}
      onClick={stopPropagation}
    >
      <div ref={contentRef} className={['flex w-full flex-col items-center py-32 px-24', hasCustomContent ? 'gap-16' : 'gap-8'].join(' ')}>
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
  )

  // 文档画布：卡片就地画在 Dialog 自己所在的位置，外面只有一层水平、竖直居中的布局盒子（取代遮罩的位置与居中方式，没有底色、不铺满、不响应点击）
  if (inPlace) return <div className="flex items-center justify-center">{card}</div>

  return createPortal(
    <div
      data-ddmc-dialog-mask
      className="absolute inset-0 z-dialog flex items-center justify-center bg-overlay-mask"
      onClick={handleMaskClick}
    >
      {card}
    </div>,
    container,
  )
}
