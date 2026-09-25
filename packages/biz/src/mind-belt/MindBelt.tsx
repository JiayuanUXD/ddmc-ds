import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { mindBeltContract } from './mind-belt.contract.js'
import bg from './assets/bg.svg'
import logo from './assets/logo.svg'

export interface MindBeltProps {
  /** 右侧心智标签，如 "有机汇" */
  label: string
  onPress?: () => void
  className?: string
}

const markers = componentMarkers(mindBeltContract)

/**
 * 商详首屏信息卡顶部的"品质之爱"心智腰封：紧贴卡片顶边，左侧品牌 logo，右侧心智专区入口（见 rules.md）。
 * 高度固定 52px（`mind-belt.height` 组件值），logo 依赖资源自身的原始尺寸（130×18），不额外定宽高。
 *
 * 右侧标签区用 `OptionalPressable`（不是手写的 `<span role="button" onClick>`）：`onPress` 提供时是
 * 一个原生可聚焦、Enter/Space 可激活的按钮；缺席时是一个视觉相同但不可交互的 `<span>`，不会出现
 * "标了 role=button 但键盘完全够不到"的假控件（P1-R11，见 packages/ui/src/pressable/rules.md）。
 */
export function MindBelt({ label, onPress, className }: MindBeltProps) {
  return (
    <div
      {...markers}
      className={['relative w-full overflow-hidden rounded-t-card', className].filter(Boolean).join(' ')}
      style={{ height: vars.mindBelt.height }}
    >
      <img src={bg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <img src={logo} alt="品质之爱" className="absolute left-9 top-12" />
      <OptionalPressable onPress={onPress} className="absolute right-9 top-14 flex items-center gap-1 text-inverse">
        <span className="type-standard-12">{label}</span>
        <Icon name="Right 2" size={12} />
      </OptionalPressable>
    </div>
  )
}
