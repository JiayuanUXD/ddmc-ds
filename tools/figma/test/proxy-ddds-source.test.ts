import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { DDDS_SOURCE_FILE_KEY, scanDddsSource } from '../src/proxy/ddds-source.js'

// 同 proxy-run.test.ts 顶部注释：每个 mkdtempSync 都要有配对的清理，避免系统临时目录下留下垃圾
const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function write(root: string, relPath: string, content: string): void {
  const full = join(root, relPath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
}

describe('scanDddsSource — Tailwind 任意值类（同 design-context.ts 的映射）', () => {
  it('提取颜色、内边距、圆角；同一 className 内的字号+行高合并成一条组合文字样式', () => {
    const root = mkTmp('ddds-tw-')
    write(
      root,
      'src/components/测试按钮/测试按钮.tsx',
      [
        'export function 测试按钮() {',
        '  return (',
        '    <div className="bg-[#FF3133] p-[12px] rounded-[8px]">',
        '      <span className="text-[14px] leading-[18px]">文字</span>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])

    const colors = occ.filter((o) => o.category === 'color')
    expect(colors).toHaveLength(1)
    expect(colors[0]).toMatchObject({ prop: 'fill', key: '#FF3133' })

    const spacing = occ.filter((o) => o.category === 'spacing')
    expect(spacing).toHaveLength(4)
    for (const prop of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom']) {
      expect(spacing.find((o) => o.prop === prop)).toMatchObject({ key: '12', value: 12 })
    }

    const radius = occ.filter((o) => o.category === 'radius')
    expect(radius).toHaveLength(1)
    expect(radius[0]).toMatchObject({ prop: 'cornerRadius', key: '8', value: 8 })

    const typo = occ.find((o) => o.category === 'typography')
    expect(typo).toBeDefined()
    expect(typo!.value).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 14, lineHeight: 18, letterSpacing: 0 })
    expect(typo!.key).toBe('PingFang SC|400|14|18|0')
  })

  it('出处记录为「文件:行」的形式，来源标为旧仓库源码；不绑定变量、不在实例内', () => {
    const root = mkTmp('ddds-source-ref-')
    write(root, 'src/components/测试按钮/测试按钮.tsx', ['export function 测试按钮() {', '  return <div className="bg-[#FF3133]" />', '}', ''].join('\n'))

    const [color] = scanDddsSource(root, ['src/components'])
    expect(color.source.fileKey).toBe(DDDS_SOURCE_FILE_KEY)
    expect(color.source.frameName).toBe('src/components/测试按钮/测试按钮.tsx')
    expect(color.source.nodeId).toBe('src/components/测试按钮/测试按钮.tsx:2')
    expect(color.bound).toBeNull()
    expect(color.inInstance).toBe(false)
  })

  it('具名 Tailwind 工具类（非任意值，如 text-dark-black90）不产生取值', () => {
    const root = mkTmp('ddds-named-class-')
    write(root, 'src/components/测试类名/测试类名.tsx', ['export function 测试类名() {', '  return <div className="text-dark-black90 bg-white" />', '}', ''].join('\n'))

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(1)
    expect(occ[0]).toMatchObject({ category: 'color', prop: 'fill', key: '#FFFFFF' })
  })
})

describe('scanDddsSource — 内联样式对象', () => {
  it('提取 color/backgroundColor/padding/borderRadius/opacity/boxShadow 等字面量；三元表达式里的字体属性按缺省值处理', () => {
    const root = mkTmp('ddds-style-')
    write(
      root,
      'src/components/测试卡片/测试卡片.tsx',
      [
        'export function 测试卡片({ isActive }: { isActive: boolean }) {',
        '  return (',
        '    <div',
        '      style={{',
        "        color: '#1A1A1A',",
        "        backgroundColor: '#F8F8F9',",
        '        padding: 12,',
        '        borderRadius: 8,',
        '        fontSize: 14,',
        "        lineHeight: '18px',",
        '        fontWeight: isActive ? 500 : 400,',
        '        letterSpacing: 0.5,',
        '        opacity: 0.6,',
        "        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',",
        '      }}',
        '    >',
        '      内容',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(10)

    expect(occ.find((o) => o.category === 'color' && o.prop === 'text')).toMatchObject({ key: '#1A1A1A' })
    expect(occ.find((o) => o.category === 'color' && o.prop === 'fill')).toMatchObject({ key: '#F8F8F9' })

    const spacing = occ.filter((o) => o.category === 'spacing')
    expect(spacing).toHaveLength(4)
    expect(spacing.every((o) => o.value === 12)).toBe(true)

    expect(occ.find((o) => o.category === 'radius')).toMatchObject({ prop: 'cornerRadius', key: '8' })

    const typo = occ.find((o) => o.category === 'typography')
    // fontWeight 是三元表达式，不是直接字面量，组合样式里按 toTypography 的缺省值 400 处理，不是三元里的 500
    expect(typo!.value).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 14, lineHeight: 18, letterSpacing: 0.5 })

    expect(occ.find((o) => o.category === 'opacity')).toMatchObject({ prop: 'layer', key: '0.6', value: 0.6 })

    const shadow = occ.find((o) => o.category === 'shadow')
    expect(shadow!.value).toMatchObject({ type: 'DROP_SHADOW', x: 0, y: 2, blur: 8, spread: 0, color: { hex: '#000000', alpha: 0.12 } })
  })

  it('负 margin 与负 padding 一样不计入（Fix round 1：负 margin 大多是边框重叠/出血一类 CSS 技巧，没有设计含义）', () => {
    const root = mkTmp('ddds-margin-')
    write(
      root,
      'src/components/测试外边距/测试外边距.tsx',
      ['export function 测试外边距() {', "  return <div style={{ margin: '0 -9px', padding: 0 }} />", '}', ''].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(0)
  })

  it('单独写的负 marginTop/marginBottom 也不计入', () => {
    const root = mkTmp('ddds-margin-side-')
    write(root, 'src/components/测试外边距2/测试外边距2.tsx', ['export function x() {', '  return <div style={{ marginTop: -1, marginBottom: 3 }} />', '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(1)
    expect(occ[0]).toMatchObject({ prop: 'marginBottom', value: 3 })
  })
})

describe('scanDddsSource — CSS 声明', () => {
  it('提取 color/padding shorthand/border-radius；同一规则块内 font-size + line-height 合并成一条组合文字样式', () => {
    const root = mkTmp('ddds-css-')
    write(
      root,
      'src/components/测试样式/测试样式.css',
      ['.card {', '  color: #1A1A1A;', '  padding: 12px 8px;', '  border-radius: 4px;', '  font-size: 14px;', '  line-height: 18px;', '}', ''].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(7)

    expect(occ.find((o) => o.category === 'color')).toMatchObject({ prop: 'text', key: '#1A1A1A' })

    const spacing = occ.filter((o) => o.category === 'spacing')
    expect(spacing).toHaveLength(4)
    expect(spacing.find((o) => o.prop === 'paddingTop')).toMatchObject({ value: 12 })
    expect(spacing.find((o) => o.prop === 'paddingBottom')).toMatchObject({ value: 12 })
    expect(spacing.find((o) => o.prop === 'paddingLeft')).toMatchObject({ value: 8 })
    expect(spacing.find((o) => o.prop === 'paddingRight')).toMatchObject({ value: 8 })

    expect(occ.find((o) => o.category === 'radius')).toMatchObject({ key: '4', value: 4 })

    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.key).toBe('PingFang SC|400|14|18|0')
    expect(typo!.source.frameName).toBe('src/components/测试样式/测试样式.css')
  })

  it('引用 CSS 自定义属性（var(--x)）的声明不计入', () => {
    const root = mkTmp('ddds-css-var-')
    write(root, 'src/components/测试变量/测试变量.css', ['.card {', '  color: var(--brand-color);', '  padding: 12px;', '}', ''].join('\n'))

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'color')).toHaveLength(0)
    expect(occ.filter((o) => o.category === 'spacing')).toHaveLength(4)
  })

  it('Fix round 1：CSS shorthand margin 的负值分量同样不计入', () => {
    const root = mkTmp('ddds-css-neg-margin-')
    write(root, 'src/components/测试负边距/测试负边距.css', ['.x {', '  margin: 0 -9px;', '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(0)
  })

  it('font-family 声明去掉引号（本来就正确，这里补一条回归测试）', () => {
    const root = mkTmp('ddds-css-font-family-')
    write(
      root,
      'src/components/测试字族/测试字族.css',
      ['.title {', '  font-size: 12px;', '  font-family: "Source Han Serif CN", "Noto Serif CJK SC", serif;', '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontFamily: 'Source Han Serif CN', fontSize: 12 })
  })
})

describe('scanDddsSource — 已引用 ddds token 常量的写法不计入', () => {
  it('style 属性值为 token 常量（含三元两个分支都是 token）时不产生颜色取值；同一对象里的字面量数值仍要计入', () => {
    const root = mkTmp('ddds-token-')
    write(
      root,
      'src/components/测试Token/测试Token.tsx',
      [
        "import { accentGreen, dark } from '@/tokens/colors'",
        '',
        'export function 测试Token({ isActive }: { isActive: boolean }) {',
        '  return (',
        '    <div',
        '      style={{',
        '        color: dark.black90,',
        '        backgroundColor: isActive ? accentGreen.primary : dark.black90,',
        '        padding: 12,',
        '      }}',
        '    />',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'color')).toHaveLength(0)
    expect(occ.filter((o) => o.category === 'spacing')).toHaveLength(4)
  })
})

describe('scanDddsSource — 跳过测试与示例', () => {
  it('跳过 __tests__ 目录与 .test./.demo./.stories. 文件，只扫描真实源码', () => {
    const root = mkTmp('ddds-skip-')
    write(root, 'src/components/测试跳过/__tests__/深层.tsx', "export const x = <div style={{ color: '#FF0000' }} />")
    write(root, 'src/components/测试跳过/测试跳过.test.tsx', "export const y = <div style={{ color: '#00FF00' }} />")
    write(root, 'src/components/测试跳过/测试跳过.demo.tsx', "export const d = <div style={{ color: '#AAAAAA' }} />")
    write(root, 'src/components/测试跳过/测试跳过.stories.tsx', "export const s = <div style={{ color: '#BBBBBB' }} />")
    write(root, 'src/components/测试跳过/测试跳过.tsx', "export const z = <div style={{ color: '#0000FF' }} />")

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.map((o) => o.key)).toEqual(['#0000FF'])
  })
})

describe('scanDddsSource — Fix round 1：无单位 lineHeight 是字号倍数，不是像素', () => {
  it('裸数字 lineHeight 按「字号 × 倍数」换算为像素（摘自 今日疯抢.tsx:207）', () => {
    const root = mkTmp('ddds-lh-multiplier-')
    write(
      root,
      'src/components/今日疯抢/今日疯抢.tsx',
      [
        "const FONT = 'PingFang SC, sans-serif'",
        'export function 今日疯抢() {',
        '  return (',
        '    <span style={{ fontSize: 12, fontWeight: 500, color: "#FF3133", fontFamily: FONT, lineHeight: 1 }}>',
        '      :',
        '    </span>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo).toBeDefined()
    // lineHeight: 1 是无单位写法（表示「字号的 1 倍」），应换算成 12（= 12 × 1），不是 1px
    expect(typo!.value).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 12, lineHeight: 12, letterSpacing: 0 })
    expect(typo!.key).toBe('PingFang SC|500|12|12|0')
  })

  it('带 px 单位的字符串 lineHeight 仍按字面像素值解释，不受字号影响', () => {
    const root = mkTmp('ddds-lh-px-')
    write(root, 'src/components/测试行高/测试行高.tsx', ['export function 测试行高() {', '  return <span style={{ fontSize: 14, lineHeight: "18px" }} />', '}', ''].join('\n'))

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontSize: 14, lineHeight: 18 })
  })

  it('CSS 声明里裸数字 line-height 同样按倍数换算', () => {
    const root = mkTmp('ddds-lh-css-')
    write(root, 'src/components/测试行高css/测试行高css.css', ['.x {', '  font-size: 10px;', '  line-height: 1.4;', '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontSize: 10, lineHeight: 14 })
  })

  it('没有字号时，裸数字 lineHeight 无法换算，不产生文字样式取值', () => {
    const root = mkTmp('ddds-lh-nofontsize-')
    write(root, 'src/components/测试无字号/测试无字号.tsx', ['export function 测试无字号() {', '  return <span style={{ lineHeight: 1, color: "#123456" }} />', '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'typography')).toHaveLength(0)
  })
})

describe('scanDddsSource — Fix round 1：CSS 渐变字面量（linear-gradient）', () => {
  it('提取局部常量里的渐变字面量（摘自 疯抢价标签.tsx），角度与色标按 dc 来源同一套 gradientKey 归一化', () => {
    const root = mkTmp('ddds-gradient-')
    write(
      root,
      'src/components/疯抢价标签/疯抢价标签.tsx',
      [
        "const BADGE_GRAD = 'linear-gradient(90deg, #FF8080 0%, #FF3133 100%)'",
        'export function 疯抢价标签() {',
        '  return <div style={{ width: 31, height: 16, background: BADGE_GRAD }} />',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const gradients = occ.filter((o) => o.category === 'gradient')
    expect(gradients).toHaveLength(1)
    expect(gradients[0].prop).toBe('fill')
    expect(gradients[0].bound).toBeNull()
    expect(gradients[0].value).toMatchObject({
      type: 'GRADIENT_LINEAR',
      angle: 90,
      stops: [
        { position: 0, color: { hex: '#FF8080', alpha: 1 } },
        { position: 1, color: { hex: '#FF3133', alpha: 1 } },
      ],
    })
  })

  it('同一个字符串里堆叠的两层渐变都要各自提取（摘自 今日疯抢.tsx:193）', () => {
    const root = mkTmp('ddds-gradient-stack-')
    write(
      root,
      'src/components/今日疯抢2/今日疯抢2.tsx',
      [
        'export function x() {',
        '  return (',
        '    <div',
        '      style={{',
        '        background:',
        "          'linear-gradient(180deg, #FFD8D8 6%, rgba(255,255,255,0) 27%),linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 100%)',",
        '      }}',
        '    />',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const gradients = occ.filter((o) => o.category === 'gradient')
    expect(gradients).toHaveLength(2)
    expect(gradients.map((g) => (g.value as { angle?: number }).angle).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([90, 180])
  })

  it('渐变省略角度时不猜测 CSS 默认值，报中文提示并跳过', () => {
    const root = mkTmp('ddds-gradient-noangle-')
    write(root, 'src/components/测试无角度渐变/测试无角度渐变.tsx', ["export const x = <div style={{ background: 'linear-gradient(to left, #fff, #000)' }} />", ''].join('\n'))
    const logs: string[] = []
    const occ = scanDddsSource(root, ['src/components'], (m) => logs.push(m))
    expect(occ.filter((o) => o.category === 'gradient')).toHaveLength(0)
    expect(logs.some((m) => m.includes('渐变') && m.includes('角度'))).toBe(true)
  })

  it('无法解析的渐变写法也报中文提示并跳过，不抛错', () => {
    const root = mkTmp('ddds-gradient-bad-')
    write(root, 'src/components/测试损坏渐变/测试损坏渐变.tsx', ["export const x = 'linear-gradient(not a real gradient'", ''].join('\n'))
    const logs: string[] = []
    expect(() => scanDddsSource(root, ['src/components'], (m) => logs.push(m))).not.toThrow()
    expect(logs.length).toBeGreaterThan(0)
  })

  it('不带 log 回调时默认不打印也不抛错', () => {
    const root = mkTmp('ddds-gradient-nolog-')
    write(root, 'src/components/测试无回调/测试无回调.tsx', ["export const x = 'linear-gradient(to left, #fff, #000)'", ''].join('\n'))
    expect(() => scanDddsSource(root, ['src/components'])).not.toThrow()
  })

  // final-fix-D（D5，C3 遗留）：跳过时除了打日志，还要能把「跳过了什么」结构化地交给调用方
  // （onSkip），供 coverage.ts 把这些取值计入覆盖率分母——log 是给人看的一句话，onSkip 是给程序用的
  it('省略角度而跳过时，onSkip 收到原因「渐变省略了角度」与出处', () => {
    const root = mkTmp('ddds-gradient-onskip-noangle-')
    write(root, 'src/components/测试无角度渐变/测试无角度渐变.tsx', ["export const x = <div style={{ background: 'linear-gradient(to left, #fff, #000)' }} />", ''].join('\n'))
    const skips: { reason: string; nodeId: string }[] = []
    scanDddsSource(root, ['src/components'], () => {}, [], (reason, source) => skips.push({ reason, nodeId: source.nodeId }))
    expect(skips).toEqual([{ reason: '渐变省略了角度', nodeId: expect.stringContaining('测试无角度渐变.tsx') }])
  })

  it('写法无法解析而跳过时，onSkip 收到原因「渐变写法无法解析」', () => {
    const root = mkTmp('ddds-gradient-onskip-bad-')
    write(root, 'src/components/测试损坏渐变/测试损坏渐变.tsx', ["export const x = 'linear-gradient(not a real gradient'", ''].join('\n'))
    const skips: { reason: string }[] = []
    scanDddsSource(root, ['src/components'], () => {}, [], (reason) => skips.push({ reason }))
    expect(skips).toEqual([{ reason: '渐变写法无法解析' }])
  })

  it('不带 onSkip 回调时默认不报错，行为与之前一致', () => {
    const root = mkTmp('ddds-gradient-noonskip-')
    write(root, 'src/components/测试无回调二/测试无回调二.tsx', ["export const x = 'linear-gradient(to left, #fff, #000)'", ''].join('\n'))
    expect(() => scanDddsSource(root, ['src/components'])).not.toThrow()
  })
})

describe('scanDddsSource — Fix round 1：TSX 内联样式 fontFamily 去掉引号', () => {
  it('去掉字体名两侧的引号（摘自 叮咚特色.tsx:68）', () => {
    const root = mkTmp('ddds-font-quote-')
    write(
      root,
      'src/components/叮咚特色/叮咚特色.tsx',
      [
        'export function 叮咚特色() {',
        '  return (',
        '    <p',
        '      style={{',
        '        fontSize: 12,',
        '        fontFamily: \'"Source Han Serif CN", "Noto Serif CJK SC", serif\',',
        '      }}',
        '    />',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontFamily: 'Source Han Serif CN', fontSize: 12 })
  })
})

describe('scanDddsSource — Fix round 2：Tailwind 字重工具类（同一元素）', () => {
  it('font-semibold 映射为 600（摘自 配料标识.tsx:22，此前误读作默认字重 400）', () => {
    const root = mkTmp('ddds-weight-semibold-')
    write(
      root,
      'src/components/配料标识/配料标识.tsx',
      [
        "export function 配料标识({ 文案 = '配料干净', onClick, className }: 配料标识Props) {",
        '  return (',
        '    <div',
        '      role="button"',
        '      onClick={onClick}',
        "      className={cn('relative inline-flex h-[18px] shrink-0 cursor-pointer items-start pl-[19px] pr-[2px] pt-[4px]', className)}",
        '    >',
        '      <span className="relative flex items-center gap-px text-light-white">',
        '        <span className="whitespace-nowrap text-center text-[12px] font-semibold leading-[13px]">{文案}</span>',
        '      </span>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo).toBeDefined()
    expect(typo!.value).toMatchObject({ fontWeight: 600, fontSize: 12, lineHeight: 13 })
    expect(typo!.key).toBe('PingFang SC|600|12|13|0')
  })

  it('font-medium 映射为 500（摘自 加购栏.tsx:38，此前误读作默认字重 400，误命中 text.standard.9）', () => {
    const root = mkTmp('ddds-weight-medium-')
    write(
      root,
      'src/components/加购栏/加购栏.tsx',
      [
        'export function 加购栏() {',
        '  return (',
        '    <span className="absolute left-[9px] top-[-8px] whitespace-nowrap rounded-[7px] rounded-bl-[2px] bg-accent-red-primary px-[3px] py-[2px] text-[9px] font-medium leading-[10px] text-light-white">',
        '      AI助手',
        '    </span>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontWeight: 500, fontSize: 9, lineHeight: 10 })
    expect(typo!.key).toBe('PingFang SC|500|9|10|0')
  })

  it('font-normal/font-thin/…/font-black 按 100…900 全量映射（合成用例，覆盖 8 个具名字重）', () => {
    const root = mkTmp('ddds-weight-scale-')
    const cases: [string, number][] = [
      ['thin', 100],
      ['extralight', 200],
      ['light', 300],
      ['normal', 400],
      ['medium', 500],
      ['semibold', 600],
      ['bold', 700],
      ['extrabold', 800],
      ['black', 900],
    ]
    write(
      root,
      'src/components/测试字重/测试字重.tsx',
      cases.map(([name], i) => `export const c${i} = <span className="text-[10px] leading-[12px] font-${name}" />`).join('\n') + '\n',
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')
    expect(typo).toHaveLength(cases.length)
    for (const [, weight] of cases) expect(typo.some((t) => (t.value as { fontWeight: number }).fontWeight === weight)).toBe(true)
  })

  it('同一元素上 className 的字重类 + style 的 fontSize 也要合并（摘自 NoticeBar.tsx:73-87 的 CTA 按钮）', () => {
    const root = mkTmp('ddds-weight-cross-attr-')
    write(
      root,
      'src/components/NoticeBar/NoticeBar.tsx',
      [
        'export function NoticeBar() {',
        '  return (',
        '    <button',
        '      className="flex-shrink-0 rounded-full px-3 text-white font-medium"',
        '      style={{',
        "        backgroundColor: '#00B740',",
        '        fontSize: 12,',
        '        height: 28,',
        "        border: 'none',",
        "        cursor: 'pointer',",
        "        whiteSpace: 'nowrap',",
        '      }}',
        '    >',
        '      按钮文案',
        '    </button>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo).toBeDefined()
    // className 的 font-medium 与 style 的 fontSize 分属两个不同的属性/扫描入口，字重要作为「本元素声明」
    // 合并进同一个组合样式，而不是被各自独立扫描成「有字号没字重」（按 400 兜底）与「有字重没字号」（不产出）
    expect(typo!.value).toMatchObject({ fontWeight: 500, fontSize: 12 })
  })
})

describe('scanDddsSource — Fix round 2：JSX 祖先字重继承', () => {
  it('祖先 className 的 font-bold（Tailwind 类）向下传给没有自己字重的子元素（摘自 价格/价格.tsx，即 exception.typography-inherited-weight-price-28 的成因）', () => {
    const root = mkTmp('ddds-inherit-price-')
    write(
      root,
      'src/components/价格/价格.tsx',
      [
        "const DDMC_SANS = \"DdmcSans, 'PingFang SC', sans-serif\"",
        '',
        'export function splitPrice(v: string): [string, string] {',
        "  const i = v.indexOf('.')",
        "  return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i)]",
        '}',
        '',
        'export function 价格({ 价格: value, 单位, 附加, className }: 价格Props) {',
        '  const [int, dec] = splitPrice(value)',
        '  return (',
        '    <div className={cn(\'inline-flex items-end gap-[6px] whitespace-nowrap\', className)}>',
        '      <div className="flex items-end">',
        '        <div className="flex items-baseline font-bold text-accent-red-primary" style={{ fontFamily: DDMC_SANS }}>',
        '          <span className="text-[16px] leading-[18px]">¥</span>',
        '          <span className="text-[28px] leading-[36px]">{int}</span>',
        '          {dec && <span className="text-[16px] leading-[18px]">{dec}</span>}',
        '        </div>',
        '        {单位 && <span className="pb-[5px] text-[14px] leading-[16px] text-dark-black50">{单位}</span>}',
        '      </div>',
        '      {附加 && <span className="pb-[5px] text-[14px] leading-[16px] text-dark-black50">{附加}</span>}',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')

    // 整数部分：28px/36px，字重继承自祖先 font-bold（700），不是自身默认的 400；
    // final-fix-D2：字族同样继承自祖先——祖先 style 对象的 fontFamily 是标识符 DDMC_SANS，
    // 解析后应为 'DdmcSans'，不再回落到缺省字族 'PingFang SC'（此前的 bug）
    const int = typo.find((t) => (t.value as { fontSize: number }).fontSize === 28)
    expect(int!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 28, lineHeight: 36 })
    expect(int!.key).toBe('DdmcSans|700|28|36|0')

    // ¥ 与小数部分：16px/18px，同一个 font-bold 祖先之下，也应继承 700 与字族 'DdmcSans'
    const yuanAndDec = typo.filter((t) => (t.value as { fontSize: number }).fontSize === 16)
    expect(yuanAndDec).toHaveLength(2)
    for (const t of yuanAndDec) expect(t.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, lineHeight: 18 })

    // 单位/附加：14px/16px，是 font-bold 祖先的兄弟节点（不在 DDMC_SANS 的 style 对象之内），
    // 不应该「继承」到字重或字族，仍是默认 400 / 缺省字族 'PingFang SC'
    const unitAndExtra = typo.filter((t) => (t.value as { fontSize: number }).fontSize === 14)
    expect(unitAndExtra).toHaveLength(2)
    for (const t of unitAndExtra) expect(t.value).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, lineHeight: 16 })
  })

  it('祖先 style 对象里的字面量 fontWeight（内联样式，非 Tailwind 类）同样向下传（摘自 商品卡片.tsx 的 价格大 子组件，即 exception.typography-inherited-weight-price-20 的成因）', () => {
    const root = mkTmp('ddds-inherit-productcard-')
    write(
      root,
      'src/components/商品卡片/商品卡片.tsx',
      [
        'function 价格大({ value, unit }: { value: string; unit: string }) {',
        "  const [整数, 小数] = value.split('.')",
        '  return (',
        "    <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>",
        '      <div style={{',
        "        display: 'flex',",
        "        alignItems: 'baseline',",
        '        color: accentRed.primary,',
        "        fontFamily: 'DdmcSans, sans-serif',",
        '        fontWeight: 700,',
        '      }}>',
        "        <span style={{ fontSize: 14, lineHeight: '16px', width: 8, textAlign: 'center' }}>¥</span>",
        "        <span style={{ fontSize: 20, lineHeight: '20px' }}>{整数}</span>",
        '        {小数 !== undefined && (',
        "          <span style={{ fontSize: 16, lineHeight: '18px' }}>.{小数}</span>",
        '        )}',
        '      </div>',
        '      <span style={{',
        '        fontSize: 11,',
        "        lineHeight: '14px',",
        '        color: dark.black50,',
        "        fontFamily: 'PingFang SC, sans-serif',",
        '        paddingTop: 4,',
        "        whiteSpace: 'nowrap',",
        '      }}>',
        '        {unit}',
        '      </span>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')

    // 整数部分：20px/20px，字重继承自祖先 style.fontWeight（700）；字族同样继承祖先的字面量 'DdmcSans, sans-serif'
    const int = typo.find((t) => (t.value as { fontSize: number }).fontSize === 20)
    expect(int!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 20, lineHeight: 20 })

    // ¥ 与小数部分同一祖先之下，字重与字族也应继承
    const yuan = typo.find((t) => (t.value as { fontSize: number }).fontSize === 14)
    expect(yuan!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 14, lineHeight: 16 })
    const dec = typo.find((t) => (t.value as { fontSize: number }).fontSize === 16)
    expect(dec!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 16, lineHeight: 18 })

    // 单位：11px，是祖先 fontWeight 节点的兄弟节点，不继承字重也不继承字族，只用自己的字面量 fontFamily
    const unit = typo.find((t) => (t.value as { fontSize: number }).fontSize === 11)
    expect(unit!.value).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 11, lineHeight: 14 })
  })

  it('子元素自己声明的字重优先于祖先继承（合成用例：祖先 font-bold，子元素自己是 font-medium）', () => {
    const root = mkTmp('ddds-inherit-override-')
    write(
      root,
      'src/components/测试覆盖/测试覆盖.tsx',
      [
        'export function 测试覆盖() {',
        '  return (',
        '    <div className="font-bold">',
        '      <span className="text-[12px] font-medium leading-[14px]">自己的字重</span>',
        '      <span className="text-[10px] leading-[12px]">继承祖先字重</span>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')
    const own = typo.find((t) => (t.value as { fontSize: number }).fontSize === 12)
    expect(own!.value).toMatchObject({ fontWeight: 500 }) // 自己的 font-medium，不被祖先的 font-bold 覆盖
    const inherited = typo.find((t) => (t.value as { fontSize: number }).fontSize === 10)
    expect(inherited!.value).toMatchObject({ fontWeight: 700 }) // 没有自己的字重，继承祖先的 font-bold
  })
})

describe('scanDddsSource — final-fix-B3：exclude 排除目录', () => {
  // B3（I5）：ddds 的 _draft 楼层与 iOS 系统组件 mockup（状态栏/HomeIndicator/键盘）不是产品 UI，
  // 不应该进入代理普查。exclude 是相对 dddsRoot 的路径列表，与 include 同一套写法
  it('exclude 命中的目录整体跳过，不影响 include 下其它目录的扫描', () => {
    const root = mkTmp('ddds-exclude-')
    write(root, 'src/blocks/_draft/紧凑搜索栏/index.tsx', "export const x = <div className=\"bg-[#FF3133]\" />")
    write(root, 'src/blocks/促销栏/index.tsx', "export const y = <div className=\"bg-[#00B740]\" />")
    const occ = scanDddsSource(root, ['src/blocks'], () => {}, ['src/blocks/_draft'])
    expect(occ.map((o) => o.key)).toEqual(['#00B740'])
  })

  it('可以同时排除多个目录（iOS mockup 组件：状态栏/HomeIndicator/键盘）', () => {
    const root = mkTmp('ddds-exclude-mockup-')
    write(root, 'src/components/状态栏/状态栏.tsx', "export const a = <div className=\"bg-[#FFFFFF]\" />")
    write(root, 'src/components/HomeIndicator/HomeIndicator.tsx', "export const b = <div className=\"bg-[#000000]\" />")
    write(root, 'src/components/键盘/键盘.tsx', "export const c = <div className=\"bg-[#F5F5F5]\" />")
    write(root, 'src/components/按钮/按钮.tsx', "export const d = <div className=\"bg-[#00B740]\" />")
    const occ = scanDddsSource(root, ['src/components'], () => {}, ['src/components/状态栏', 'src/components/HomeIndicator', 'src/components/键盘'])
    expect(occ.map((o) => o.key)).toEqual(['#00B740'])
  })

  it('不传 exclude 时行为不变（默认空数组，向后兼容）', () => {
    const root = mkTmp('ddds-exclude-default-')
    write(root, 'src/components/按钮/按钮.tsx', "export const x = <div className=\"bg-[#FF3133]\" />")
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.map((o) => o.key)).toEqual(['#FF3133'])
  })
})

describe('scanDddsSource — 边界情况', () => {
  it('ddds 根目录不存在时返回空数组，不报错', () => {
    const root = mkTmp('ddds-missing-')
    expect(scanDddsSource(join(root, '不存在的目录'), ['src/components'])).toEqual([])
  })

  it('include 指向的子目录不存在时跳过该目录，不影响其它目录', () => {
    const root = mkTmp('ddds-partial-')
    write(root, 'src/components/测试按钮/测试按钮.tsx', "export const x = <div className=\"bg-[#FF3133]\" />")
    const occ = scanDddsSource(root, ['src/components', 'src/blocks'])
    expect(occ).toHaveLength(1)
  })
})

describe('scanDddsSource — final-fix-B2：边框 shorthand（border / borderTop… / borderColor / borderWidth）', () => {
  // 摘自 金刚位/金刚位.tsx:58：纯字面量字符串，宽度、颜色都能取到
  it('border 纯字面量：解析出描边宽度与颜色', () => {
    const root = mkTmp('ddds-border-literal-')
    write(root, 'src/components/金刚位/金刚位.tsx', ['export function x() {', "  return <div style={{ border: '0.6px solid white' }} />", '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'size' && o.prop === 'strokeWeight')).toMatchObject({ value: 0.6 })
    expect(occ.find((o) => o.category === 'color' && o.prop === 'stroke')).toMatchObject({ key: '#FFFFFF' })
  })

  // 摘自 分段筛选器/分段筛选器.tsx:60、底部导航/底部导航.tsx:338 一类写法：模板字符串插值颜色是 token
  // 引用，宽度仍是静态文本，应该能取到宽度、但不猜颜色
  it('borderTop 模板字符串插值颜色（token）时：只取宽度，颜色不猜测', () => {
    const root = mkTmp('ddds-border-template-')
    write(
      root,
      'src/components/分段筛选器/分段筛选器.tsx',
      ['import { dark } from "@/tokens/colors"', 'export function x() {', '  return <div style={{ borderBottom: `0.5px solid ${dark.black10}` }} />', '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'size' && o.prop === 'strokeWeight')).toMatchObject({ value: 0.5 })
    expect(occ.filter((o) => o.category === 'color' && o.prop === 'stroke')).toHaveLength(0)
  })

  // 摘自 商品卡片/商品卡片.tsx:189：无插值的模板字符串（NoSubstitutionTemplateLiteral），整串都是字面量
  it('border 用无插值模板字符串写整串字面量时：宽度与颜色都能取到', () => {
    const root = mkTmp('ddds-border-template-literal-')
    write(
      root,
      'src/components/商品卡片/商品卡片.tsx',
      ['export function x() {', '  return <div style={{ border: `0.5px solid rgba(255,51,51,0.3)` }} />', '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'size' && o.prop === 'strokeWeight')).toMatchObject({ value: 0.5 })
    expect(occ.find((o) => o.category === 'color' && o.prop === 'stroke')).toMatchObject({ key: '#FF3333@0.3' })
  })

  // 摘自 Menu/Menu.tsx:22：颜色是 transparent，只有宽度有意义
  it('borderLeft 颜色是 transparent 时：只记宽度，不记颜色', () => {
    const root = mkTmp('ddds-border-transparent-')
    write(root, 'src/components/Menu/Menu.tsx', ['export function x() {', "  return <div style={{ borderLeft: '7px solid transparent' }} />", '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'size' && o.prop === 'strokeWeight')).toMatchObject({ value: 7 })
    expect(occ.filter((o) => o.category === 'color')).toHaveLength(0)
  })

  it('border: none 不产生任何取值（沿用既有的排除规则）', () => {
    const root = mkTmp('ddds-border-none-')
    write(root, 'src/components/测试无边框/测试无边框.tsx', ["export const x = <div style={{ border: 'none' }} />", ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'size' || o.category === 'color')).toHaveLength(0)
  })

  it('borderColor / borderWidth 独立声明时也能取到（合成用例，ddds 目前没有真实用例，按方案要求补上通用写法）', () => {
    const root = mkTmp('ddds-border-color-width-')
    write(
      root,
      'src/components/测试边框属性/测试边框属性.tsx',
      ['export function x() {', "  return <div style={{ borderColor: '#E6E6E6', borderWidth: 1 }} />", '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'color' && o.prop === 'stroke')).toMatchObject({ key: '#E6E6E6' })
    expect(occ.find((o) => o.category === 'size' && o.prop === 'strokeWeight')).toMatchObject({ value: 1 })
  })
})

describe('scanDddsSource — final-fix-B2：solid background', () => {
  // 摘自 底部导航/底部导航.tsx:337：background 是纯色字面量，此前 handleStyleObject 的 switch 里
  // 没有 background 这个 key（只认 color/backgroundColor），整条丢失
  it('background 纯色字面量记为 fill', () => {
    const root = mkTmp('ddds-bg-solid-')
    write(root, 'src/components/底部导航/底部导航.tsx', ['export function x() {', "  return <div style={{ background: '#F7F7F7' }} />", '}', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.find((o) => o.category === 'color' && o.prop === 'fill')).toMatchObject({ key: '#F7F7F7' })
  })

  it('background 是渐变字符串时不重复记成纯色（渐变已经由 scanGradients 单独处理）', () => {
    const root = mkTmp('ddds-bg-gradient-')
    write(
      root,
      'src/components/测试背景渐变/测试背景渐变.tsx',
      ["export const x = <div style={{ background: 'linear-gradient(90deg, #FF8080 0%, #FF3133 100%)' }} />", ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'color' && o.prop === 'fill')).toHaveLength(0)
    expect(occ.filter((o) => o.category === 'gradient')).toHaveLength(1)
  })
})

describe('scanDddsSource — final-fix-B2：columnGap / rowGap', () => {
  // 摘自 配料营养/index.tsx:121：flexWrap 布局用 columnGap/rowGap 分别控制主轴/交叉轴间距，
  // 此前只认 gap，这两个属性完全不识别
  it('columnGap 与 rowGap 各自记一条 spacing 取值', () => {
    const root = mkTmp('ddds-column-row-gap-')
    write(
      root,
      'src/blocks/配料营养/index.tsx',
      ['export function x() {', "  return <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 18, rowGap: 6 }} />", '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const spacing = occ.filter((o) => o.category === 'spacing')
    expect(spacing.find((o) => o.prop === 'columnGap')).toMatchObject({ value: 18 })
    expect(spacing.find((o) => o.prop === 'rowGap')).toMatchObject({ value: 6 })
  })
})

describe('scanDddsSource — final-fix-B2：未标注类型的 as const 样式对象', () => {
  // 摘自 配料营养/index.tsx:43：const 标题样式 = { ... } as const，没有 CSSProperties 类型标注，
  // 通过 style={标题样式} 使用；此前 childInStyle 只认「有类型标注」与 JSX style 属性两种情况，
  // 这类未标注的 as const 对象整条扫描不到（:715-716）
  it('const X = {...} as const 的字面量属性按样式对象扫描', () => {
    const root = mkTmp('ddds-as-const-')
    write(
      root,
      'src/blocks/配料营养/index.tsx',
      [
        "import { dark } from '@/tokens/colors'",
        "const 标题样式 = { flex: 1, minWidth: 0, fontSize: 16, lineHeight: '18px', color: dark.black90 } as const",
        'function 列() {',
        '  return <div style={标题样式}>头</div>',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo).toBeDefined()
    expect(typo!.value).toMatchObject({ fontSize: 16, lineHeight: 18 })
  })
})

describe('scanDddsSource — final-fix-B2：具名 leading 工具类（行高倍数）', () => {
  // 摘自 商品图标签-单/商品图标签-单.tsx:29：'text-[10px] font-medium leading-none'，
  // leading-none 此前不在任何分支的识别范围内（:584），被静默忽略
  it('leading-none 等具名行高工具类按字号倍数换算', () => {
    const root = mkTmp('ddds-leading-none-')
    write(
      root,
      'src/components/商品图标签-单/商品图标签-单.tsx',
      ["export const x = <span className=\"text-[10px] font-medium leading-none\" />", ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    // leading-none = 1 倍字号 = 10px
    expect(typo!.value).toMatchObject({ fontWeight: 500, fontSize: 10, lineHeight: 10 })
  })

  it('leading-tight/snug/normal/relaxed/loose 按 Tailwind 默认倍数换算（合成用例，覆盖全部具名档位）', () => {
    const root = mkTmp('ddds-leading-scale-')
    const cases: [string, number][] = [
      ['tight', 12.5],
      ['snug', 13.75],
      ['normal', 15],
      ['relaxed', 16.25],
      ['loose', 20],
    ]
    write(
      root,
      'src/components/测试行高具名/测试行高具名.tsx',
      cases.map(([name], i) => `export const c${i} = <span className="text-[10px] leading-${name}" />`).join('\n') + '\n',
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')
    for (const [, lh] of cases) expect(typo.some((t) => (t.value as { lineHeight: number }).lineHeight === lh)).toBe(true)
  })
})

describe('scanDddsSource — final-fix-B2：<b>/<strong> 隐含粗体', () => {
  // 摘自 预估价明细/index.tsx:25：<b style={{ fontFamily: DDMC_SANS, fontSize: 20 }}>；<b> 标签本身
  // 隐含粗体，没有额外的 font-bold 类或 fontWeight 声明，此前一律按缺省值 400 记账
  it('<b> 标签在没有自己声明字重时，隐含 700', () => {
    const root = mkTmp('ddds-b-tag-')
    write(
      root,
      'src/blocks/预估价明细/index.tsx',
      [
        "const DDMC_SANS = 'DdmcSans, sans-serif'",
        'function x({ m }: { m: { 预估价: string } }) {',
        '  return <p>预估单价 <b style={{ fontFamily: DDMC_SANS, fontSize: 20 }}>¥{m.预估价}</b></p>',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontWeight: 700, fontSize: 20 })
  })

  it('<strong> 标签同样隐含 700；自己声明的字重优先（合成用例）', () => {
    const root = mkTmp('ddds-strong-tag-')
    write(root, 'src/components/测试strong/测试strong.tsx', ['export const a = <strong style={{ fontSize: 12 }}>粗体</strong>', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontWeight: 700, fontSize: 12 })
  })

  it('<b> 自己声明字重时，不被隐含粗体覆盖（合成用例）', () => {
    const root = mkTmp('ddds-b-own-weight-')
    write(root, 'src/components/测试b自定义/测试b自定义.tsx', ['export const a = <b className="font-medium" style={{ fontSize: 12 }}>文字</b>', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontWeight: 500, fontSize: 12 })
  })
})

describe('scanDddsSource — final-fix-B2：字号（与行高）随祖先继承', () => {
  // 摘自 配料营养/index.tsx:47-51（列容器自己声明 fontSize:14，两个子 div 各自只有 lineHeight，
  // 没有自己的字号）：此前 emitTypography 只有 bag.fontSize 才会继续，子节点因为没有字号被整条跳过
  // （:397），真实的 14/18 组合样式消失
  it('子节点没有自己的字号时，继承最近声明了字号的 JSX 祖先（配料营养「列」场景）', () => {
    const root = mkTmp('ddds-fontsize-inherit-liezu-')
    write(
      root,
      'src/blocks/配料营养/index.tsx',
      [
        'function 列({ 头 }: { 头: string }) {',
        '  return (',
        "    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 14, textAlign: 'center' }}>",
        "      <div style={{ height: 36, display: 'flex', alignItems: 'center', lineHeight: '18px', whiteSpace: 'pre-line' }}>{头}</div>",
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.filter((o) => o.category === 'typography')
    expect(typo.some((t) => (t.value as { fontSize: number; lineHeight: number | string }).fontSize === 14 && (t.value as { lineHeight: number }).lineHeight === 18)).toBe(
      true,
    )
  })

  // 摘自 评价区/index.tsx:124-127（父 div 声明 fontSize:12，两个子 span 各自只有 lineHeight）
  it('两个子 span 没有自己的字号时，各自继承祖先的字号、保留各自的行高（评价区场景）', () => {
    const root = mkTmp('ddds-fontsize-inherit-pingjia-')
    write(
      root,
      'src/blocks/评价区/index.tsx',
      [
        "function x({ r }: { r: { 日期: string; 点赞数: string } }) {",
        '  return (',
        "    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>",
        "      <span style={{ lineHeight: '14px' }}>{r.日期}</span>",
        "      <span style={{ lineHeight: '16px' }}>{r.点赞数}</span>",
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.filter((o) => o.category === 'typography')
    expect(typo.some((t) => (t.value as { fontSize: number; lineHeight: number }).fontSize === 12 && (t.value as { lineHeight: number }).lineHeight === 14)).toBe(true)
    expect(typo.some((t) => (t.value as { fontSize: number; lineHeight: number }).fontSize === 12 && (t.value as { lineHeight: number }).lineHeight === 16)).toBe(true)
  })
})

describe('scanDddsSource — final-fix-B2 验证过程中发现：lineHeight: 0 是布局技巧，不是真的 0 倍行高', () => {
  // 摘自 配料营养/index.tsx:102-110（配料表说明 icon 的零宽锚点）：<p style={{ fontSize: 14, ... }}>
  // 内部嵌套的 <span style={{ ..., lineHeight: 0 }}>，是「零宽度容器叠放绝对定位 icon」的常见 CSS 技巧，
  // 不是想要「行高为字号的 0 倍」。final-fix-B2 加了字号祖先继承后，这个本来因为没有自己的字号被跳过的
  // span，现在会继承 <p> 的 fontSize:14，让这条本不该存在的取值浮出水面（按规则算出 lineHeight:0，
  // 与设计上下文里 leading-[0] 占位值同理，不该被当成真的取值）——用真实结构复现，加 >0 保护
  it('内联样式对象里裸数字 lineHeight: 0（非字符串）不产生行高，继承到的字号也不应该借着它凑出一条假取值', () => {
    const root = mkTmp('ddds-lh-zero-')
    write(
      root,
      'src/blocks/配料营养/index.tsx',
      [
        'export function x() {',
        '  return (',
        "    <p style={{ fontSize: 14, lineHeight: '22px' }}>",
        '      配料',
        '      <span style={{ position: \'relative\' }}>',
        "        <span data-hint-icon style={{ position: 'absolute', left: 0, top: 0, width: 6, height: 6, lineHeight: 0 }} />",
        '      </span>',
        '    </p>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.filter((o) => o.category === 'typography')
    // 只有 <p> 自己的组合样式（14/22），零宽锚点 span 不应该产生 lineHeight:0 的那一条
    expect(typo.some((t) => (t.value as { lineHeight: number | string }).lineHeight === 0)).toBe(false)
  })

  it('style 字符串形式 lineHeight: "0px" 同样不产生行高（合成用例，覆盖字符串分支）', () => {
    const root = mkTmp('ddds-lh-zero-str-')
    write(
      root,
      'src/components/测试零行高/测试零行高.tsx',
      ['export function x() {', "  return <p style={{ fontSize: 14 }}><span style={{ lineHeight: '0px' }} /></p>", '}', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')
    expect(typo.some((t) => (t.value as { lineHeight: number | string }).lineHeight === 0)).toBe(false)
  })
})

describe('scanDddsSource — final-fix-B2：未标注字族兜底为应用默认字体', () => {
  // 方案：ddds 全局默认字体是 PingFang SC（tailwind.config.js 的 fontFamily.sans 首项、
  // globals.css body 的 font-family 首项），没有显式声明字族时不应该记成语义不明的 'unknown'——
  // 那样会和 dc 来源里显式声明 PingFang SC 的同款文字样式被拆成两条 key
  it('没有声明字族、也没有祖先字族时，兜底为 PingFang SC 而不是 unknown', () => {
    const root = mkTmp('ddds-family-default-')
    write(root, 'src/components/测试字族默认/测试字族默认.tsx', ['export const a = <span className="text-[12px] leading-[14px]" />', ''].join('\n'))
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontFamily: 'PingFang SC' })
    expect(typo!.key).toBe('PingFang SC|400|12|14|0')
  })
})

describe('scanDddsSource — final-fix-D2：标识符引用同文件 const 字面量常量（fontFamily）', () => {
  // final-fix-D2（Track D2 简报 / final-fix-D-report.md「未注册例外、已报告的适配器局限」）：
  // 此前 directLiteral 遇到标识符（如 `const DDMC_SANS = "DdmcSans, 'PingFang SC', sans-serif"`
  // 之后 `style={{ fontFamily: DDMC_SANS }}`）一律返回 null，字族因此被跳过、回落到
  // DDDS_DEFAULT_FONT_FAMILY（'PingFang SC'），而不是 DDMC_SANS 解析后应有的 'DdmcSans'——
  // 产出的文字样式 key 与真实字族不符，命中不到已存在的 text.price.*/review-area.rate-value-text/
  // member-badge.number-text 设计变量。下面两个用例摘自 评价区/index.tsx:38、:72——style 对象自己
  // 就声明了 fontSize/fontWeight，不依赖祖先继承，直接验证 handleStyleObject 对 TYPO_KEYS 的标识符解析。
  it('style 对象自带 fontSize/fontWeight，fontFamily 用标识符引用同文件 const 字符串（摘自 评价区/index.tsx:38，member-badge.number-text 的成因）', () => {
    const root = mkTmp('ddds-const-fontfamily-badge-')
    write(
      root,
      'src/blocks/评价区/index.tsx',
      [
        "const DDMC_SANS = \"DdmcSans, 'PingFang SC', sans-serif\"",
        'function 会员年限({ 数字 }: { 数字: string }) {',
        '  return (',
        '    <span style={{ fontFamily: DDMC_SANS, fontWeight: 700, fontSize: 9, lineHeight: \'8px\', letterSpacing: 0.63 }}>{数字}</span>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 9, lineHeight: 8, letterSpacing: 0.63 })
    expect(typo!.key).toBe('DdmcSans|700|9|8|0.63')
  })

  it('style 对象自带 fontSize/fontWeight，fontFamily 用标识符引用同文件 const 字符串（摘自 评价区/index.tsx:72，review-area.rate-value-text 的成因）', () => {
    const root = mkTmp('ddds-const-fontfamily-rate-')
    write(
      root,
      'src/blocks/评价区/index.tsx',
      [
        "const DDMC_SANS = \"DdmcSans, 'PingFang SC', sans-serif\"",
        'function x({ 好评率 }: { 好评率: string }) {',
        '  return (',
        "    <span style={{ marginLeft: 3, fontFamily: DDMC_SANS, fontSize: 13, lineHeight: '18px', fontWeight: 500 }}>{好评率}</span>",
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/blocks'])
    const typo = occ.find((o) => o.category === 'typography')
    expect(typo!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 500, fontSize: 13, lineHeight: 18 })
    expect(typo!.key).toBe('DdmcSans|500|13|18|0')
  })

  // 摘自 优惠券卡片/优惠券卡片.tsx:53-55：祖先 div 只声明 fontFamily（标识符）+ font-bold（Tailwind
  // 类），子 span 各自只有 className 的字号/行高、没有自己的 fontFamily——必须靠 ownFontCtx 正确
  // 解析祖先的标识符 fontFamily 并向下传递，子节点才能拿到 'DdmcSans' 而不是回落到缺省字族。
  it('祖先 style 对象的 fontFamily 用标识符引用，向下传给没有自己字族的子元素（摘自 优惠券卡片/优惠券卡片.tsx:53-55，text.price.14/36 的成因）', () => {
    const root = mkTmp('ddds-const-fontfamily-coupon-')
    write(
      root,
      'src/components/优惠券卡片/优惠券卡片.tsx',
      [
        "const DDMC_SANS = \"DdmcSans, 'PingFang SC', sans-serif\"",
        'export function 优惠券卡片({ 面额 }: { 面额: string }) {',
        '  return (',
        '    <div className="relative flex min-h-[99px] w-[102px] shrink-0 flex-col items-center justify-center gap-[3px] px-[9px]">',
        '      <div className="flex items-end justify-center font-bold" style={{ fontFamily: DDMC_SANS }}>',
        '        <span className="pb-[6px] text-[14px] leading-[16px]">¥</span>',
        '        <span className="text-[36px] leading-[44px]">{面额}</span>',
        '      </div>',
        '    </div>',
        '  )',
        '}',
        '',
      ].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.filter((o) => o.category === 'typography')
    const yuan = typo.find((t) => (t.value as { fontSize: number }).fontSize === 14)
    expect(yuan!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 14, lineHeight: 16 })
    const big = typo.find((t) => (t.value as { fontSize: number }).fontSize === 36)
    expect(big!.value).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 36, lineHeight: 44 })
  })

  it('引用不到同文件字面量 const 的标识符仍保持现状——跳过该属性、字族回落缺省值（合成用例：标识符从未声明）', () => {
    const root = mkTmp('ddds-const-fontfamily-unresolved-')
    write(
      root,
      'src/components/测试未声明常量/测试未声明常量.tsx',
      ['export const a = <span style={{ fontFamily: NEVER_DECLARED, fontSize: 12, lineHeight: \'14px\' }}>x</span>', ''].join('\n'),
    )
    const occ = scanDddsSource(root, ['src/components'])
    const typo = occ.find((o) => o.category === 'typography')
    // 标识符解析不到字面量常量：与今天的行为一致，fontFamily 这个属性被跳过，回落到缺省字族
    expect(typo!.value).toMatchObject({ fontFamily: 'PingFang SC', fontSize: 12, lineHeight: 14 })
  })
})
