import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { homeIndicatorContract } from './home-indicator.contract.js'

export type HomeIndicatorMode = 'light' | 'dark'

export interface HomeIndicatorProps {
  /** light=黑色横条（浅色页面，默认），dark=白色横条（深色页面） */
  mode?: HomeIndicatorMode
  className?: string
}

const markers = componentMarkers(homeIndicatorContract)

/**
 * iOS 底部横条 mockup：所有全屏页面底部都应包含，仅用于设计稿还原/文档站示例，
 * 真实 App 内由系统自动渲染，不要在业务页面里使用。
 */
export function HomeIndicator({ mode = 'light', className }: HomeIndicatorProps) {
  return (
    <div
      {...markers}
      className={['flex w-full items-end justify-center pb-8', className].filter(Boolean).join(' ')}
      style={{ height: vars.layout.safeArea.bottom }}
    >
      <div
        className="h-5 rounded-full"
        style={{ width: vars.homeIndicator.barWidth, background: mode === 'dark' ? vars.homeIndicator.barColorDark : vars.homeIndicator.barColorLight }}
      />
    </div>
  )
}
