import type { ReactNode } from 'react'
import { Popup } from 'antd-mobile'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { useDeviceContainer } from '../device/index.js'
import { Pressable } from '../pressable/Pressable.js'
import { sheetContract } from './sheet.contract.js'
import './sheet.css'

export type SheetHeight = 'auto' | 'max85'

export interface SheetProps {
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

/**
 * 半屏面板：封装 antd-mobile `Popup`（`position="bottom"`）。浮层挂载到 `DeviceProvider` 的
 * 「手机框」容器（`useDeviceContainer()`），不是 `document.body`，预览/导出裁切时表现正确。
 * 视觉（标题行高度、圆角、遮罩颜色）按 ddds `src/page-engine/templates/半屏面板.tsx`；
 * antd-mobile 的 CSS 变量到设计变量的映射与其余样式覆盖集中写在 `sheet.css`（`.ddmc-sheet` 作用域）。
 *
 * 不使用 `Popup` 自带的 `showCloseButton`（内部用 antd-mobile-icons 渲染，不是本设计系统的 `<Icon>`），
 * 标题栏与关闭图标改为在 `children` 里自行渲染。
 */
export function Sheet({ visible, title, height = 'auto', onClose, children }: SheetProps) {
  const container = useDeviceContainer()
  // markers 与 data-ddmc-sheet-height 通过展开一个本地变量传入：Popup 的 TS 类型（PopupBaseProps &
  // NativeProps<'--z-index'>）没有声明 data-* 索引签名，直接写成具名 JSX 属性会被 tsc 拒绝；
  // antd-mobile 的 withNativeProps 在运行时按前缀转发 data-*/aria-* 键到根节点，不检查 TS 类型，
  // 展开一个变量（而不是对象字面量）不会触发多余属性检查，两边都满足。
  const nativeAttrs = { ...markers, 'data-ddmc-sheet-height': height }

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
        <Pressable aria-label="关闭" onPress={onClose} className="ddmc-sheet-close">
          <Icon name="Close" size={16} className="icon-tertiary" />
        </Pressable>
      </div>
      <div className="ddmc-sheet-content">{children}</div>
    </Popup>
  )
}
