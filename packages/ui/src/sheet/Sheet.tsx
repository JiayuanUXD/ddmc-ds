import type { CSSProperties, ReactNode } from 'react'
import { Popup } from 'antd-mobile'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { useDeviceContainer } from '../device/index.js'
import { Pressable } from '../pressable/Pressable.js'
import { spaceToPx, touchTargetExpansion } from '../token-values.js'
import { sheetContract } from './sheet.contract.js'
import './sheet.css'

export type SheetHeight = 'auto' | 'max85'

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
  /** auto=按内容自适应，最高不超过设备容器高度的 85%（默认）；max85=固定为设备容器高度的 85%，内容区域内部滚动 */
  height?: SheetHeight
  /** 点遮罩或点关闭图标时触发，由调用方负责把 visible 置为 false */
  onClose: () => void
  children?: ReactNode
}

const markers = componentMarkers(sheetContract)

// task-14-rulings.md 裁决 3：关闭按钮触控热区扩到 size.touch.min（44px），视觉不变——与 NoticeBar
// 的关闭图标同一套技术（token-values.ts 的 touchTargetExpansion/spaceToPx，见 NoticeBar.tsx）：
// padding 撑大可点击盒，等量负 margin 把参与布局的盒子抵消回原始尺寸，图标本身仍是 16px、位置不变。
// 关闭图标是 `position:absolute; top:var(--space-18); right:var(--space-12)`（sheet.css
// `.ddmc-sheet-close`）：四周对称各扩 14px 的话，右侧会超出 12px 的右边距 2px，超出的部分落在
// `.ddmc-sheet-body` 的 `overflow-hidden` 裁切范围外——与 NoticeBar 处理"热区超出可用空间"同一个
// 思路（task-9-report.md §3），右侧只扩到 12px 右边距为止，缺的 2px 补到左侧（左侧空间充裕，
// 标题居中不会被这点扩展挤到）；上下两侧空间都够（标题栏高 54px，图标已经在其中垂直居中），
// 不需要收缩，保持对称。
const CLOSE_ICON_SIZE = 16
const closeSlop = touchTargetExpansion(CLOSE_ICON_SIZE)
const closeSlopRight = Math.min(closeSlop, spaceToPx('12'))
const closeSlopLeft = 2 * closeSlop - closeSlopRight
const closeHitAreaStyle: CSSProperties = {
  paddingTop: closeSlop,
  paddingBottom: closeSlop,
  marginTop: -closeSlop,
  marginBottom: -closeSlop,
  paddingLeft: closeSlopLeft,
  marginLeft: -closeSlopLeft,
  paddingRight: closeSlopRight,
  marginRight: -closeSlopRight,
}

/**
 * 半屏面板：封装 antd-mobile `Popup`（`position="bottom"`）。浮层挂载到 `DeviceProvider` 的
 * 「手机框」容器（`useDeviceContainer()`），不是 `document.body`，预览/导出裁切时表现正确。
 * 视觉（标题行高度、圆角、遮罩颜色）按 ddds `src/page-engine/templates/半屏面板.tsx`；
 * antd-mobile 的 CSS 变量到设计变量的映射与其余样式覆盖集中写在 `sheet.css`（`.ddmc-sheet` 作用域）。
 *
 * 不使用 `Popup` 自带的 `showCloseButton`（内部用 antd-mobile-icons 渲染，不是本设计系统的 `<Icon>`），
 * 标题栏与关闭图标改为在 `children` 里自行渲染。
 */
export function Sheet({ visible, title, height = 'auto', onClose, children, ...dataAttrs }: SheetProps) {
  const container = useDeviceContainer()
  // markers 与 data-ddmc-sheet-height 通过展开一个本地变量传入：Popup 的 TS 类型（PopupBaseProps &
  // NativeProps<'--z-index'>）没有声明 data-* 索引签名，直接写成具名 JSX 属性会被 tsc 拒绝；
  // antd-mobile 的 withNativeProps 在运行时按前缀转发 data-*/aria-* 键到根节点，不检查 TS 类型，
  // 展开一个变量（而不是对象字面量）不会触发多余属性检查，两边都满足。
  // dataAttrs（调用方透传的额外 data-* 属性，如骨架的 data-ddmc-template）排在最前面展开，
  // markers/data-ddmc-sheet-height 排在后面——两者都可能出现同名键（如 data-ddmc-version）时，
  // Sheet 自己的组件观测标记必须保留，不能被调用方传入的同名键覆盖。
  const nativeAttrs = { ...dataAttrs, ...markers, 'data-ddmc-sheet-height': height }

  return (
    <Popup
      {...nativeAttrs}
      visible={visible}
      position="bottom"
      className="ddmc-sheet"
      bodyClassName="ddmc-sheet-body flex flex-col overflow-hidden rounded-t-card"
      getContainer={() => container}
      onMaskClick={onClose}
      showCloseButton={false}
    >
      <div className="ddmc-sheet-header">
        {title != null && <span className="type-header-16 text-primary">{title}</span>}
        <Pressable aria-label="关闭" onPress={onClose} className="ddmc-sheet-close" style={closeHitAreaStyle}>
          <Icon name="Close" size={16} className="icon-tertiary" />
        </Pressable>
      </div>
      <div className="ddmc-sheet-content">{children}</div>
    </Popup>
  )
}
