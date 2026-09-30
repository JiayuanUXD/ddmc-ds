// 外壳图标（方案 §9）：外壳常驻，不能静态引入 @ddmc-ds/ui；这里按需加载 Icon，加载前用同尺寸的
// 占位保持布局不跳。图标都是装饰性的（按钮自己带 aria-label 或文字），整体对读屏隐藏。
// 图标的 chunk 加载失败时什么都不显示（占位留着），不让错误抛到根上卸掉整个页面（最终评审 S14）。
import { lazy, Suspense } from 'react'
import type { IconName } from '@ddmc-ds/ui/icon-names'
import { LoadErrorBoundary } from './LoadErrorBoundary.js'

const LazyIcon = lazy(() => import('./shell-icon-impl.js').then((m) => ({ default: m.Icon })))

export interface ShellIconProps {
  name: IconName
  size: 16 | 24
}

export function ShellIcon({ name, size }: ShellIconProps) {
  return (
    <span className="docs-icon-slot" data-size={size} aria-hidden="true">
      <LoadErrorBoundary>
        <Suspense fallback={null}>
          <LazyIcon name={name} size={size} />
        </Suspense>
      </LoadErrorBoundary>
    </span>
  )
}
