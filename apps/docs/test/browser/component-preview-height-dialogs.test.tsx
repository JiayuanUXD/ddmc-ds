// 设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」：Dialog 六个示例就地展示测量。
import { describe, it } from 'vitest'
import { assertInPlaceOverlayPreview } from './preview-height-helpers.js'
import type { InPlaceCanvas } from './preview-height-helpers.js'

describe('浮层示例（Dialog）：画布里只有组件本身，没有整屏容器与遮罩（设计负责人 2026-10-14）', () => {
  it.each<[string, string, InPlaceCanvas]>(
    (['feedback', 'confirm', 'input', 'stacked', 'multi-actions', 'scrollable'] as const).map((demo): [string, string, InPlaceCanvas] => ['Dialog', demo, 'padded']),
  )(
    '%s（%s）：没有遮罩、没有整屏容器；那一块上下各离 iframe 边 24，iframe 高 = 它的高 + 2×24；左右按 %s 排；文档滚不动；焦点不在里面',
    assertInPlaceOverlayPreview,
    30_000,
  )
})
