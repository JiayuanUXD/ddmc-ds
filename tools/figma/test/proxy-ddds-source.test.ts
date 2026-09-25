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
    expect(typo!.value).toMatchObject({ fontFamily: 'unknown', fontWeight: 400, fontSize: 14, lineHeight: 18, letterSpacing: 0 })
    expect(typo!.key).toBe('unknown|400|14|18|0')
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
    expect(typo!.value).toMatchObject({ fontFamily: 'unknown', fontWeight: 400, fontSize: 14, lineHeight: 18, letterSpacing: 0.5 })

    expect(occ.find((o) => o.category === 'opacity')).toMatchObject({ prop: 'layer', key: '0.6', value: 0.6 })

    const shadow = occ.find((o) => o.category === 'shadow')
    expect(shadow!.value).toMatchObject({ type: 'DROP_SHADOW', x: 0, y: 2, blur: 8, spread: 0, color: { hex: '#000000', alpha: 0.12 } })
  })

  it('负值 margin 是有意为之的写法，予以保留；0 值不计入', () => {
    const root = mkTmp('ddds-margin-')
    write(
      root,
      'src/components/测试外边距/测试外边距.tsx',
      ['export function 测试外边距() {', "  return <div style={{ margin: '0 -9px', padding: 0 }} />", '}', ''].join('\n'),
    )

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ).toHaveLength(2)
    expect(occ.find((o) => o.prop === 'marginLeft')).toMatchObject({ value: -9 })
    expect(occ.find((o) => o.prop === 'marginRight')).toMatchObject({ value: -9 })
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
    expect(typo!.key).toBe('unknown|400|14|18|0')
    expect(typo!.source.frameName).toBe('src/components/测试样式/测试样式.css')
  })

  it('引用 CSS 自定义属性（var(--x)）的声明不计入', () => {
    const root = mkTmp('ddds-css-var-')
    write(root, 'src/components/测试变量/测试变量.css', ['.card {', '  color: var(--brand-color);', '  padding: 12px;', '}', ''].join('\n'))

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.filter((o) => o.category === 'color')).toHaveLength(0)
    expect(occ.filter((o) => o.category === 'spacing')).toHaveLength(4)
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
  it('跳过 __tests__ 目录与 .test./.demo. 文件，只扫描真实源码', () => {
    const root = mkTmp('ddds-skip-')
    write(root, 'src/components/测试跳过/__tests__/深层.tsx', "export const x = <div style={{ color: '#FF0000' }} />")
    write(root, 'src/components/测试跳过/测试跳过.test.tsx', "export const y = <div style={{ color: '#00FF00' }} />")
    write(root, 'src/components/测试跳过/测试跳过.tsx', "export const z = <div style={{ color: '#0000FF' }} />")

    const occ = scanDddsSource(root, ['src/components'])
    expect(occ.map((o) => o.key)).toEqual(['#0000FF'])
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
