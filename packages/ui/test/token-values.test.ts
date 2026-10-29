import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { NOTICE_BAR_MARQUEE_HOLD_MS, NOTICE_BAR_MARQUEE_SPEED_PX_PER_S, radiusToPx, spaceToPx } from '../src/token-values.js'

describe('spaceToPx', () => {
  it('把 values.space 的像素阶梯解析成不带单位的数字', () => {
    expect(spaceToPx('12')).toBe(12)
    expect(spaceToPx('0-5')).toBe(0.5)
    expect(spaceToPx('0')).toBe(0)
  })

  it('与 values.space 的字符串取值保持一致（不写死数字，随 tokens 变化）', () => {
    // final-fix-D（D1）：新增 stack/inline 两个带用途的嵌套对象（元素间距语义），与既有 card/page
    // 同样排除在这个纯像素阶梯的遍历之外
    for (const key of Object.keys(values.space) as Array<keyof typeof values.space>) {
      if (key === 'card' || key === 'page' || key === 'stack' || key === 'inline') continue
      expect(spaceToPx(key)).toBe(Number.parseFloat(values.space[key]))
    }
  })
})

describe('radiusToPx', () => {
  it('把 values.radius 的阶梯/用途名解析成不带单位的数字', () => {
    expect(radiusToPx('12')).toBe(12)
    expect(radiusToPx('card')).toBe(Number.parseFloat(values.radius.card))
    expect(radiusToPx('full')).toBe(Number.parseFloat(values.radius.full))
  })

  it('与 values.radius 的字符串取值保持一致（排除 smoothing）', () => {
    for (const key of Object.keys(values.radius) as Array<keyof typeof values.radius>) {
      if (key === 'smoothing') continue
      expect(radiusToPx(key)).toBe(Number.parseFloat(values.radius[key]))
    }
  })
})

// 2026-10-28：通知条跑马灯的速度与首尾停顿，工程暂定值（见 notice-bar.marquee-speed / notice-bar.marquee-hold 的描述）
describe('通知条跑马灯的数值', () => {
  it('速度按每秒像素、停顿按毫秒解析，与设计变量的取值一致，且是正数', () => {
    expect(NOTICE_BAR_MARQUEE_SPEED_PX_PER_S).toBe(values.noticeBar.marqueeSpeed)
    expect(typeof values.noticeBar.marqueeSpeed).toBe('number')
    expect(NOTICE_BAR_MARQUEE_HOLD_MS).toBe(Number.parseFloat(values.noticeBar.marqueeHold))
    expect(NOTICE_BAR_MARQUEE_SPEED_PX_PER_S).toBeGreaterThan(0)
    expect(NOTICE_BAR_MARQUEE_HOLD_MS).toBeGreaterThan(0)
  })
})
