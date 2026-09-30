import type { CSSProperties } from 'react'
import { values } from '@ddmc-ds/tokens'
import { expect } from 'vitest'

/**
 * 触控热区探针共用工具（Track B：fix-wave.md「Track B」第 5 条）。用
 * `document.elementFromPoint` 在期望的命中盒边缘取样，取代对 `getBoundingClientRect()` 的直接断言
 * ——纯 CSS 伪元素热区机制（`packages/ui/src/styles.css` 的 `hit-area-*` 工具类）不会撑大宿主元素
 * 自身的 border box，`getBoundingClientRect()` 量出来的仍然是宿主的可见尺寸，量不出探出去的
 * 伪元素热区；`elementFromPoint` 才是浏览器真正用来做命中测试（含伪元素撑出来的范围）的机制，
 * 与用户实际点击时的行为一致。
 */

/** 读取实际生效的 `--size-touch-min`（不在测试里重复写死 44——即使以后这个 token 数值调整，
 * 探针测试验证的仍然是"真的达到当前生效的最小值"，不是一份可能过时的硬编码副本）。 */
export function touchMinPx(el: Element = document.documentElement): number {
  const raw = getComputedStyle(el).getPropertyValue('--size-touch-min').trim()
  const px = Number.parseFloat(raw)
  if (!Number.isFinite(px) || px <= 0) throw new Error(`--size-touch-min 未解析为正数：${JSON.stringify(raw)}`)
  return px
}

/** 探针测试专用：渲染时在被测组件上方/左侧各包一层这么多像素的留白，避免组件紧贴测试视口
 * 上/左边界（≈0）时热区探出视口边界——`document.elementFromPoint` 对视口外的坐标一律返回 null，
 * 这是浏览器的正常行为（真实页面里这些组件上方/左侧通常还有其它内容，不会贴着视口边缘），不是
 * 热区机制本身的缺陷；比目前所有场景里最大的单侧扩展量（16px 图标对称扩展到 44px，单侧 14px；
 * 26px CartButton 对称扩展到 44px，单侧 9px）留出充足余量。 */
export const PROBE_HEADROOM_PX = 60

/** 探针测试专用的渲染容器样式：`<div style={PROBE_WRAPPER_STYLE}>` 包一层——
 * `paddingTop`/`paddingLeft` 解决上面的视口上/左边界问题；`width` 取参考机型屏宽 `layout.screen.width`
 * （设计负责人 2026-09-30 决定 D-7 起为 390；border-box，Tailwind preflight 全局设置）把 `w-full` 组件的
 * 实际渲染宽度锁定到设计目标的设备宽度（这是外层盒的总宽度，不受 `paddingLeft` 影响，因为 border-box
 * 下内容区宽度才会因 padding 收窄），而不是任由它撑满测试浏览器窗口的实际宽度（可能明显宽于设备宽度）
 * ——贴右边缘的目标（如 NoticeBar 关闭图标）往右扩展热区时，如果宿主本身已经贴着一个远比设备宽度宽的
 * 视口右边界，扩展出来的部分会超出真实浏览器窗口、落到 `elementFromPoint` 探测不到的视口外，与这些
 * 组件实际部署时"设备宽度 layout.screen.width、右侧有真实内容边界"的场景不符。 */
export const PROBE_WRAPPER_STYLE: CSSProperties = {
  paddingTop: PROBE_HEADROOM_PX,
  paddingLeft: PROBE_HEADROOM_PX,
  width: Number.parseFloat(values.layout.screen.width),
}

export interface HitBox {
  left: number
  top: number
  right: number
  bottom: number
}

/** `hit-area-*` 的 `::before` 是绝对定位，容纳块是宿主的 **padding box**（CSS 规范：绝对定位元素
 * 的容纳块由最近定位祖先的 padding edge 围成），不是 `getBoundingClientRect()` 报告的 border box——
 * 两者只在宿主没有边框时重合。`Stepper`（`small`）等分段控件的每一格都有真实的 0.5px 描边
 * （`cellBase.borderWidth`），必须先减掉边框宽度换算到 padding box，否则算出来的期望命中盒会比
 * 伪元素实际所在的位置偏出半个像素，在命中盒边缘探测时被判定为"没命中"（真实热区没问题，是这里的
 * 期望值算错了参照系）。 */
function paddingBoxRect(el: Element): HitBox {
  const rect = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  const bl = Number.parseFloat(cs.borderLeftWidth) || 0
  const br = Number.parseFloat(cs.borderRightWidth) || 0
  const bt = Number.parseFloat(cs.borderTopWidth) || 0
  const bb = Number.parseFloat(cs.borderBottomWidth) || 0
  return { left: rect.left + bl, top: rect.top + bt, right: rect.right - br, bottom: rect.bottom - bb }
}

/** 对称扩展：以 `el` 的 padding box 为中心，两个维度分别扩到至少 `min`（对应 `hit-area-min`）。 */
export function symmetricHitBox(el: Element, min: number): HitBox {
  const visible = paddingBoxRect(el)
  const visibleWidth = visible.right - visible.left
  const visibleHeight = visible.bottom - visible.top
  const w = Math.max(visibleWidth, min)
  const h = Math.max(visibleHeight, min)
  const left = visible.left - (w - visibleWidth) / 2
  const top = visible.top - (h - visibleHeight) / 2
  return { left, top, right: left + w, bottom: top + h }
}

/** 只纵向扩展、横向保持宿主 padding box 宽度不变（对应 `hit-area-min-y`，用于横向贴边排列的场景，
 * 如 Tabs/SegmentedFilter）。 */
export function verticalOnlyHitBox(el: Element, min: number): HitBox {
  const visible = paddingBoxRect(el)
  const visibleHeight = visible.bottom - visible.top
  const h = Math.max(visibleHeight, min)
  const top = visible.top - (h - visibleHeight) / 2
  return { left: visible.left, top, right: visible.right, bottom: top + h }
}

/** 纵向对称扩展、横向只往一个方向扩展，另一侧钉死在宿主 padding box 边缘（对应 `hit-area-min-e`/
 * `hit-area-min-s`）。`direction: 'end'` 对应 `hit-area-min-e`（往右扩，左边钉死）；
 * `direction: 'start'` 对应 `hit-area-min-s`（往左扩，右边钉死）。 */
export function pinnedHitBox(el: Element, min: number, direction: 'start' | 'end'): HitBox {
  const visible = paddingBoxRect(el)
  const visibleWidth = visible.right - visible.left
  const visibleHeight = visible.bottom - visible.top
  const w = Math.max(visibleWidth, min)
  const h = Math.max(visibleHeight, min)
  const top = visible.top - (h - visibleHeight) / 2
  const left = direction === 'end' ? visible.left : visible.right - w
  return { left, top, right: left + w, bottom: top + h }
}

function describeHit(hit: Element | null): string {
  if (!hit) return 'null'
  const label = hit.getAttribute?.('aria-label')
  return `<${hit.tagName.toLowerCase()}${label ? ` aria-label="${label}"` : ''}>`
}

/** 命中盒四角（各向内收 1px，避开边界取整/抗锯齿的次像素抖动）+ 正中心，
 * 都必须命中 `target` 本身或它的后代（图标 SVG 等子节点）。 */
export function expectHitBoxHits(target: Element, box: HitBox): void {
  const points: Array<[number, number]> = [
    [box.left + 1, box.top + 1],
    [box.right - 1, box.top + 1],
    [box.left + 1, box.bottom - 1],
    [box.right - 1, box.bottom - 1],
    [(box.left + box.right) / 2, (box.top + box.bottom) / 2],
  ]
  for (const [x, y] of points) {
    const hit = document.elementFromPoint(x, y)
    const ok = hit != null && (hit === target || target.contains(hit))
    expect(ok, `(${x}, ${y}) 应命中 ${describeHit(target)}，实际命中 ${describeHit(hit)}`).toBe(true)
  }
}

/** 某个点不应该命中 `target`（用于验证相邻目标的热区没有侵占到这一个控件的可见范围里）。 */
export function expectPointMisses(target: Element, x: number, y: number): void {
  const hit = document.elementFromPoint(x, y)
  const ok = hit == null || (hit !== target && !target.contains(hit))
  expect(ok, `(${x}, ${y}) 不应该命中 ${describeHit(target)}，但实际命中了它`).toBe(true)
}

/** 两个矩形是否有重叠（用于「相邻目标热区不重叠」的几何断言，配合上面几个 boxFn 计算出的
 * 期望命中盒使用，不依赖某个具体像素点探测的巧合）。 */
export function boxesOverlap(a: HitBox, b: HitBox): boolean {
  return a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top
}
