import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Notification } from '../src/notification/Notification.js'
import { notificationContract } from '../src/notification/notification.contract.js'

describe('Notification（SSR 渲染：重要度→样式映射、语义、关闭的可选交互）', () => {
  it('默认 importance="default"、leading="default"：默认态半透明白底 + 模糊，role="status"', () => {
    const html = renderToStaticMarkup(<Notification text="您的订单正在配送中" />)
    expect(html).toContain('role="status"')
    expect(html).toContain('background-color:var(--notification-bg-default)')
    expect(html).toContain(`blur(var(--notification-blur))`)
  })

  // 内联 style 不经过 Vite 的 CSS 管线，没有任何环节按构建目标补 -webkit- 前缀；Safari/iOS 18 之前
  // 只认 -webkit-backdrop-filter，而 Vite 默认构建目标包含 Safari/iOS 16.4，所以组件必须自己同值双写。
  it.each(['default', 'icon'] as const)('importance="default"、leading="%s"：模糊同时写标准属性与 -webkit- 前缀属性（Safari/iOS 18 之前只认前缀版）', (leading) => {
    const html = renderToStaticMarkup(<Notification leading={leading} text="您的订单正在配送中" />)
    // 标准属性前面必须是 `;` 或 `"`（style 属性开头）：`-webkit-backdrop-filter:…` 本身就包含 `backdrop-filter:…` 这个子串
    expect(html).toMatch(/[;"]backdrop-filter:blur\(var\(--notification-blur\)\)/)
    expect(html).toContain('-webkit-backdrop-filter:blur(var(--notification-blur))')
  })

  it('importance="default" 且 leading="tag" 时背景改为纯白、不带模糊（ddds 特例）', () => {
    const html = renderToStaticMarkup(<Notification leading="tag" text="支持7天无理由退换货" />)
    expect(html).toContain('background-color:var(--color-bg-card)')
    expect(html).not.toContain('backdrop-filter')
  })

  it('importance="general"：浅灰底，不带模糊', () => {
    const html = renderToStaticMarkup(<Notification importance="general" text="支持7天无理由退换货" />)
    expect(html).toContain('background-color:var(--color-bg-page)')
    expect(html).not.toContain('backdrop-filter')
  })

  it('importance="important"：浅红底（复用语义值 error-subtle），不带模糊', () => {
    const html = renderToStaticMarkup(<Notification importance="important" text="支付失败，请重试" />)
    expect(html).toContain('background-color:var(--color-status-error-subtle)')
    expect(html).not.toContain('backdrop-filter')
  })

  it('三种重要度都不用 role="alert"：ddds rules.md 明确「不打断用户操作」，不满足 alert 的紧迫性', () => {
    for (const importance of ['default', 'general', 'important'] as const) {
      const html = renderToStaticMarkup(<Notification importance={importance} text="文案" />)
      expect(html).not.toContain('role="alert"')
      expect(html).toContain('role="status"')
    }
  })

  it('容器不可聚焦', () => {
    const html = renderToStaticMarkup(<Notification text="文案" onClose={() => {}} />)
    const containerTag = html.slice(0, html.indexOf('>') + 1)
    expect(containerTag).not.toContain('tabindex')
  })

  it('文案单行截断', () => {
    const html = renderToStaticMarkup(<Notification text="很长很长很长很长很长很长很长很长的提示文案内容" />)
    expect(html).toContain('text-ellipsis')
    expect(html).toContain('whitespace-nowrap')
  })

  describe('左侧修饰：leading 决定渲染 icon 还是 tag，二者互斥', () => {
    it('leading="default"：不渲染 icon，也不渲染 tag 文字', () => {
      const html = renderToStaticMarkup(<Notification text="您的订单正在配送中" />)
      expect(html).not.toContain('data-ddmc-component="Icon"')
      expect(html).not.toContain('温馨提示')
    })

    it('leading="icon"：渲染 Icon，默认 iconName="Notice"', () => {
      const html = renderToStaticMarkup(<Notification leading="icon" text="支付失败，请重试" />)
      expect(html).toContain('data-ddmc-component="Icon"')
    })

    it('leading="icon" 可自定义 iconName', () => {
      const html = renderToStaticMarkup(<Notification leading="icon" iconName="Danger" text="支付失败，请重试" />)
      expect(html).toContain('data-ddmc-component="Icon"')
    })

    it('leading="tag"：渲染标签文字，默认「温馨提示」', () => {
      const html = renderToStaticMarkup(<Notification leading="tag" text="支持7天无理由退换货" />)
      expect(html).toContain('温馨提示')
    })

    it('leading="tag" 可自定义 tagText', () => {
      const html = renderToStaticMarkup(<Notification leading="tag" tagText="警示" text="库存不足，请尽快下单" />)
      expect(html).toContain('警示')
      expect(html).not.toContain('温馨提示')
    })

    it('leading="tag" 且 importance="important"：标签底色/文字色使用重要态取值', () => {
      const html = renderToStaticMarkup(<Notification leading="tag" importance="important" tagText="警示" text="库存不足" />)
      expect(html).toContain('background-color:var(--notification-tag-bg-important)')
      expect(html).toContain('color:var(--color-status-error)')
    })

    it('leading="tag" 且 importance 非 important：标签底色/文字色使用默认取值', () => {
      const html = renderToStaticMarkup(<Notification leading="tag" tagText="温馨提示" text="支持7天无理由退换货" />)
      expect(html).toContain('background-color:var(--notification-tag-bg)')
      expect(html).toContain('color:var(--color-text-inverse)')
    })
  })

  describe('关闭：closable 数据 prop 决定图标是否画出（默认 false，与 ddds 一致），onClose 回调决定是否可交互', () => {
    it('默认 closable=false：不画出关闭图标', () => {
      const html = renderToStaticMarkup(<Notification text="活动即将结束" onClose={() => {}} />)
      expect(html).not.toContain('关闭通知')
      expect(html).not.toContain('<button')
    })

    it('closable=true 且没有 onClose：非交互（没有 button），图标仍画出（mockup 场景）', () => {
      const html = renderToStaticMarkup(<Notification text="活动即将结束" closable />)
      expect(html).toContain('data-ddmc-component="Icon"')
      expect(html).not.toContain('<button')
    })

    it('closable=true 且传了 onClose：交互，渲染出带无障碍名称「关闭通知」的按钮', () => {
      const html = renderToStaticMarkup(<Notification text="活动即将结束" closable onClose={() => {}} />)
      expect(html).toContain('<button')
      expect(html).toContain('aria-label="关闭通知"')
    })
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Notification text="文案" />)
    expect(html).toContain(`data-ddmc-component="${notificationContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${notificationContract.version}"`)
  })

  // Track F 控制器追加范围：见 input.test.tsx 同名测试的注释——补 w-full 是让隐式行为显式化，
  // 不改变任何已提交的截图基准。
  it('根节点显式声明 w-full（不再只靠隐式 block 布局撑满宽度）', () => {
    const html = renderToStaticMarkup(<Notification text="文案" />)
    expect(html).toMatch(/class="[^"]*\bw-full\b[^"]*"/)
  })
})
