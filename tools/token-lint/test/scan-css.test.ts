import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import { scanCss } from '../src/scan-css.js'

const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))
const scan = (css: string, primitives: Set<string> | null = null) =>
  scanCss('x.css', css, cfg, primitives).map((v) => `${v.rule}:${v.text}@${v.line}`)

describe('scanCss', () => {
  it('声明里的颜色与长度；0、百分比、变量放行；注释与媒体查询不算', () => {
    const css =
      '/* #fff 12px */\n' +
      '.a { color: #fff; padding: 12px; margin: 0; width: 50%; --adm-color-primary: var(--color-brand-default); }\n' +
      '@media (min-width: 375px) { .b { gap: var(--space-3); } }'
    expect(scan(css)).toEqual(['TL_COLOR:#fff@2', 'TL_LENGTH:12px@2'])
  })

  it('@apply 里的任意值、引用原始值', () => {
    expect(scan('.a { @apply p-[3px]; }')).toEqual(['TL_ARBITRARY:p-[3px]@1'])
    expect(scan('.a { color: var(--color-green-500); }', new Set(['--color-green-500']))).toEqual(['TL_PRIMITIVE:--color-green-500@1'])
  })

  it('@apply 里的 Tailwind 裸值工具类；豁免值放行', () => {
    expect(scan('.a { @apply opacity-37; }')).toEqual(['TL_BARE:opacity-37@1'])
    expect(scan('.a { @apply border-0; }')).toEqual([])
  })

  it('@apply 支持 Tailwind v4 语法：结尾 !important、任意值修饰符', () => {
    expect(scan('.a { @apply p-[3px]!; }')).toEqual(['TL_ARBITRARY:p-[3px]!@1'])
    expect(scan('.a { @apply bg-brand/[0.37]; }')).toEqual(['TL_ARBITRARY:bg-brand/[0.37]@1'])
  })

  it('选择器里的冒号、井号、带单位的属性值不算违规', () => {
    expect(scan('.a:hover,\n#fff {\n  color: var(--c);\n}')).toEqual([])
    expect(scan('.card:not([data-size="16px"]) {\n  color: var(--c);\n}')).toEqual([])
    const css = '.a:hover,\n#fff {\n  color: var(--c);\n}\n.b { padding: 12px; }'
    expect(scan(css)).toEqual(['TL_LENGTH:12px@5'])
  })

  it('颜色属性即使值不是 hex/颜色函数（如颜色关键字）也拦截，除非引用变量', () => {
    expect(scan('.a { color: red; }')).toEqual(['TL_COLOR:red@1'])
    expect(scan('.a { background-color: red; }')).toEqual(['TL_COLOR:red@1'])
    expect(scan('.a { border-top-color: red; }')).toEqual(['TL_COLOR:red@1'])
    expect(scan('.a { color: var(--color-text-primary); }')).toEqual([])
    expect(scan('.a { color: currentColor; }')).toEqual([])
  })

  it('background/background-image 以 url( 开头的值不算颜色', () => {
    expect(scan(".a { background: url('brand-red.png'); }")).toEqual([])
    expect(scan(".a { background-image: url('brand-red.png'); }")).toEqual([])
  })

  it('不在无单位清单里的属性，裸数字（无单位）也算写死数值：z-index、opacity、font-weight、line-height', () => {
    expect(scan('.a { z-index: 5; }')).toEqual(['TL_LENGTH:5@1'])
    expect(scan('.a { opacity: 0.5; }')).toEqual(['TL_LENGTH:0.5@1'])
    expect(scan('.a { font-weight: 700; }')).toEqual(['TL_LENGTH:700@1'])
    expect(scan('.a { line-height: 1.5; }')).toEqual(['TL_LENGTH:1.5@1'])
    expect(scan('.a { z-index: 0; }')).toEqual([])
    expect(scan('.a { z-index: var(--z-modal); }')).toEqual([])
  })

  it('无单位清单里的属性，裸数字放行', () => {
    expect(scan('.a { flex: 1; }')).toEqual([])
    expect(scan('.a { order: 2; }')).toEqual([])
  })

  it('自定义属性（--x）只按通用取值规则检查，不套用属性专属规则（颜色属性名单、无单位清单）', () => {
    expect(scan('.a { --my-count: 3; }')).toEqual([])
    expect(scan('.a { --my-color: #fff; }')).toEqual(['TL_COLOR:#fff@1'])
    expect(scan('.a { --my-gap: 12px; }')).toEqual(['TL_LENGTH:12px@1'])
  })

  it('@font-face 声明块整体放行：font-weight/src url() 等描述符不支持 var()，写死是唯一合法写法（阶段 1 任务 2）', () => {
    const css =
      "@font-face {\n  font-family: 'DdmcSans';\n  src: url('./assets/fonts/DdmcSans-Medium.otf') format('opentype');\n  font-weight: 500;\n  font-style: normal;\n}\n" +
      "@font-face {\n  font-family: 'DdmcSans';\n  src: url('./assets/fonts/DdmcSans-Bold.otf') format('opentype');\n  font-weight: 700;\n  font-style: normal;\n}\n"
    expect(scan(css)).toEqual([])
  })

  it('@font-face 之外的普通规则仍然照常检查，不会被 @font-face 的豁免连累（行号也保持不变）', () => {
    const css = "@font-face {\n  font-family: 'X';\n  src: url('x.otf');\n  font-weight: 500;\n}\n.a { font-weight: 700; }"
    expect(scan(css)).toEqual(['TL_LENGTH:700@6'])
  })
})
