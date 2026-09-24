import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { values } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { squirclePath } from './squircle-path.js'
import { squircleContract } from './squircle.contract.js'

/** values.radius 里的阶梯名/用途名，"smoothing" 不是圆角取值，排除在外 */
export type RadiusToken = Exclude<keyof typeof values.radius, 'smoothing'>

export interface SquircleProps {
  /** 圆角：values.radius 中的阶梯名（如 "12"）或用途名（如 "card"、"full"） */
  radius: RadiusToken
  /** 平滑度 0~1，默认取 values.radius.smoothing */
  smoothing?: number
  className?: string
  children?: ReactNode
}

// SSR 时 useLayoutEffect 不会真的执行，但会打印警告；服务端渲染时退化为 useEffect（同样不执行），避免噪音
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const markers = componentMarkers(squircleContract)

function radiusToPx(token: RadiusToken): number {
  return Number.parseFloat(values.radius[token])
}

/**
 * 平滑圆角容器：用 CSS `clip-path: path(...)` 按自身渲染尺寸裁切子内容（决策见 rules.md）。
 * 尺寸不是 prop，而是渲染后用 ResizeObserver 测量——服务端渲染或首次测量完成前，
 * 没有尺寸可用，这时退化为不裁切（普通矩形），并标 `data-squircle-pending` 供调用方感知。
 */
export function Squircle({ radius, smoothing, className, children }: SquircleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined

    // ResizeObserver 在 observe() 后会立即触发一次回调（当前尺寸），不需要另外手动测量一次；
    // 用 contentRect（亚像素精度）而不是 clientWidth/Height，避免多一次同步布局读取
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const pending = size === null
  const style: CSSProperties = {}
  if (!pending) {
    const smoothingValue = smoothing ?? values.radius.smoothing
    const d = squirclePath(size.width, size.height, radiusToPx(radius), smoothingValue)
    style.clipPath = `path("${d}")`
  }

  return (
    <div
      ref={ref}
      {...markers}
      data-squircle-pending={pending ? '' : undefined}
      className={className}
      style={style}
    >
      {children}
    </div>
  )
}
