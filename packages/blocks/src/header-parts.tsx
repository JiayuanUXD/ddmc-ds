import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { IconName } from '@ddmc-ds/ui'

// 楼层头部共用的零件（优化清单 2.1 的第一步）。
//
// 十几个 `*Header` 楼层各自手写了同一个「44×44 点击区里放一个 24 图标」的按钮：返回、购物车、搜索、分享……
// 这里把它收成一处，渲染出来的 DOM 与之前逐字一致（类名、样式、无障碍名称都不变），所以像素也不变。
// 它不是对外的组件（不进契约、不进 SDK 目录），只供本包的楼层用；要不要把头部整体换成 ui 的 `NavBar`
// 是另一件事（两边的内边距、点击区取法不同，换了会有几个像素的位移），需要设计负责人决定，见优化清单 2.1。

export interface HeaderIconButtonProps {
  /** 无障碍名称，如「返回」「购物车」 */
  label: string
  icon: IconName
  /** primary：深色图标（白底头部）；inverse：反白图标（叠在彩色头图上） */
  tone?: 'primary' | 'inverse'
  /** 没传时渲染成不可交互的元素（P1-R11），不留一个按了没反应的假按钮 */
  onPress?: () => void
  /** 在一行里是否不被挤压（默认是）。有的头部这个按钮后面还跟着会伸缩的内容，原来就没加 shrink-0，这里保持一致 */
  shrink?: boolean
  /** 加 `relative`：按钮里还要用绝对定位叠角标时需要 */
  relative?: boolean
}

export function HeaderIconButton({ label, icon, tone = 'primary', onPress, shrink = true, relative = false }: HeaderIconButtonProps) {
  const className = [relative ? 'relative flex' : 'flex', shrink ? 'shrink-0' : '', 'items-center justify-center text-center cursor-pointer']
    .filter(Boolean)
    .join(' ')
  return (
    <OptionalPressable aria-label={label} onPress={onPress} className={className} style={{ width: vars.size['44'], height: vars.size['44'] }}>
      <Icon name={icon} size={24} className={tone === 'inverse' ? 'icon-inverse' : 'icon-primary'} />
    </OptionalPressable>
  )
}
