import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { NoticeBar } from '../src/notice-bar/NoticeBar.js'
import { noticeBarContract } from '../src/notice-bar/notice-bar.contract.js'

describe('NoticeBar（SSR 渲染：类型→样式映射、语义、关闭/CTA 的可选交互）', () => {
  it('默认 type="general"：深色底、反白文字、role="status"', () => {
    const html = renderToStaticMarkup(<NoticeBar text="12:06前您可在「我的订单」中追加商品" />)
    expect(html).toContain('role="status"')
    expect(html).toContain('background-color:var(--notice-bar-bg-dark)')
    expect(html).toContain('color:var(--color-text-inverse)')
  })

  it('type="important"：浅黄底（复用语义值）、深黄棕文字（组件值 notice-bar.important-text，浅色对比度 ≥ 4.5，夜间保持警示黄）', () => {
    const html = renderToStaticMarkup(<NoticeBar type="important" text="请在截止时间前完成支付" />)
    expect(html).toContain('background-color:var(--color-status-warning-subtle)')
    expect(html).toContain('color:var(--notice-bar-important-text)')
    expect(html).not.toContain('color:var(--color-status-warning)')
  })

  it('type="green-card"：浅灰底、深色文字（复用语义值）', () => {
    const html = renderToStaticMarkup(<NoticeBar type="green-card" text="剩28天到期，续费平均省1728元/年" />)
    expect(html).toContain('background-color:var(--color-bg-page)')
    expect(html).toContain('color:var(--color-text-primary)')
  })

  it('不认识 role="alert"：通知条常驻展示、不打断用户操作（见 notification/rules.md），NoticeBar 同理，三种类型都用 role="status"', () => {
    for (const type of ['general', 'important', 'green-card'] as const) {
      const html = renderToStaticMarkup(<NoticeBar type={type} text="文案" />)
      expect(html).not.toContain('role="alert"')
      expect(html).toContain('role="status"')
    }
  })

  it('容器不可聚焦：没有 tabIndex/tabindex 属性', () => {
    const html = renderToStaticMarkup(<NoticeBar text="文案" onClose={() => {}} actionText="去看看" onActionPress={() => {}} />)
    // 只应该出现在内部按钮上（原生 button 自带可聚焦性，不需要显式 tabindex）；容器本身不应带 tabindex
    const containerTag = html.slice(0, html.indexOf('>') + 1)
    expect(containerTag).not.toContain('tabindex')
  })

  it('文案单行截断：包含省略号相关的结构类名', () => {
    const html = renderToStaticMarkup(<NoticeBar text="很长很长很长很长很长很长很长很长的文案" />)
    expect(html).toContain('text-ellipsis')
    expect(html).toContain('whitespace-nowrap')
  })

  it('imageSrc 优先于 iconName（有图片就不再画图标）；closable=false 排除关闭图标自己也是 Icon 的干扰', () => {
    const html = renderToStaticMarkup(<NoticeBar text="文案" iconName="Notice" imageSrc="https://example.com/logo.png" closable={false} />)
    expect(html).toContain('<img')
    expect(html).not.toContain('data-ddmc-component="Icon"')
  })

  it('只传 iconName 时渲染 Icon，不渲染 img；closable=false 时刚好只有这一个 Icon', () => {
    const html = renderToStaticMarkup(<NoticeBar text="文案" iconName="Notice" closable={false} />)
    expect(html).not.toContain('<img')
    expect(html.split('data-ddmc-component="Icon"').length - 1).toBe(1)
  })

  it('imageSrc 在 type="green-card" 时用 size.30，其余类型用 size.18（设计变量，不是写死像素）', () => {
    const greenCard = renderToStaticMarkup(<NoticeBar type="green-card" text="文案" imageSrc="https://example.com/logo.png" />)
    expect(greenCard).toContain('width:var(--size-30)')
    const general = renderToStaticMarkup(<NoticeBar type="general" text="文案" imageSrc="https://example.com/logo.png" />)
    expect(general).toContain('width:var(--size-18)')
  })

  describe('关闭：closable 数据 prop 决定图标是否画出，onClose 回调决定是否可交互（OptionalPressable）', () => {
    it('closable 默认 true：不传时也画出关闭图标（此时没有 onClose，非交互，但图标仍在）', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" />)
      expect(html).toContain('data-ddmc-component="Icon"')
      expect(html).not.toContain('<button')
    })

    it('closable=false：不画出关闭图标', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" closable={false} onClose={() => {}} />)
      expect(html).not.toContain('关闭通知')
    })

    it('closable=true 且没有 onClose：非交互（没有 <button>，是 <span>），但图标仍画出', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" closable />)
      // Icon 本身渲染成 span，这里断言"没有任何 button 标签"，同时确认图标契约标记出现过
      expect(html).not.toContain('<button')
      expect(html).toContain('data-ddmc-component="Icon"')
    })

    it('closable=true 且传了 onClose：交互，渲染出带无障碍名称「关闭通知」的按钮', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" onClose={() => {}} />)
      expect(html).toContain('<button')
      expect(html).toContain('aria-label="关闭通知"')
    })
  })

  describe('CTA：actionText 数据 prop 决定按钮是否画出，onActionPress 回调决定是否可交互（OptionalPressable）', () => {
    it('不传 actionText：不渲染 CTA', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" onActionPress={() => {}} />)
      expect(html).not.toContain('去续费')
    })

    it('传了 actionText 但没有 onActionPress：非交互（没有 button），文案仍画出（mockup 场景）', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" actionText="去续费" />)
      expect(html).toContain('去续费')
      expect(html).not.toContain('<button')
    })

    it('传了 actionText 且传了 onActionPress：交互，渲染出按钮，无障碍名称取自按钮自身文字（不需要额外 aria-label）', () => {
      const html = renderToStaticMarkup(<NoticeBar text="文案" actionText="去续费" onActionPress={() => {}} />)
      expect(html).toContain('<button')
      expect(html).toContain('去续费')
    })
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<NoticeBar text="文案" />)
    expect(html).toContain(`data-ddmc-component="${noticeBarContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${noticeBarContract.version}"`)
  })
})

// 接手 T12：Figma 通知条 10139:52293「颜色=白色」（提单页帧实例 25720:188906，文件 AJikPirZmrpaP59L6Gqhnn）
describe('NoticeBar type="white"（SSR）', () => {
  it('白底（color.bg.card）、品牌绿文字（color.text.brand）、关闭图标 color.text.tertiary、圆角 radius.card；role="status"', () => {
    const html = renderToStaticMarkup(<NoticeBar type="white" iconName="Notice" text="文案" />)
    expect(html).toContain('role="status"')
    expect(html).toContain('background-color:var(--color-bg-card)')
    expect(html).toContain('color:var(--color-text-brand)')
    expect(html).toContain('color:var(--color-text-tertiary)')
    expect(html).toContain('border-radius:var(--radius-card)')
  })

  it('契约的 type 枚举含 white，且有同名变体（G7：变体与示例同名）', () => {
    const typeSchema = noticeBarContract.props.shape.type
    expect(typeSchema.safeParse('white').success).toBe(true)
    expect(noticeBarContract.variants?.some((v) => v.name === 'white' && v.props.type === 'white')).toBe(true)
  })
})

// 接手 T13：Figma 通知条 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」（订单详情帧实例 25708:176002，文件 AJikPirZmrpaP59L6Gqhnn）
// 2026-10-28 起拆成配色与排版：旧 type="white-button" = type="white-neutral"（白底深灰字）+ layout="close-first"（关闭在左、按钮在右），断言一字不改
describe('NoticeBar type="white-neutral" + layout="close-first"（SSR）', () => {
  it('白底、文字 notice-bar.white-neutral-text（#333333）、关闭图标 notice-bar.close-icon-muted（#999999）、按钮 gradient.brand；关闭在文字前面', () => {
    const html = renderToStaticMarkup(<NoticeBar type="white-neutral" layout="close-first" text="文案" actionText="去开启" />)
    expect(html).toContain('role="status"')
    expect(html).toContain('background-color:var(--color-bg-card)')
    expect(html).toContain('color:var(--notice-bar-white-neutral-text)')
    expect(html).toContain('color:var(--notice-bar-close-icon-muted)')
    expect(html).toContain('var(--gradient-brand)')
    expect(html.indexOf('关闭通知')).toBeLessThan(html.indexOf('文案'))
  })

  it('契约：type 枚举不再含 white-button（不留别名）、含 white-neutral；layout 枚举恰好 default / close-first；变体 white-neutral-close-first 写成 white-neutral + close-first（G7：变体与示例同名）', () => {
    const typeSchema = noticeBarContract.props.shape.type
    expect(typeSchema.safeParse('white-button').success).toBe(false)
    expect(typeSchema.safeParse('white-neutral').success).toBe(true)
    const layoutSchema = noticeBarContract.props.shape.layout
    expect(layoutSchema.safeParse('default').success).toBe(true)
    expect(layoutSchema.safeParse('close-first').success).toBe(true)
    expect(layoutSchema.safeParse('white-button').success).toBe(false)
    expect(layoutSchema.safeParse(undefined).success, 'layout 可选，缺省按 default').toBe(true)
    expect(noticeBarContract.variants?.some((v) => v.name === 'white-neutral-close-first' && v.props.type === 'white-neutral' && v.props.layout === 'close-first')).toBe(true)
  })

  it('close-first 不画左侧图标（iconName / imageSrc 不生效）；closable={false} 不画关闭', () => {
    const withClose = renderToStaticMarkup(<NoticeBar type="white-neutral" layout="close-first" text="文案" iconName="Notice" imageSrc="x.png" onClose={() => {}} />)
    expect(withClose, '有回调时关闭是带名字的按钮').toContain('关闭通知')
    expect(withClose.match(/data-ddmc-component="Icon"/g), '只有关闭图标这一个 Icon，没有左侧图标').toHaveLength(1)
    expect(withClose).not.toContain('<img')
    const noClose = renderToStaticMarkup(<NoticeBar type="white-neutral" layout="close-first" text="文案" closable={false} onClose={() => {}} />)
    expect(noClose).not.toContain('关闭通知')
    expect(noClose).not.toContain('data-ddmc-component="Icon"')
  })

  it('close-first 只有 white-neutral 有设计稿：搭其它配色时退回 default 排版（关闭在右、有左侧图标），配色仍取该配色，并在开发环境提示一次', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const html = renderToStaticMarkup(<NoticeBar type="important" layout="close-first" text="文案" iconName="Notice" onClose={() => {}} />)
      const plain = renderToStaticMarkup(<NoticeBar type="important" text="文案" iconName="Notice" onClose={() => {}} />)
      expect(html, '与不传 layout 的渲染逐字一致').toBe(plain)
      expect(html.indexOf('关闭通知'), '关闭在文字后面（default 排版）').toBeGreaterThan(html.indexOf('文案'))
      expect(html).toContain('background-color:var(--color-status-warning-subtle)')
      // 同一种组合只提示一次，不刷屏
      renderToStaticMarkup(<NoticeBar type="important" layout="close-first" text="文案" />)
      const messages = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('[NoticeBar]'))
      expect(messages.length).toBeLessThanOrEqual(1)
      if (import.meta.env?.DEV) expect(messages[0]).toContain('type="important"')
    } finally {
      warn.mockRestore()
    }
  })

  it('不写 layout = default：type="white" 仍是白色卡片版式（关闭在右）', () => {
    const html = renderToStaticMarkup(<NoticeBar type="white" text="文案" onClose={() => {}} />)
    expect(html.indexOf('关闭通知')).toBeGreaterThan(html.indexOf('文案'))
  })
})

// 2026-10-28：文案溢出时的停顿滚动要先量宽度，服务端渲染量不了，所以 SSR 输出一律是静态文本（与客户端首帧一致，不产生 hydration 差异）
describe('NoticeBar 文案过长（SSR）', () => {
  it('长文案的服务端渲染：文字是外层 span 的直接文本，没有 data-marquee 与内层包裹', () => {
    const html = renderToStaticMarkup(<NoticeBar text="12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看" />)
    expect(html).not.toContain('data-marquee')
    expect(html).not.toContain('notice-bar-text__inner')
    expect(html).toContain('text-ellipsis')
    expect(html).toMatch(/<span class="[^"]*min-w-0[^"]*"[^>]*>12:06前您可在/)
  })
})
