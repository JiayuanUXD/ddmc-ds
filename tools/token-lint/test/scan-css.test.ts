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

  it('选择器里的冒号、井号、带单位的属性值不算违规', () => {
    expect(scan('.a:hover,\n#fff {\n  color: red;\n}')).toEqual([])
    expect(scan('.card:not([data-size="16px"]) {\n  color: var(--c);\n}')).toEqual([])
    const css = '.a:hover,\n#fff {\n  color: red;\n}\n.b { padding: 12px; }'
    expect(scan(css)).toEqual(['TL_LENGTH:12px@5'])
  })
})
