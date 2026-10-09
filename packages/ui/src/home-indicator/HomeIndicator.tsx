import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { homeIndicatorMeta } from './home-indicator.meta.js'

export type HomeIndicatorMode = 'light' | 'dark'

export interface HomeIndicatorProps {
  /**
   * 不传＝跟随页面主题（浅色页面黑条、暗黑模式白条，组件暗黑模式 D3）；light＝固定黑色横条（浅色页面），dark＝固定白色横条（深色页面）。
   * 显式传的是「页面主动指定」，不随主题变（如键盘内置的横条，键盘本身一直是浅色）。
   */
  mode?: HomeIndicatorMode
  className?: string
}

const markers = componentMarkers(homeIndicatorMeta)

/** 横条颜色：显式传 mode 用固定颜色；不传用跟随页面主题的 home-indicator.bar-color（tokens.css 的主题块切换，不读 JS） */
const BAR_COLOR: Record<HomeIndicatorMode | 'auto', string> = {
  light: vars.homeIndicator.barColorLight,
  dark: vars.homeIndicator.barColorDark,
  auto: vars.homeIndicator.barColor,
}

/**
 * iOS 底部横条 mockup：所有全屏页面底部都应包含，仅用于设计稿还原/文档站示例，
 * 真实 App 内由系统自动渲染，不要在业务页面里使用。
 */
export function HomeIndicator({ mode, className }: HomeIndicatorProps) {
  return (
    <div
      {...markers}
      className={['flex w-full items-end justify-center pb-8', className].filter(Boolean).join(' ')}
      style={{ height: vars.layout.safeArea.bottom }}
    >
      <div className="h-5 rounded-full" style={{ width: vars.homeIndicator.barWidth, background: BAR_COLOR[mode ?? 'auto'] }} />
    </div>
  )
}
