import { describe, expect, it } from 'vitest'
import { colorKey, colorValue, deltaE2000, deltaEHex, hexToRgb, rgbToLab, round2, toHex } from '../src/color.js'

describe('toHex / colorValue / colorKey', () => {
  it('把 0–1 浮点颜色转成大写 #RRGGBB', () => {
    expect(toHex({ r: 0, g: 0.7176, b: 0.251, a: 1 })).toBe('#00B740')
  })
  it('透明度 = 颜色自身 a × 填充 opacity，保留两位小数', () => {
    expect(colorValue({ r: 0, g: 0, b: 0, a: 0.5 }, 0.7)).toEqual({ hex: '#000000', alpha: 0.35 })
  })
  it('不透明颜色的键只有 hex，半透明的带 @alpha', () => {
    expect(colorKey({ hex: '#1A1A1A', alpha: 1 })).toBe('#1A1A1A')
    expect(colorKey({ hex: '#000000', alpha: 0.35 })).toBe('#000000@0.35')
  })
  it('round2 保留两位小数', () => {
    expect(round2(9.499)).toBe(9.5)
    expect(round2(12)).toBe(12)
  })
})

describe('hexToRgb / rgbToLab', () => {
  it('解析 #RRGGBB，格式不对时报错', () => {
    expect(hexToRgb('#00B740')).toEqual([0, 183, 64])
    expect(() => hexToRgb('red')).toThrow('不是 #RRGGBB')
  })
  it('白色为 L=100、a=b=0', () => {
    const [L, a, b] = rgbToLab([255, 255, 255])
    expect(L).toBeCloseTo(100, 2)
    expect(a).toBeCloseTo(0, 2)
    expect(b).toBeCloseTo(0, 2)
  })
  it('纯红约为 (53.24, 80.09, 67.20)', () => {
    const [L, a, b] = rgbToLab([255, 0, 0])
    expect(L).toBeCloseTo(53.24, 1)
    expect(a).toBeCloseTo(80.09, 1)
    expect(b).toBeCloseTo(67.2, 1)
  })
})

describe('deltaE2000（Sharma 2005 测试数据）', () => {
  const cases: [[number, number, number], [number, number, number], number][] = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
    [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ]
  it.each(cases)('%j 与 %j 的色差为 %d', (lab1, lab2, expected) => {
    expect(deltaE2000(lab1, lab2)).toBeCloseTo(expected, 3)
  })
  it('deltaEHex：相同颜色为 0，黑白约为 100', () => {
    expect(deltaEHex('#00B740', '#00B740')).toBe(0)
    expect(deltaEHex('#000000', '#FFFFFF')).toBeCloseTo(100, 1)
  })
})
