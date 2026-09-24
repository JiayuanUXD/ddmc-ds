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

  it('style 里写死的数字与长度；无单位属性、百分比、0 放行', () => {
    expect(scan("const a = <div style={{ padding: 12, flex: 1, width: '100%', top: '-26.08%', margin: 0 }} />")).toEqual(['TL_LENGTH:12'])
    expect(scan('const a = <div style={{ marginTop: -4 }} />')).toEqual(['TL_LENGTH:-4'])
    expect(scan("const a = <div style={{ border: '1px solid var(--color-border-default)' }} />")).toEqual(['TL_LENGTH:1px'])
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
