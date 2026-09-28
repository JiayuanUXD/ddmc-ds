import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Input } from '../src/input/Input.js'
import { inputContract } from '../src/input/input.contract.js'

describe('Input（SSR 渲染：受控/非受控、maxLength、禁用、契约标记）', () => {
  it('非受控：defaultValue 决定初始展示值', () => {
    const html = renderToStaticMarkup(<Input defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />)
    expect(html).toContain('value="有机鸡蛋"')
  })

  it('不传 value/defaultValue 时默认空字符串', () => {
    const html = renderToStaticMarkup(<Input aria-label="搜索" onChange={() => {}} />)
    expect(html).toContain('value=""')
  })

  it('受控：value 优先于 defaultValue', () => {
    const html = renderToStaticMarkup(<Input value="苹果" defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />)
    expect(html).toContain('value="苹果"')
    expect(html).not.toContain('有机鸡蛋')
  })

  it('placeholder 原样渲染', () => {
    const html = renderToStaticMarkup(<Input placeholder="请输入门牌号" aria-label="门牌号" onChange={() => {}} />)
    expect(html).toContain('placeholder="请输入门牌号"')
  })

  it('disabled 时原生 disabled 属性存在于 input 元素', () => {
    const html = renderToStaticMarkup(<Input disabled aria-label="搜索" onChange={() => {}} />)
    expect(html).toMatch(/<input[^>]*\sdisabled(=""|\s|>)/)
  })

  it('未禁用时没有原生 disabled 属性', () => {
    const html = renderToStaticMarkup(<Input aria-label="搜索" onChange={() => {}} />)
    expect(html).not.toMatch(/<input[^>]*\sdisabled(=""|\s|>)/)
  })

  it('maxLength 转发为原生 maxlength 属性', () => {
    const html = renderToStaticMarkup(<Input maxLength={20} aria-label="搜索" onChange={() => {}} />)
    // React SSR 输出保留 camelCase 的 "maxLength"（DOM 属性名），浏览器渲染后计算为原生 maxlength；
    // 这里直接断言 SSR 输出的字面属性，浏览器测试（overlays/components）另外验证真实 DOM 行为。
    expect(html).toContain('maxLength="20"')
  })

  it('有值时清除按钮渲染（无障碍名称"清除"）；空值时不渲染', () => {
    const withValue = renderToStaticMarkup(<Input defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />)
    expect(withValue).toContain('aria-label="清除"')
    const empty = renderToStaticMarkup(<Input aria-label="搜索" onChange={() => {}} />)
    expect(empty).not.toContain('aria-label="清除"')
  })

  it('disabled 时即使有值也不渲染清除按钮', () => {
    const html = renderToStaticMarkup(<Input disabled defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />)
    expect(html).not.toContain('aria-label="清除"')
  })

  it('无障碍名称取自 aria-label', () => {
    const html = renderToStaticMarkup(<Input aria-label="门牌号" onChange={() => {}} />)
    expect(html).toContain('aria-label="门牌号"')
  })

  it('id 转发到原生 input，供外部 <label htmlFor> 关联', () => {
    const html = renderToStaticMarkup(<Input id="note-input" onChange={() => {}} />)
    expect(html).toMatch(/<input[^>]*\sid="note-input"/)
  })

  it('两种 type（text/search）都能正常渲染', () => {
    for (const type of ['text', 'search'] as const) {
      const html = renderToStaticMarkup(<Input type={type} aria-label="搜索" onChange={() => {}} />)
      expect(html).toContain('data-ddmc-component="Input"')
    }
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Input aria-label="搜索" onChange={() => {}} />)
    expect(html).toContain(`data-ddmc-component="${inputContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${inputContract.version}"`)
  })

  // Track F 控制器追加范围：根节点此前靠 block 布局下 width:auto 隐式撑满容器，没有显式 w-full——
  // fix-wave-report.md Track E 记录过这是一处潜藏的脆弱性（一旦被包进 flex 祖先就会意外收缩）。
  // 显式补上 w-full 不应该改变任何已提交的截图基准（block 格式化上下文里 width:auto 与 w-full 的
  // 渲染结果逐像素相同），这里只断言 class 存在，像素层面的回归由浏览器截图套件覆盖。
  it('根节点显式声明 w-full（不再只靠隐式 block 布局撑满宽度）', () => {
    const html = renderToStaticMarkup(<Input aria-label="搜索" onChange={() => {}} />)
    expect(html).toMatch(/class="[^"]*\bw-full\b[^"]*"/)
  })
})
