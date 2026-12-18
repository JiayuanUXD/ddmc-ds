import { describe, expect, it } from 'vitest'
import { scopeSdkCss } from './scope-css.js'

describe('scopeSdkCss', () => {
  it('重命名 Tailwind @layer 声明与块，避免与宿主层合并冲突', () => {
    const input =
      '@layer properties, theme, base, components, utilities;' +
      '@layer properties{*{--tw-x:0}}' +
      '@layer theme{:root{--color-x:#fff}}' +
      '@layer base{a{color:inherit}}' +
      '@layer components{.btn{display:flex}}' +
      '@layer utilities{.bg-card{background:#fff}}' +
      '@layer custom{.x{color:red}}'
    const output = scopeSdkCss(input)
    expect(output).toContain('@layer ddmc-properties, ddmc-theme, ddmc-base, ddmc-components, ddmc-utilities;')
    expect(output).toContain('@layer ddmc-properties{.ddmc-canvas-root *{--tw-x:0}}')
    expect(output).toContain('@layer ddmc-theme{.ddmc-canvas-root{--color-x:#fff}}')
    expect(output).toContain('@layer ddmc-base{.ddmc-canvas-root a{color:inherit}}')
    expect(output).toContain('@layer ddmc-components{.ddmc-canvas-root .btn{display:flex}}')
    expect(output).toContain('@layer ddmc-utilities{.ddmc-canvas-root .bg-card{background:#fff}}')
    expect(output).toContain('@layer custom{.ddmc-canvas-root .x{color:red}}')
  })

  it('将 :root body / html body 提升为双类名选择器以压过 antd-mobile 裸 body', () => {
    const input =
      ':root body{font:var(--text-standard-14);color:var(--color-text-primary)}' +
      'html body.dark{background:#000}' +
      ':root body .inner{margin:0}' +
      'body{color:var(--adm-color-text);font-size:13px}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root.ddmc-canvas-root{font:var(--text-standard-14);color:var(--color-text-primary)}')
    expect(output).toContain('.ddmc-canvas-root.ddmc-canvas-root.dark{background:#000}')
    expect(output).toContain('.ddmc-canvas-root.ddmc-canvas-root .inner{margin:0}')
    expect(output).toContain('.ddmc-canvas-root{color:var(--adm-color-text);font-size:13px}')
  })

  it('将独立 :root / :host / html / body 替换为作用域容器', () => {
    const input = ':root{--a:1}:host{--b:2}html{line-height:1.5}body{margin:0}html, body{padding:0}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root{--a:1}')
    expect(output).toContain('.ddmc-canvas-root{--b:2}')
    expect(output).toContain('.ddmc-canvas-root{line-height:1.5}')
    expect(output).toContain('.ddmc-canvas-root{margin:0}')
    expect(output).toContain('.ddmc-canvas-root{padding:0}')
  })

  it('替换前缀型 :root/:host/html/body（含类名、属性、伪类、后代组合器）', () => {
    const input =
      'body.adm-overflow-hidden{overflow:hidden}' +
      ':root[data-theme="dark"]{--c:#000}' +
      ':root:not([data-theme="light"]){--d:#111}' +
      'html[data-prefers-color-scheme="dark"]{--e:#222}' +
      ':root .foo{color:red}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root.adm-overflow-hidden{overflow:hidden}')
    expect(output).toContain('.ddmc-canvas-root[data-theme="dark"]{--c:#000}')
    expect(output).toContain('.ddmc-canvas-root:not([data-theme="light"]){--d:#111}')
    expect(output).toContain('.ddmc-canvas-root[data-prefers-color-scheme="dark"]{--e:#222}')
    expect(output).toContain('.ddmc-canvas-root .foo{color:red}')
  })

  it('将 [data-theme...] 展开为同节点与后代双选择器', () => {
    const input = '[data-theme]{color:var(--color-text-primary)}[data-theme="dark"]{--bg:#000}'
    const output = scopeSdkCss(input)
    expect(output).toContain('.ddmc-canvas-root[data-theme],.ddmc-canvas-root [data-theme]{color:var(--color-text-primary)}')
    expect(output).toContain('.ddmc-canvas-root[data-theme="dark"],.ddmc-canvas-root [data-theme="dark"]{--bg:#000}')
  })

  it('为通配符、伪元素、标签及通用工具类添加后代前缀', () => {
    const input = '*,:before,:after,::backdrop{box-sizing:border-box}a{color:inherit}button{cursor:pointer}.bg-card{background:#fff}'
    const output = scopeSdkCss(input)
    expect(output).toContain(
      '.ddmc-canvas-root *,.ddmc-canvas-root :before,.ddmc-canvas-root :after,.ddmc-canvas-root ::backdrop{box-sizing:border-box}',
    )
    expect(output).toContain('.ddmc-canvas-root a{color:inherit}')
    expect(output).toContain('.ddmc-canvas-root button{cursor:pointer}')
    expect(output).toContain('.ddmc-canvas-root .bg-card{background:#fff}')
  })

  it('保持已作用域选择器不变且不误伤同前缀类名', () => {
    const input = '.ddmc-canvas-root{display:block}.ddmc-canvas-root .item{gap:4px}.ddmc-canvas-root-child{margin:0}'
    const output = scopeSdkCss(input)
    expect(output).toBe('.ddmc-canvas-root{display:block}.ddmc-canvas-root .item{gap:4px}.ddmc-canvas-root .ddmc-canvas-root-child{margin:0}')
  })

  it('跳过 @font-face、@keyframes、@-webkit-keyframes 与 @property 内部重写', () => {
    const input =
      '@font-face{font-family:"DdmcSans";src:url(data:font/otf;base64,AAA)}' +
      '@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}' +
      '@-webkit-keyframes pulse{0%{opacity:1}100%{opacity:0}}' +
      '@property --tw-translate-x{syntax:"*";inherits:false;initial-value:0}'
    const output = scopeSdkCss(input)
    expect(output).toBe(input)
  })

  it('安全拆分含括号、属性与引号的选择器列表并处理 @media/@supports', () => {
    const input =
      '@media (min-width:640px){.a:not(.b, .c), [data-x="1,2"], a{font-size:14px}}' +
      '@supports (color:red){html{color:red}}'
    const output = scopeSdkCss(input)
    expect(output).toBe(
      '@media (min-width:640px){.ddmc-canvas-root .a:not(.b, .c), .ddmc-canvas-root [data-x="1,2"], .ddmc-canvas-root a{font-size:14px}}' +
        '@supports (color:red){.ddmc-canvas-root{color:red}}',
    )
  })

  it('支持自定义作用域类名、不误伤相似标识符且保持幂等', () => {
    const input = 'body{margin:0}.my-body{padding:0}tbody{border:0}.body{color:red}:root{--body-bg:#fff}'
    const output = scopeSdkCss(input, '.custom-canvas')
    expect(output).toBe(
      '.custom-canvas{margin:0}.custom-canvas .my-body{padding:0}.custom-canvas tbody{border:0}.custom-canvas .body{color:red}.custom-canvas{--body-bg:#fff}',
    )
    expect(scopeSdkCss(output, '.custom-canvas')).toBe(output)
  })
})
