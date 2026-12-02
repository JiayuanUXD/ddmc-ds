import { describe, expect, it } from 'vitest'
import { scopeSdkCss } from './scope-css.js'

describe('scopeSdkCss', () => {
  it('将 :root body 替换为作用域容器', () => {
    const input = ':root body{font:var(--text-standard-14);color:var(--color-text-primary)}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root{')
    expect(output).not.toMatch(/:root\s+body\b/)
  })

  it('将 antd-mobile 注入的裸 body 规则约束到作用域容器', () => {
    const input = 'body{color:var(--adm-color-text);font-size:13px}.foo body{margin:0}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root{color:var(--adm-color-text);font-size:13px}')
    expect(output).not.toMatch(/(^|[},;])body\s*\{/)
  })

  it('保留 :root 与 [data-theme="dark"] CSS 变量定义', () => {
    const input = ':root{--color-brand-default:#00b740}[data-theme="dark"]{--color-brand-default:#12c44d}'
    const output = scopeSdkCss(input)
    expect(output).toBe(input)
  })

  it('处理压缩 CSS 中的选择器列表（, body{）与 @layer/@media 嵌套规则', () => {
    const input = 'html, body{margin:0}@layer base{body{padding:0}}@media (min-width:640px){body{font-size:14px}}'
    const output = scopeSdkCss(input)
    expect(output).toBe(
      'html,.ddmc-canvas-root{margin:0}@layer base{.ddmc-canvas-root{padding:0}}@media (min-width:640px){.ddmc-canvas-root{font-size:14px}}',
    )
  })

  it('支持自定义作用域类名且不误伤相似标识符', () => {
    const input = 'body{margin:0}.my-body{padding:0}tbody{border:0}.body{color:red}:root{--body-bg:#fff}'
    const output = scopeSdkCss(input, '.custom-canvas')
    expect(output).toBe('.custom-canvas{margin:0}.my-body{padding:0}tbody{border:0}.body{color:red}:root{--body-bg:#fff}')
  })
})
