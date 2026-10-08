// 接手整修 A（T15b 第 2 项）：描边按钮的热区是否落空。
// T11 在订单楼层的描边按钮上查到的根因（packages/blocks/src/order-action-bar/order-button.tsx 注释）：0.5px 的 CSS border 在 1 倍屏上
// 被 Chromium 取整成 1px，而 hit-area-* 的 ::before 是绝对定位，容纳块是宿主的 padding box——热区只盖到 border 以内，
// 往上下探出去的那一段左右各缺 1px（宿主宽于 44 时，宽度方向就是 100% 的 padding box）。
// 这里按用户看到的按钮外沿（border box）算期望命中盒，四角向内 1px 加正中心 5 个探针（与 touch-target.ts 的 expectHitBoxHits 同一取点），
// 都必须落在按钮自己身上。packages/ui/test/touch-target.ts 的 *HitBox 以 padding box 为参照系，量不出这 1px，所以这里不用它们。
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { Button } from '../../src/button/Button.js'
import type { ButtonSize } from '../../src/button/Button.js'
import { Stepper } from '../../src/stepper/Stepper.js'
import { expectHitBoxHits, PROBE_WRAPPER_STYLE, touchMinPx } from '../touch-target.js'
import type { HitBox } from '../touch-target.js'

const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

/** 以 border box 为准的期望命中盒：mode 对应 hit-area-min（对称）、-s（右缘钉死往左扩）、-e（左缘钉死往右扩） */
function borderBoxHitBox(el: Element, min: number, mode: 'symmetric' | 'start' | 'end'): HitBox {
  const r = el.getBoundingClientRect()
  const w = Math.max(r.width, min)
  const h = Math.max(r.height, min)
  const top = r.top - (h - r.height) / 2
  const left = mode === 'symmetric' ? r.left - (w - r.width) / 2 : mode === 'start' ? r.right - w : r.left
  return { left, top, right: left + w, bottom: top + h }
}

const SIZES: ButtonSize[] = ['xlarge', 'large', 'medium', 'small']

describe('ui Button secondary（0.5px 绿描边 + hit-area-min）：热区按按钮外沿算，5 个探针都落在按钮上', () => {
  for (const size of SIZES) {
    it(`secondary／${size}：文字较长（宽于 44）时，上下探出去的热区左右不缺边`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={PROBE_WRAPPER_STYLE}>
          <Button variant="secondary" size={size} onPress={() => {}}>
            修改订单信息
          </Button>
        </div>,
      )
      const el = screen.getByRole('button', { name: '修改订单信息' }).element()
      expect(el.getBoundingClientRect().width, '前提：按钮宽于 44').toBeGreaterThan(touchMinPx())
      expectHitBoxHits(el, borderBoxHitBox(el, touchMinPx(), 'symmetric'))
    })

    it(`secondary／${size}：描边用内侧阴影 0.5px #00B740 画，不用 CSS border（1 倍屏取整成 1px，热区只盖到 border 以内）`, async () => {
      const screen = await render(
        <Button variant="secondary" size={size} onPress={() => {}}>
          取消
        </Button>,
      )
      const s = getComputedStyle(screen.getByRole('button', { name: '取消' }).element())
      expect(s.borderTopWidth).toBe('0px')
      expect(s.boxShadow).toBe('rgb(0, 183, 64) 0px 0px 0px 0.5px inset')
    })
  }
})

describe('ui Stepper small（每格 0.5px 描边 + hit-area-min-s / -e）：热区按格子外沿算，5 个探针都落在按钮上', () => {
  it('减号（hit-area-min-s，右缘钉死往左扩）与加号（hit-area-min-e，左缘钉死往右扩）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Stepper size="small" defaultValue={3} itemLabel="草莓" onChange={() => {}} />
      </div>,
    )
    const minus = screen.getByRole('button', { name: /减少/ }).element()
    const plus = screen.getByRole('button', { name: /增加/ }).element()
    expectHitBoxHits(minus, borderBoxHitBox(minus, touchMinPx(), 'start'))
    expectHitBoxHits(plus, borderBoxHitBox(plus, touchMinPx(), 'end'))
  })
})
