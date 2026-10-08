// 接手 T9（复验收 §3 C3「我的」页用通用图标、§3 C2 / 严重-2 黑金卡「来自 ddds」；计划 Task 9 Step 3）：「我的」页各楼层按
// ddds src/dev/pages/我的.tsx（过期会员态，Figma AJikPirZmrpaP59L6Gqhnn 12321:43156，文件第 1–4 行）还原后的计算样式断言。
// 楼层边界按 ddds 的容器边界：ProfileHeader = 顶部通栏（:179-246）+ 会员栏（:248-370）；ProfileBenefitBar = 权益栏（:372-404，独立容器）；
// ProfileOrderBelt = 订单栏（:406-444）；ProfileAdRow = 广告位（:446-467）；ProfileServiceGrid = 服务栏（:470-488）。
// 每条用例名里写 ddds 行号；取值一律按 ddds 原文写成计算样式（rgb/px），不经设计变量换算——这样变量登记错了也会被发现。
import { values } from '@ddmc-ds/tokens'
import { placeholderImage } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

async function renderVariant(block: string, variant = 'default') {
  await page.viewport(DEVICE.width, DEVICE.height)
  const contract = contracts.find((c) => c.name === block)
  if (!contract) throw new Error(`没有楼层契约 ${block}`)
  const v = contract.variants?.find((x) => x.name === variant)
  if (!v) throw new Error(`${block} 没有变体 ${variant}`)
  const props = blocks[block]!.props.parse(v.props ?? {})
  const screen = await render(<>{blocks[block]!.render(props, demoBlockContext(`${block}-style`))}</>)
  const root = screen.container.querySelector(`[data-ddmc-block="${block}"]`) as HTMLElement | null
  if (!root) throw new Error(`没有渲染出 ${block}`)
  return { screen, root, props: props as Record<string, unknown> }
}

const css = (el: Element) => getComputedStyle(el)
const px = (value: string) => Number.parseFloat(value)

/** el 自己或祖先里第一个满足条件的元素（到 stop 为止） */
function closest(el: Element, stop: Element, pred: (e: HTMLElement) => boolean): HTMLElement | null {
  let cur: Element | null = el
  while (cur && cur !== stop.parentElement) {
    if (cur instanceof HTMLElement && pred(cur)) return cur
    cur = cur.parentElement
  }
  return null
}

/** root 里文字恰好是 text 的最内层元素 */
function byText(root: Element, text: string): HTMLElement {
  const hit = [...root.querySelectorAll<HTMLElement>('*')].filter((e) => e.textContent === text && ![...e.children].some((c) => c.textContent === text))
  if (hit.length === 0) throw new Error(`没有找到文字「${text}」`)
  return hit[0]!
}

/** 楼层根元素下第一个真正有样式的卡片容器（楼层根是 defineBlock 的观测外包，样式在它的第一个子元素上） */
const card = (root: HTMLElement) => root.firstElementChild as HTMLElement

describe('ProfileHeader：顶部通栏 + 会员栏（ddds 我的.tsx:179-370，过期会员态）', () => {
  it('只有 ddds 的过期会员态：契约只剩 default 一个变体，没有 memberType 开关（Q4 取 A：删除 black-gold、regular）', () => {
    const contract = contracts.find((c) => c.name === 'ProfileHeader')!
    expect(contract.variants?.map((v) => v.name)).toEqual(['default'])
    expect(Object.keys(blocks.ProfileHeader!.props.shape)).not.toContain('memberType')
  })

  it('顶栏渐变区高 290px，两层径向渐变：右上 rgb(255,228,233)、左上 rgb(225,252,236)（我的.tsx:183-187）', async () => {
    const { root } = await renderVariant('ProfileHeader')
    const glow = [...root.querySelectorAll<HTMLElement>('*')].find((e) => css(e).backgroundImage.includes('radial-gradient'))
    expect(glow, '没有径向渐变背景层').toBeTruthy()
    expect(css(glow!).height).toBe('290px')
    expect(css(glow!).backgroundImage.match(/radial-gradient/g)?.length).toBe(2)
    expect(css(glow!).backgroundImage).toContain('rgb(255, 228, 233)')
    expect(css(glow!).backgroundImage).toContain('rgb(225, 252, 236)')
    expect(css(glow!).pointerEvents).toBe('none')
  })

  it('头像 48×48 圆形（我的.tsx:205），昵称 18px/22px 字重 500、#1A1A1A（:217）', async () => {
    const { root, props } = await renderVariant('ProfileHeader')
    const avatar = root.querySelector<HTMLImageElement>(`img[src="${String(props.avatar)}"]`)!
    expect(avatar).toBeTruthy()
    expect(avatar.getBoundingClientRect().width).toBe(48)
    expect(avatar.getBoundingClientRect().height).toBe(48)
    expect(px(css(avatar).borderTopLeftRadius)).toBeGreaterThanOrEqual(24)
    const name = byText(root, String(props.nickname))
    expect(css(name).fontSize).toBe('18px')
    expect(css(name).lineHeight).toBe('22px')
    expect(css(name).fontWeight).toBe('500')
    expect(css(name).color).toBe('rgb(26, 26, 26)')
  })

  it('会员年限角标显示「18年」，DdmcSans 粗体、#808080（我的.tsx:218、:130-133）', async () => {
    const { root } = await renderVariant('ProfileHeader')
    const years = byText(root, '18年')
    expect(css(years).fontFamily).toContain('DdmcSans')
    expect(css(years).fontWeight).toBe('700')
    expect(css(years).color).toBe('rgb(128, 128, 128)')
  })

  it('设置与通知图标 22×22、不透明度 0.9（我的.tsx:230、:233），通知角标高 16、红底、1px 白描边（:234-241）', async () => {
    const { screen, root } = await renderVariant('ProfileHeader')
    for (const name of ['设置', '通知']) {
      const icon = screen.getByRole('button', { name }).element().querySelector('img')!
      expect(icon.getBoundingClientRect().width, name).toBe(22)
      expect(icon.getBoundingClientRect().height, name).toBe(22)
      expect(css(icon).opacity, name).toBe('0.9')
    }
    const badge = screen.getByRole('button', { name: '通知' }).element().querySelector<HTMLElement>('[data-ddmc-component="Badge"]')!
    expect(badge).toBeTruthy()
    expect(css(badge).height).toBe('16px')
    expect(css(badge).backgroundColor).toBe('rgb(255, 49, 51)')
    expect(css(badge).borderTopWidth).toBe('1px')
    expect(css(badge).borderTopColor).toBe('rgb(255, 255, 255)')
    expect(root).toBeTruthy()
  })

  it('会员卡高 180px、圆角 12px，底图铺满卡片且同样圆角（我的.tsx:261、:264-265），状态文字 12px 字重 500、#FFE3A0（:274）', async () => {
    const { root } = await renderVariant('ProfileHeader')
    const status = byText(root, '已过期3天，累计已省¥8000.09')
    expect(css(status).fontSize).toBe('12px')
    expect(css(status).fontWeight).toBe('500')
    expect(css(status).color).toBe('rgb(255, 227, 160)')
    const cardEl = closest(status, root, (e) => css(e).height === '180px')
    expect(cardEl, '状态文字没有落在 180 高的会员卡里').toBeTruthy()
    expect(css(cardEl!).borderTopLeftRadius).toBe('12px')
    // ddds 用卡片 overflow: hidden 裁圆角；这里裁在底图上（「立即开通」的热区要伸出卡片上沿，见 profile-header/index.tsx），看起来一样：
    // 底图铺满整张卡片、圆角同为 12
    const bg = cardEl!.querySelector('img')!
    expect(bg.getBoundingClientRect().width).toBe(cardEl!.getBoundingClientRect().width)
    expect(bg.getBoundingClientRect().height).toBe(180)
    expect(css(bg).borderTopLeftRadius).toBe('12px')
  })

  it('「立即开通」高 24px、圆角 15px、93deg 金色渐变 rgb(255,236,190)→rgb(241,206,124)，文字 #55331D（我的.tsx:277-284）', async () => {
    const { screen } = await renderVariant('ProfileHeader')
    const action = screen.getByRole('button', { name: '立即开通' }).element() as HTMLElement
    expect(css(action).height).toBe('24px')
    expect(css(action).borderTopLeftRadius).toBe('15px')
    expect(css(action).backgroundImage).toBe('linear-gradient(93deg, rgb(255, 236, 190) 0%, rgb(241, 206, 124) 100%)')
    expect(css(byText(action, '立即开通')).color).toBe('rgb(85, 51, 29)')
  })

  it('三张子卡在卡内 top 49、左右下 9（我的.tsx:292-295），会员日子卡渐变底（:300），商品图 60×60 圆角 12（:314）', async () => {
    const { root } = await renderVariant('ProfileHeader')
    const title = byText(root, '绿卡会员日')
    const sub = closest(title, root, (e) => css(e).backgroundImage.includes('linear-gradient') && css(e).borderTopLeftRadius === '12px')
    expect(sub, '会员日子卡没有渐变底').toBeTruthy()
    expect(css(sub!).backgroundImage).toContain('rgba(205, 255, 207, 0.8)')
    const row = sub!.parentElement!
    expect(css(row).top).toBe('49px')
    expect(css(row).left).toBe('9px')
    expect(css(row).right).toBe('9px')
    expect(css(row).bottom).toBe('9px')
    const product = sub!.querySelector('img')!.parentElement!
    expect(css(product).width).toBe('60px')
    expect(css(product).height).toBe('60px')
    expect(css(product).borderTopLeftRadius).toBe('12px')
  })
})

describe('ProfileBenefitBar：权益栏（ddds 我的.tsx:372-404，独立容器）', () => {
  it('卡片 margin 9 9 0、圆角 12、白底（我的.tsx:373），上下内边距 9/15（:374）', async () => {
    const { root } = await renderVariant('ProfileBenefitBar')
    const c = card(root)
    expect([css(c).marginTop, css(c).marginLeft, css(c).marginRight, css(c).marginBottom]).toEqual(['9px', '9px', '9px', '0px'])
    expect(css(c).borderTopLeftRadius).toBe('12px')
    expect(css(c).backgroundColor).toBe('rgb(255, 255, 255)')
    const row = c.firstElementChild as HTMLElement
    expect(css(row).paddingTop).toBe('9px')
    expect(css(row).paddingBottom).toBe('15px')
  })

  it('数值 DdmcSans 20px/20px 字重 700、#1A1A1A（我的.tsx:378），标签 12px/16px（:383）', async () => {
    const { root } = await renderVariant('ProfileBenefitBar')
    const value = byText(root, '0.00')
    expect(css(value).fontFamily).toContain('DdmcSans')
    expect([css(value).fontSize, css(value).lineHeight, css(value).fontWeight]).toEqual(['20px', '20px', '700'])
    expect(css(value).color).toBe('rgb(26, 26, 26)')
    const label = byText(root, '余额·充值(元)')
    expect([css(label).fontSize, css(label).lineHeight]).toEqual(['12px', '16px'])
  })

  it('三项等分整行（flex: 1，我的.tsx:376、:387、:393）', async () => {
    const { screen } = await renderVariant('ProfileBenefitBar')
    const widths = ['优惠券', '福利·积分', '余额·充值(元)'].map((name) => screen.getByRole('button', { name: new RegExp(name.replace(/[()]/g, '\\$&')) }).element().getBoundingClientRect().width)
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1)
  })
})

describe('ProfileOrderBelt：订单栏（ddds 我的.tsx:406-444）', () => {
  it('卡片 margin 9 9 0、圆角 12、裁切（我的.tsx:407），订单行上下内边距 9/3（:409）', async () => {
    const { root } = await renderVariant('ProfileOrderBelt')
    const c = card(root)
    expect([css(c).marginTop, css(c).marginLeft, css(c).marginRight, css(c).marginBottom]).toEqual(['9px', '9px', '9px', '0px'])
    expect(css(c).borderTopLeftRadius).toBe('12px')
    expect(css(c).overflow).toBe('hidden')
    const row = c.firstElementChild as HTMLElement
    expect([css(row).paddingTop, css(row).paddingBottom]).toEqual(['9px', '3px'])
  })

  it('图标容器 40×40（我的.tsx:413），标签 12px/16px #1A1A1A（:428）', async () => {
    const { screen } = await renderVariant('ProfileOrderBelt')
    const item = screen.getByRole('button', { name: /待支付/ }).element()
    const box = item.querySelector('img')!.parentElement!
    expect([css(box).width, css(box).height]).toEqual(['40px', '40px'])
    const label = byText(item, '待支付')
    expect([css(label).fontSize, css(label).lineHeight, css(label).color]).toEqual(['12px', '16px', 'rgb(26, 26, 26)'])
  })

  it('订单角标在图标容器 top 2 / right 2，高 16、红底、1px 白描边（我的.tsx:417-424）', async () => {
    const { screen } = await renderVariant('ProfileOrderBelt')
    const item = screen.getByRole('button', { name: /待发货/ }).element()
    const badge = item.querySelector<HTMLElement>('[data-ddmc-component="Badge"]')!
    expect(badge, '待发货没有角标').toBeTruthy()
    expect(css(badge).height).toBe('16px')
    expect(css(badge).backgroundColor).toBe('rgb(255, 49, 51)')
    expect(css(badge).borderTopColor).toBe('rgb(255, 255, 255)')
    const box = item.querySelector('img')!.parentElement!.getBoundingClientRect()
    const b = badge.getBoundingClientRect()
    expect(b.top - box.top).toBe(2)
    expect(box.right - b.right).toBe(2)
  })

  it('订单跟踪卡：背景 #FAFAFC、圆角 9、内边距 6、外边距 0 3 3（我的.tsx:434），缩略图 44×44 圆角 6（:436），状态 12px 字重 500（:438）', async () => {
    const { root } = await renderVariant('ProfileOrderBelt')
    const status = byText(root, '分拣中')
    expect([css(status).fontSize, css(status).fontWeight]).toEqual(['12px', '500'])
    const tracking = closest(status, root, (e) => css(e).backgroundColor === 'rgb(250, 250, 252)')
    expect(tracking, '跟踪卡背景不是 #FAFAFC').toBeTruthy()
    expect(css(tracking!).borderTopLeftRadius).toBe('9px')
    expect(css(tracking!).paddingTop).toBe('6px')
    const wrap = tracking!.parentElement!
    expect([css(wrap).marginTop, css(wrap).marginLeft, css(wrap).marginRight, css(wrap).marginBottom]).toEqual(['0px', '3px', '3px', '3px'])
    const thumb = tracking!.querySelector('img')!
    expect([thumb.getBoundingClientRect().width, thumb.getBoundingClientRect().height]).toEqual([44, 44])
    expect(css(thumb).borderTopLeftRadius).toBe('6px')
  })
})

describe('ProfileAdRow：广告位（ddds 我的.tsx:446-467）', () => {
  it('卡片 margin 9 9 0、圆角 12、上内边距 9（我的.tsx:447）', async () => {
    const { root } = await renderVariant('ProfileAdRow')
    const c = card(root)
    expect([css(c).marginTop, css(c).marginLeft, css(c).marginRight]).toEqual(['9px', '9px', '9px'])
    expect(css(c).borderTopLeftRadius).toBe('12px')
    expect(css(c).paddingTop).toBe('9px')
  })

  // 接手 T9 修复轮 1（T9 评审 Minor 1）：原来用契约变体的图片量，T9 主体时那是加载不出来的空图，「≤ 40」必然成立。改为传入
  // 真能解码的 120×120 占位图（与 ddds 福利中心、邀友领好礼 png 的原尺寸相同），等图片 load 完再量：必须缩到 40×40、不超出容器。
  it('图标容器 40×40，120×120 的素材缩到 40×40、不超出容器（我的.tsx:452-454、:169）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const items = ['叮咚鱼塘', '福利中心', '免费领绿卡', '邀友领红包', '叮咚果园'].map((label, i) => ({ key: `ad${i}`, label, image: placeholderImage(label.slice(0, 2), 120, 120) }))
    const props = blocks.ProfileAdRow!.props.parse({ items })
    const screen = await render(<>{blocks.ProfileAdRow!.render(props, demoBlockContext('ProfileAdRow-large-image'))}</>)
    const item = screen.getByRole('button', { name: /福利中心/ }).element()
    const img = item.querySelector('img')!
    await expect.poll(() => img.complete && img.naturalWidth === 120).toBe(true)
    const box = img.parentElement!
    expect([css(box).width, css(box).height]).toEqual(['40px', '40px'])
    expect(img.getBoundingClientRect().width).toBe(40)
    expect(img.getBoundingClientRect().height).toBe(40)
  })

  it('导航点 18×3、圆角 1.5，左半 #00B740、右半 #E8F9EE，上下内边距 8（我的.tsx:461-464）', async () => {
    const { root } = await renderVariant('ProfileAdRow')
    const track = [...root.querySelectorAll<HTMLElement>('*')].find((e) => css(e).width === '18px' && css(e).height === '3px')
    expect(track, '没有 18×3 的导航点').toBeTruthy()
    expect(css(track!).borderTopLeftRadius).toBe('1.5px')
    const [left, right] = [...track!.children] as HTMLElement[]
    expect(css(left!).backgroundColor).toBe('rgb(0, 183, 64)')
    expect(css(right!).backgroundColor).toBe('rgb(232, 249, 238)')
    expect([css(track!.parentElement!).paddingTop, css(track!.parentElement!).paddingBottom]).toEqual(['8px', '8px'])
  })
})

describe('ProfileServiceGrid：服务栏（ddds 我的.tsx:470-488）', () => {
  it('卡片内边距 9 1 15、圆角 12、margin 9 9 0（我的.tsx:471）', async () => {
    const { root } = await renderVariant('ProfileServiceGrid')
    const c = card(root)
    expect([css(c).paddingTop, css(c).paddingLeft, css(c).paddingRight, css(c).paddingBottom]).toEqual(['9px', '1px', '1px', '15px'])
    expect(css(c).borderTopLeftRadius).toBe('12px')
    expect([css(c).marginTop, css(c).marginLeft]).toEqual(['9px', '9px'])
  })

  it('两行各 5 项，行距 12（我的.tsx:472-473、:150-164 的 svcRows）', async () => {
    const { screen } = await renderVariant('ProfileServiceGrid')
    const rects = ['商品收藏', '开具发票', '意见反馈', '扫一扫'].map((name) => screen.getByRole('button', { name }).element().getBoundingClientRect())
    const [first, fifth, sixth, tenth] = rects as DOMRect[]
    expect(Math.abs(first!.top - fifth!.top)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(sixth!.top - tenth!.top)).toBeLessThanOrEqual(0.5)
    expect(Math.round(sixth!.top - first!.bottom)).toBe(12)
  })

  it('图标容器 40×40（我的.tsx:476），标签宽 71、12px/16px #1A1A1A（:480-482）', async () => {
    const { screen } = await renderVariant('ProfileServiceGrid')
    const item = screen.getByRole('button', { name: '收货地址' }).element()
    const box = item.querySelector('img')!.parentElement!
    expect([css(box).width, css(box).height]).toEqual(['40px', '40px'])
    const label = byText(item, '收货地址')
    expect([css(label).width, css(label).fontSize, css(label).lineHeight, css(label).color]).toEqual(['71px', '12px', '16px', 'rgb(26, 26, 26)'])
  })
})
