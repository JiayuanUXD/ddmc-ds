import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import { scanTs } from '../src/scan-ts.js'

const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))
const scan = (code: string, primitives: Set<string> | null = null) =>
  scanTs('x.tsx', code, cfg, primitives).map((v) => `${v.rule}:${v.text}`)

describe('scanTs', () => {
  it('className 里的 Tailwind 任意值', () => {
    expect(scan('const a = <div className="p-[13px] bg-brand" />')).toEqual(['TL_ARBITRARY:p-[13px]'])
    expect(scan('const a = <div className={`p-[2px] ${x}`} />')).toEqual(['TL_ARBITRARY:p-[2px]'])
  })

  it('className 里的 Tailwind 裸值工具类；主题命名类与豁免值放行', () => {
    expect(scan('const a = <div className="opacity-37 flex" />')).toEqual(['TL_BARE:opacity-37'])
    expect(scan('const a = <div className="hover:border-3" />')).toEqual(['TL_BARE:hover:border-3'])
    expect(scan('const a = <div className={`-rotate-45 ${x}`} />')).toEqual(['TL_BARE:-rotate-45'])
    expect(scan('const a = <div className="border-0 z-overlay opacity-disabled" />')).toEqual([])
  })

  it('style 里写死的数字与长度；无单位属性、百分比、0 放行', () => {
    expect(scan("const a = <div style={{ padding: 12, flex: 1, width: '100%', top: '-26.08%', margin: 0 }} />")).toEqual(['TL_LENGTH:12'])
    expect(scan('const a = <div style={{ marginTop: -4 }} />')).toEqual(['TL_LENGTH:-4'])
    expect(scan("const a = <div style={{ border: '1px solid var(--color-border-default)' }} />")).toEqual(['TL_LENGTH:1px'])
  })

  it('条件、运算里的样式数字：三元、空值合并、加法、括号里的负号', () => {
    expect(scan('const a = <div style={{ height: lg ? 48 : 36 }} />')).toEqual(['TL_LENGTH:48', 'TL_LENGTH:36'])
    expect(scan('const a = <div style={{ width: w ?? 24 }} />')).toEqual(['TL_LENGTH:24'])
    expect(scan('const a = <div style={{ width: base + 4 }} />')).toEqual(['TL_LENGTH:4'])
    expect(scan('const a = <div style={{ marginTop: -(8) }} />')).toEqual(['TL_LENGTH:8'])
  })

  it('数组下标与函数调用参数里的数字不算样式写死值', () => {
    expect(scan('const a = <div style={{ width: arr[0] }} />')).toEqual([])
    expect(scan('const a = <div style={{ width: Math.max(1, x) }} />')).toEqual([])
  })

  it('无单位属性即使写在运算里也放行', () => {
    expect(scan('const a = <div style={{ flex: on ? 1 : 2 }} />')).toEqual([])
  })

  it('WebkitLineClamp、lineClamp 是无单位属性，裸数字放行', () => {
    expect(scan('const a = <div style={{ WebkitLineClamp: 3, lineClamp: 2 }} />')).toEqual([])
  })

  it('颜色：字面量一律拦截；颜色属性不用变量也拦截', () => {
    expect(scan("const c = '#F7F7F7'")).toEqual(['TL_COLOR:#F7F7F7'])
    expect(scan("const a = <div style={{ color: 'red' }} />")).toEqual(['TL_COLOR:red'])
    expect(scan("const a = <div style={{ color: 'var(--color-text-primary)', background: 'transparent' }} />")).toEqual([])
  })

  it('注释、导入路径、普通文案里的数值不算；整串长度字面量算', () => {
    expect(scan("// Figma 里是 #F7F7F7\nimport './a.css'\nconst label = '宽 375px 的屏'")).toEqual([])
    expect(scan("const w = '375px'")).toEqual(['TL_LENGTH:375px'])
  })

  it('CSSProperties 类型的对象按样式检查', () => {
    expect(scan("import type { CSSProperties } from 'react'\nconst s: CSSProperties = { gap: 8 }")).toEqual(['TL_LENGTH:8'])
  })

  it('变量名形如 styles/Styles 的对象字面量按样式检查，包括嵌套对象', () => {
    expect(scan('const styles = { card: { padding: 12 } }')).toEqual(['TL_LENGTH:12'])
    expect(scan('const cardStyles = { padding: 12 }')).toEqual(['TL_LENGTH:12'])
    expect(scan('const buttonStyle = { gap: 8 }')).toEqual(['TL_LENGTH:8'])
    expect(scan('const notAStyleThing = { padding: 12 }')).toEqual([])
  })

  it('声明返回类型为 CSSProperties 的函数，其返回的对象字面量按样式检查', () => {
    expect(scan('function getStyle(): CSSProperties { return { padding: 8 } }')).toEqual(['TL_LENGTH:8'])
    expect(scan('const getStyle = (): CSSProperties => ({ padding: 8 })')).toEqual(['TL_LENGTH:8'])
  })

  it('声明返回类型为 CSSProperties 的箭头函数，块语句体（{ return {...} }，而不是表达式体）里的写死值同样按样式检查（final-fix E4）', () => {
    // 用裸数字（而非带单位的字符串）才能真正验证「块语句体箭头函数」这条上下文传播路径：
    // 带单位的整串长度字符串（如 '12px'）不管在不在样式上下文里都会被 isWholeLength 拦下
    // （见 checkString 里 `inStyle || isWholeLength(trimmed)`），换成数字字面量后只有
    // checkStyleNumber 在 inStyle 为 true 时才会报，能真正区分"箭头函数块语句体的 return
    // 有没有被正确识别为样式上下文"这件事本身。
    expect(scan('const getStyle = (): CSSProperties => { return { padding: 8 } }')).toEqual(['TL_LENGTH:8'])
    // 同时保留任务书给出的原始例子（带单位字符串），确认它也确实被拦下——只是不能单独作为
    // 本条回归的判别依据。
    expect(scan("const s = (): CSSProperties => { return { width: '12px' } }")).toEqual(['TL_LENGTH:12px'])
  })

  it('声明返回 CSSProperties 的函数：只有被 return 的表达式才算样式上下文，函数体里其余局部变量不算', () => {
    expect(scan('function getStyle(): CSSProperties { const meta = { retries: 1, weight: 3 }; return { padding: 12 } }')).toEqual([
      'TL_LENGTH:12',
    ])
  })

  it('引用原始值：var() 与 Tailwind (--x) 写法', () => {
    const primitives = new Set(['--color-green-500'])
    const code = 'const a = <div style={{ color: \'var(--color-green-500)\' }} className="bg-(--color-green-500)" />'
    expect(scan(code, primitives)).toEqual(['TL_PRIMITIVE:--color-green-500', 'TL_PRIMITIVE:--color-green-500'])
  })

  it('报告行号与列号', () => {
    const [v] = scanTs('x.tsx', "const a = 1\nconst c = '#FFF'", cfg, null)
    expect([v.line, v.column]).toEqual([2, 11])
  })
})
