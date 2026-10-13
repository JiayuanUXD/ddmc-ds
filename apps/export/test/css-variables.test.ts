// 导出页只内联用到的 CSS 变量（组件暗黑模式 D5，主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 3，来自 D2 评审建议）：
// scripts/css-variables.ts 的 pruneUnusedCustomProperties。用到的变量 = 产物里实际出现的：CSS 里自定义属性声明以外的地方（普通属性的取值、@property 等）
// 与 JS 里出现的 --名字，再加上它们的声明里引用的变量（一层层找下去）；其余的自定义属性声明删掉。
// 这里用手写的小样例核对扫描与取舍；真实产物上的不变量（不新增悬空引用、JS 里出现的变量都还在）在 export.test.ts。
import { describe, expect, it } from 'vitest'
import { cssVarFromPathSegments, TOKEN_PATH_SYNTAX } from '@ddmc-ds/tokens/path-utils'
import { customPropertyDeclarations, pruneUnusedCustomProperties, tokenPathVariables } from '../scripts/css-variables.js'

describe('customPropertyDeclarations：找出自定义属性声明', () => {
  it('规则里、嵌套的 @media / @layer / @supports 里的声明都找得到；普通属性不算；@property 的名字不算声明', () => {
    const css = ':root{--a:1px;color:red;--b:var(--a)}@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--a:2px}}@property --c{syntax:"*";inherits:false}@layer x{@supports (a:b){*{--d:0}}}'
    expect(customPropertyDeclarations(css).map((d) => [d.name, d.value])).toEqual([
      ['--a', '1px'],
      ['--b', 'var(--a)'],
      ['--a', '2px'],
      ['--d', '0'],
    ])
  })

  it('取值里的引号、括号里出现的分号与右花括号不会提前结束声明', () => {
    const css = ':root{--icon:url("data:image/svg+xml;utf8,<svg>}</svg>");--font:"a;b",serif;--calc:calc((1px + 2px) * 3);x:1}'
    expect(customPropertyDeclarations(css).map((d) => [d.name, d.value])).toEqual([
      ['--icon', 'url("data:image/svg+xml;utf8,<svg>}</svg>")'],
      ['--font', '"a;b",serif'],
      ['--calc', 'calc((1px + 2px) * 3)'],
    ])
  })

  it('注释里的东西不算', () => {
    expect(customPropertyDeclarations(':root{/* --x:1; */--y:2}').map((d) => d.name)).toEqual(['--y'])
  })
})

describe('pruneUnusedCustomProperties：删掉没用到的自定义属性声明', () => {
  it('普通属性里用到的、它们一层层引用的留下；只在没人用的声明里被引用的一并删掉；同名的每一处声明（深色块、跟随系统块）一起留或一起删', () => {
    const css =
      ':root{--used:var(--inner);--inner:1px;--unused:var(--only-by-unused);--only-by-unused:2px}' +
      '[data-theme=dark]{--used:var(--inner-dark);--inner-dark:3px;--unused:4px}' +
      '.a{width:var(--used)}'
    const result = pruneUnusedCustomProperties(css, '')
    expect(result.css).toBe(':root{--used:var(--inner);--inner:1px;}[data-theme=dark]{--used:var(--inner-dark);--inner-dark:3px;}.a{width:var(--used)}')
    expect(result.removed.sort()).toEqual(['--only-by-unused', '--unused'])
    expect(result.removedBytes).toBe(css.length - result.css.length)
  })

  it('JS 里出现的名字都算用到（vars 映射、getPropertyValue 读的、行内样式写的）', () => {
    const css = ':root{--from-vars:1px;--from-style:2px;--nobody:3px}'
    const js = 'const v={a:"var(--from-vars)"};el.style.setProperty("--from-style","1")'
    expect(pruneUnusedCustomProperties(css, js).removed).toEqual(['--nobody'])
  })

  it('声明在规则最后、没有分号时也删得干净；规则空了留下空规则（不改选择器）', () => {
    expect(pruneUnusedCustomProperties('.a{color:red;--x:1}.b{--y:2}', '').css).toBe('.a{color:red;}.b{}')
  })

  it('@property 的名字算用到（Tailwind 用它登记初始值，删掉它的声明会改变继承）；用了没声明的（带后备值）原样不动', () => {
    const css = '@property --tw-x{syntax:"*";inherits:false}*{--tw-x:0}.a{width:var(--missing,1px)}'
    const result = pruneUnusedCustomProperties(css, '')
    expect(result.css).toBe(css)
    expect(result.removed).toEqual([])
  })
})

// D5 评审 I1：组件在运行时按设计变量路径拼变量名（packages/ui/src/contract/token-ref.ts 的 resolveTokenVar：Tag 的 tone、gradient），
// 路径来自组件源码与页面配置（包括 AI 生成的页面），产物 JS 里只有路径字符串、没有 var(--x)。这些路径换算成变量名后也算用到
describe('按设计变量路径解析出的变量也算用到（resolveTokenVar）', () => {
  it('JS 里只以设计变量路径出现的变量（组件源码里的 tone、页面配置 JSON 里转义过的、font.family.*）都留下，别处没有引用也不删', () => {
    const css = ':root{--color-only-path:#fff;--order-x-tag-border:#000;--font-price:a;--nobody:1px}'
    const js = 'h(Tag,{tone:{bg:"color.only-path"}});const c=JSON.parse("{\\"border\\":\\"order-x.tag-border\\"}");f(\'font.family.price\')'
    const result = pruneUnusedCustomProperties(css, js)
    expect(result.removed).toEqual(['--nobody'])
  })

  it('tokenPathVariables：JS 里符合设计变量路径语法（TOKEN_PATH_SYNTAX，与页面配置校验同一个）的字符串，按 resolveTokenVar 同一个换算（cssVarFromPathSegments）得到变量名', () => {
    const js = 'x("color.bg.brand-subtle");y={t:"dimension.0-5"};z="font.family.base";w="Not.A.Path";v="single"'
    const expected = ['color.bg.brand-subtle', 'dimension.0-5', 'font.family.base'].map((p) => {
      expect(TOKEN_PATH_SYNTAX.test(p), p).toBe(true)
      return cssVarFromPathSegments(p.split('.'))
    })
    expect(tokenPathVariables(js)).toEqual(expect.arrayContaining(expected))
    expect(tokenPathVariables(js)).not.toContain('--Not-A-Path')
    expect(tokenPathVariables(js)).not.toContain('--single')
  })
})
