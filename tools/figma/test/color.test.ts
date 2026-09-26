import { describe, expect, it } from 'vitest'
import { colorKey, colorValue, deltaE2000, deltaEHex, hexToRgb, parseColorToken, rgbToLab, round2, toHex } from '../src/color.js'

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

// 阶段 3 任务 4 需求 3：颜色字符串解析合并为一处——parseColorToken 合并自
// design-context.ts 的同名函数（Tailwind 任意值/内联样式）、compare-figma.ts 的 parseColor
// （Figma 核对文件颜色字面量）、coverage.ts 的 parseCssColor（tokens.json 已解析取值）三处重复
// 实现。这里覆盖三个旧实现各自处理过的边界情况，证明合并后的单一实现仍能覆盖全部旧行为
// （ruling 6：output-identical 的证据之一，另一半证据是三个旧调用方各自的既有测试套件零改动通过）。
describe('parseColorToken：唯一的颜色字符串解析实现（阶段 3 任务 4 需求 3）', () => {
  it('#RRGGBB（design-context.ts/coverage.ts 都支持的基本形式），大小写不敏感', () => {
    expect(parseColorToken('#00B740')).toEqual({ color: { r: 0, g: 183 / 255, b: 64 / 255, a: 1 }, bound: false })
    expect(parseColorToken('#00b740')).toEqual({ color: { r: 0, g: 183 / 255, b: 64 / 255, a: 1 }, bound: false })
  })

  it('#RGB（3 位简写，design-context.ts 支持，coverage.ts/compare-figma.ts 原实现不支持）', () => {
    expect(parseColorToken('#0f0')).toEqual({ color: { r: 0, g: 1, b: 0, a: 1 }, bound: false })
  })

  it('#RRGGBBAA（8 位含透明度，design-context.ts 支持）', () => {
    const parsed = parseColorToken('#00b74080')
    expect(parsed?.color.r).toBe(0)
    expect(parsed?.color.g).toBeCloseTo(183 / 255, 5)
    expect(parsed?.color.b).toBeCloseTo(64 / 255, 5)
    expect(parsed?.color.a).toBe(round2(0x80 / 255))
  })

  it('rgb()/rgba()，逗号间距与大小写不敏感（compare-figma.ts 原实现要求大小写不敏感，design-context.ts 原实现不要求——合并后取更宽松的一份，真实调用方输入不受影响）', () => {
    expect(parseColorToken('rgb(0, 183, 64)')).toEqual({ color: { r: 0, g: 183 / 255, b: 64 / 255, a: 1 }, bound: false })
    expect(parseColorToken('RGBA(0,183,64,0.5)')).toEqual({ color: { r: 0, g: 183 / 255, b: 64 / 255, a: 0.5 }, bound: false })
  })

  it('rgba() 透明度四舍五入到两位小数', () => {
    expect(parseColorToken('rgba(0,0,0,0.333)')?.color.a).toBe(0.33)
  })

  it('具名颜色 white/black（design-context.ts 支持，其余两个原实现不支持）', () => {
    expect(parseColorToken('white')).toEqual({ color: { r: 1, g: 1, b: 1, a: 1 }, bound: false })
    expect(parseColorToken('black')).toEqual({ color: { r: 0, g: 0, b: 0, a: 1 }, bound: false })
  })

  it("'transparent' 返回 null（design-context.ts 的既定行为：不产生实色填充）", () => {
    expect(parseColorToken('transparent')).toBeNull()
  })

  it('var(--token, 兜底值)：能取到兜底值时按兜底值解析并标记 bound=true；没有兜底值时原样返回（不是合法颜色，解析为 null）', () => {
    expect(parseColorToken('var(--brand-color,#ff3133)')).toEqual({ color: { r: 1, g: 0x31 / 255, b: 0x33 / 255, a: 1 }, bound: true })
    expect(parseColorToken('var(--brand-color)')).toBeNull()
  })

  it('无法识别的字符串返回 null（不抛异常——三个旧调用方里只有 coverage.ts 的适配层需要抛，解析本身不抛）', () => {
    expect(parseColorToken('not-a-color')).toBeNull()
    expect(parseColorToken('')).toBeNull()
  })
})
