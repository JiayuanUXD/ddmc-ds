// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md）：阶段 6 的待确认项。
// tokens.darkPalette（暗色原始色与语义映射，等设计负责人认可）、tokens.darkDerived（按规则推出、对照表里没有的取值清单）
// 都按 P7 写现状、选项、建议、决定前的做法；detail 从源文件（*.dark.json 的 darkBasis 与说明）与构建产物（tokens.json）生成，
// digest 按 detail 计算——改了暗色取值却没重新 seed，tools/governance/test/repo-drift.test.ts 会报漂移。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { run } from '../src/cli.js'
import { computeItemDigest } from '../src/digest.js'
import { itemSchema } from '../src/pending.js'
import type { PendingItem } from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

// 主会话 D1 修复轮裁定：对照表的夜间值一律按原值登记（含与已有原始色色差小于 2 的 neutral.25、675、850、950），共 16 个；
// D2 按夜间设计稿（色板对比 7768:8135、各业务页夜间稿）又登记 15 个（含 5 个带透明度的），评审修复再登记 4 个（含 1 个带透明度的），
// D3 按对照表的规则登记夜间整屏蒙层、背景图压暗用的黑色 16%、60% 两个（带透明度）；
// D4 逐个核对组件时登记 3 个（会员券面额文字 #FFF4CB；「我的」页子卡光晕用的绿 0%、80%）；
// 设计负责人 2026-10-14 决定金色标签描边按夜间稿取 #7B5A1F，登记 1 个（color.rank-gold.810），共 40 个（60% 黑色改为浅深共用）
const NEW_PRIMITIVES = [
  'color.neutral.25', 'color.neutral.400', 'color.neutral.650', 'color.neutral.675', 'color.neutral.800', 'color.neutral.850', 'color.neutral.950',
  'color.green.800', 'color.green.900', 'color.red.900', 'color.red.950', 'color.orange.800', 'color.orange.900', 'color.blue.900', 'color.blue.950',
  'color.rank-gold.850',
  'color.neutral.825', 'color.neutral.825-a0', 'color.member-gold.250', 'color.rank-gold.825', 'color.rank-gold.860', 'color.rank-gold.860-a30',
  'color.rank-gold.865', 'color.rank-gold.865-a30', 'color.rank-gold.875', 'color.red.350', 'color.red.350-a8', 'color.red.450', 'color.red.600',
  'color.red.600-a8', 'color.orange.350',
  'color.rank-gold.250', 'color.rank-gold.550', 'color.yellow.800', 'color.yellow.800-a40',
  'color.neutral.1000-a16',
  'color.rank-gold.125', 'color.green.800-a0', 'color.green.800-a80',
  'color.rank-gold.810',
]
const RULE = [
  'color.text.inverse', 'color.icon.inverse', 'color.border.subtle', 'color.brand.pressed', 'color.member.pressed', 'color.member.subtle',
  'gradient.brand', 'gradient.promo-red', 'gradient.promo-red-strong', 'gradient.promo-orange', 'gradient.promo-yellow', 'gradient.member-green',
  // D3：夜间整屏蒙层与背景图压暗（对照表的规则「全局叠加16%#000000」「背景图叠加60%的黑色」）
  'color.overlay.night-dim', 'color.overlay.image-dim',
  // 设计负责人 2026-10-14 决定会员文字夜间对比度不低于 4.5:1（对照表的规则「文字颜色或透明度需特殊处理」）：会员·文字从推不出、价格·会员从对照表移过来
  'color.member.text', 'color.price.member',
  // 主会话裁定（2026-10-14）：「分割线」是全部分割线，从描边·默认里分出 描边·分割线（浅色 #E6E6E6，夜间 #515151）
  'color.border.divider', 'color.border.button', 'color.bg.mask', 'color.overlay.mask',
]
const UNRESOLVED = [
  'color.status.warning-border', 'color.status.warning-subtle',
  'gradient.member-green-deep', 'gradient.member-gold',
]

/** 语义颜色的路径（D2 起 detail 里也有组件值的行，语义颜色的名单按这个前缀挑出来比） */
const isSemantic = (p: string) => p.startsWith('color.') || p.startsWith('gradient.')

// SEEDS[6] 是个 getter：每访问一次就从磁盘重新生成一遍——同步读全部 *.dark.json、600 KB 的 tokens.json 和 ui 的 800 多个图标 SVG。
// 这份文件原来每个 item() 都访问一次，整份文件生成二十多遍：空闲时每遍约 60 毫秒，执行机磁盘忙时一遍就到过 7 秒，
// 「7 张切图」那条因此超过默认的 5 秒（2026-10-14）。用例只读不改这些项，整份文件生成一次就够；这一次仍是整仓读文件，单独放宽到 30 秒。
let phase6: PendingItem[] = []
beforeAll(() => {
  phase6 = SEEDS[6] ?? []
}, 30_000)
const items = () => phase6
const item = (id: string) => items().find((i) => i.id === id)!
/** detail 里以「路径：」开头的行（路径在行首，后面跟全角冒号） */
const linePaths = (detail: string, prefix = '') =>
  detail
    .split('\n')
    .filter((l) => l.startsWith(prefix))
    .map((l) => /^(?:\[[^\]]+\] )?([a-z][a-z0-9.-]+)：/.exec(l.slice(prefix.length))?.[1])
    .filter((p): p is string => p !== undefined)

describe('阶段 6 固定项（组件暗黑模式 D1）', () => {
  it('SEEDS[6] 包含暗色规范和旧遮罩替代例外；均符合 itemSchema', () => {
    expect(items().map((i) => i.id)).toEqual(['tokens.darkPalette', 'tokens.darkDerived', 'exception.mask-50-replaced-by-overlay-mask'])
    for (const i of items()) {
      expect(itemSchema.safeParse(i).success, i.id).toBe(true)
      expect(i.phase).toBe(6)
      expect(i.kind).toBe(i.id.startsWith('exception.') ? 'exception' : 'scale')
    }
  })

  it('旧 50% 遮罩登记替代例外，精确关联普查值并说明 60% 替代变量', () => {
    const exception = item('exception.mask-50-replaced-by-overlay-mask')
    expect(exception.kind).toBe('exception')
    expect(exception.values).toEqual([{ group: 'color', key: '#000000@0.5' }])
    expect(exception.detail).toBe('旧弹窗遮罩 50% 已统一为 60%，由 color.overlay.mask 替代（设计负责人 2026-10-16）')
  })

  it('说明写了现状、选项、建议与决定前的做法（P7），并点名设计依据 Figma J8ggVhfJYKHceGctw21hOo 7256:28010', () => {
    for (const i of items().filter((i) => i.kind === 'scale')) {
      for (const word of ['现状', '选项', '建议', '决定前', 'Figma J8ggVhfJYKHceGctw21hOo 7256:28010']) expect(i.summary, `${i.id} 缺「${word}」`).toContain(word)
    }
  })

  it('detail 非空，digest 按 detail 计算（内容会随 D2 补组件值的暗色取值而变，改了 detail 才会重新提请确认）', () => {
    for (const i of items()) {
      expect(i.detail, `${i.id} 缺 detail`).toBeTruthy()
      expect(i.digest, i.id).toBe(computeItemDigest({ detail: i.detail }))
    }
  })

  it('tokens.darkPalette：列出新登记的 40 个暗色原始色（D4 加 3 个，2026-10-14 加 1 个），以及按对照表取值的 31 个语义颜色（白天 → 夜间），不列推出来的', () => {
    const detail = item('tokens.darkPalette').detail!
    expect(linePaths(detail, '原始色 ')).toEqual(NEW_PRIMITIVES.slice().sort())
    const semantic = linePaths(detail, '语义 ')
    expect(semantic).toHaveLength(31)
    for (const p of [...RULE, ...UNRESOLVED]) expect(semantic, p).not.toContain(p)
    expect(detail).toContain('color.text.primary：浅色 #1A1A1A（{color.neutral.900}）→ 夜间 #F9F9F9（{color.neutral.25}）')
    expect(detail).toContain('color.bg.page：浅色 #F5F5F5（{color.neutral.50}）→ 夜间 #0C0C0C（{color.neutral.950}）')
    expect(detail).toContain('color.bg.card：浅色 #FFFFFF（{color.white.1000}）→ 夜间 #1F1F1F（{color.neutral.850}）')
    // 语义颜色一条都不复用已有原始色（新原始色自己的说明里会写「按原值登记、不复用」，不在这里查）
    for (const l of detail.split('\n').filter((x) => x.startsWith('语义 '))) expect(l).not.toContain('复用')
    expect(item('tokens.darkPalette').summary).toContain('40 个')
  })

  // 组件暗黑模式 D2：组件值按对照表取的、按夜间设计稿取的也列在 tokens.darkPalette（取值来自设计稿，等设计负责人认可）；
  // 按规则推出与推不出的组件值不列在这里（列在 tokens.darkDerived）。评审修复后：对照表 11、夜间设计稿 70；D3 加跟随页面主题的横条（对照表）1 个
  // D4：按对照表加规格占位图标 1 个、勾选按钮未选中描边改按 checkbox 规则减 1 个（12），按夜间设计稿加底部导航底、会员券面额文字与按钮文字 3 个（73）
  // 设计负责人 2026-10-14：金色标签描边 3 个从对照表改按夜间稿（9、76）；价格·会员从对照表移到 tokens.darkDerived（语义颜色 31）
  it('tokens.darkPalette：另列按对照表取夜间值的 9 个组件值、按夜间设计稿取夜间值的 85 个组件值，各有小标题与个数', () => {
    const detail = item('tokens.darkPalette').detail!
    const component = linePaths(detail, '组件值 ')
    expect(component).toHaveLength(9 + 85)
    expect(new Set(component).size).toBe(component.length)
    expect(detail).toMatch(/按对照表取夜间值的设计变量（40 个，语义颜色 31、组件值 9）/)
    expect(detail).toMatch(/按夜间设计稿取夜间值的组件值（85 个）/)
    expect(detail).toContain('组件值 product-card.tag-orange-bg：浅色 #FFF8F2（{color.orange.50}）→ 夜间 #392A1C（{color.orange.900}）')
    expect(detail).toContain('组件值 coupon-card.stamp-color：浅色 #F0CB72（{color.member-gold.300}）→ 夜间 #F3DB98（{color.member-gold.250}）')
    // 按夜间稿取、白天取值又在对照表里的（促销栏金色券的字，对比度不够，按疯抢页夜间稿取浅金字），写出被偏离的那一行
    expect(detail).toMatch(/组件值 promo-bar\.gold-chip-text：[^\n]*（对照表有 #955931 → #955931，没照它取）/)
    // 设计负责人 2026-10-14：金色标签描边按夜间稿取 #7B5A1F（原来按对照表取 #735520、夜间稿记成反向证据），现在写出被偏离的对照表那一行
    for (const p of ['promo-bar.gold-chip-border', 'promo-bar.surge-border', 'product-card.green-cashback-border']) {
      expect(detail).toMatch(new RegExp(`组件值 ${p.replace(/\./g, '\\.')}：浅色 #E3CA9E（[^）]+）→ 夜间 #7B5A1F（\\{color\\.rank-gold\\.810\\}）（对照表有 #E3CA9E → #735520，没照它取）`))
    }
    expect(detail).not.toContain('没照它取）（夜间稿 3777:76557')
    expect(item('tokens.darkPalette').summary).toMatch(/85 个组件值按夜间设计稿/)
    expect(item('tokens.darkPalette').summary).toMatch(/金色标签描边[^。]*设计负责人 2026-10-14[^。]*#7B5A1F[^。]*color\.rank-gold\.810/)
  })

  // 组件暗黑模式 D3：HomeIndicator 的 mode 不传时跟随页面主题，按对照表 #000000 → #FFFFFF 取白条；夜间稿里的横条是 #F9F9F9（反向证据）
  it('tokens.darkPalette：跟随页面主题的横条按对照表取白条，detail 写出夜间稿的取值，摘要单独点名这一问（不混进金色描边那一句）', () => {
    const i = item('tokens.darkPalette')
    expect(i.detail).toMatch(/组件值 home-indicator\.bar-color：浅色 #000000（\{home-indicator\.bar-color-light\}）→ 夜间 #FFFFFF（\{home-indicator\.bar-color-dark\}）（夜间稿 2102:33438 是 #F9F9F9，没照它取）/)
    expect(i.summary).toMatch(/home-indicator\.bar-color[^。]*#F9F9F9/)
    expect(i.summary).not.toMatch(/home-indicator\.bar-color[^。]*#735520/)
  })

  // D2 起组件值按规则推出的、推不出的也列在这里（评审修复后 58、39）；D3 加两个夜间专用图层（按规则推出）
  // D4：品控溯源标题字的渐变与叠加层从按规则推出改为推不出（卡片底改深后看不清），字母键底新增为推不出，会员券面额文字从推不出改按夜间稿
  // 设计负责人 2026-10-14：会员·文字（推不出）、价格·会员（对照表）改为按规则推出（会员文字夜间对比度不低于 4.5:1）
  // 设计负责人 2026-10-27：标题栏高度统一（NavBar 改用 nav-bar.height，2026-10-28 由 42 改 44）+ 沉浸式页头压暗层（secondary-template.header-scrim，按规则推出）→ 组件值按规则推出 59 → 60
// 设计负责人 2026-10-28：状态栏去掉灵动岛（删除 status-bar.pill-bg）→ 组件值按规则推出 60 → 59、derive 组件值 101 → 100
  // 2026-10-28：通知条「重要」类型文字（notice-bar.important-text）浅色改深黄棕、夜间保持警示黄（按规则推出）→ 组件值按规则推出 59 → 60、derive 组件值 100 → 101
  it('tokens.darkDerived：列出24个语义颜色与全部规则推导/待确认组件值（规则122、待确认88），每条带推导理由', () => {
    const detail = item('tokens.darkDerived').detail!
    const rule = linePaths(detail, '[按规则推出] ')
    const unresolved = linePaths(detail, '[推不出] ')
    expect(rule.filter(isSemantic).sort()).toEqual(RULE.slice().sort())
    expect(unresolved.filter(isSemantic).sort()).toEqual(UNRESOLVED.slice().sort())
    // 统一步进器后删除独立禁用色，复用 cart-button.disabled-fill，按规则推导与偏离对照表的组件值各减少一条。
    // 优惠券新增9个与疯抢新增3个按既有暗色规则取值的组件变量，逐项核对，不能只放宽总数。
    const couponRules = ['best-offer-bg', 'checkout-best-offer-bg', 'checkout-member-divider', 'detail-bg', 'inactive-bg', 'inactive-border', 'regular-corner-bg', 'stack-bg', 'stack-shadow'].map(name => `coupon-card.${name}`)
    expect(rule).toEqual(expect.arrayContaining(couponRules))
    // 叮咚超市页新增 5 个按规则推出的组件夜间值（supermarket-*）
    const supermarketRules = rule.filter((p) => p.startsWith('supermarket-'))
    expect(supermarketRules).toHaveLength(5)
    // 首页券弹窗新增 6 个按规则推出的组件夜间值（home-coupon-modal.*）
    const homeCouponRules = rule.filter((p) => p.startsWith('home-coupon-modal.'))
    expect(homeCouponRules).toHaveLength(6)
    // 品质之爱 v13.x 设计稿明确未支持暗黑模式，16 个颜色／渐变按固定浅色规则登记。
    const qualityLoveRules = rule.filter((p) => p.startsWith('quality-channel-') || p.startsWith('quality-product-card.'))
    expect(qualityLoveRules).toHaveLength(16)
    expect(qualityLoveRules).toContain('quality-channel-feed.depth-border')
    expect(qualityLoveRules).toContain('quality-product-card.reason-text-shade')
    // 首页新品频道页头新增 1 个按规则推出的组件夜间值（new-arrivals-header.hero-body-bg）
    const newArrivalsRules = rule.filter((p) => p.startsWith('new-arrivals-header.'))
    expect(newArrivalsRules).toHaveLength(1)
    expect(rule.filter((p) => !isSemantic(p))).toHaveLength(85 + couponRules.length + supermarketRules.length + homeCouponRules.length + qualityLoveRules.length + newArrivalsRules.length)
    // 疯抢补充稿增加营销颜色/渐变，尚无夜间稿；逐项列为待负责人决定。
    expect(unresolved.filter((p) => !isSemantic(p))).toHaveLength(88)
    expect(unresolved).toEqual(expect.arrayContaining(['frenzy-product-card.compact-info-gradient', 'frenzy-section.chip-bg', 'frenzy-section.chip-text', 'frenzy-section.title-badge-bg', 'frenzy-section.wash', 'frenzy-section.warm-wash', 'frenzy-section.page-background', 'frenzy-section.panel-blue', 'frenzy-section.panel-countdown-bg', 'frenzy-section.panel-header-blue', 'frenzy-section.panel-header-wash', 'frenzy-section.panel-header-fade']))
    expect(rule).toEqual(expect.arrayContaining(['search-content.ranking-background', 'search-content.ranking-inset-shadow', 'search-content.ranking-ribbon-background']))
    expect(rule).toEqual(expect.arrayContaining(['button.ranking-inset-shadow', 'search-ranking-card.action-bg', 'search-ranking-card.action-text', 'search-promotion-card.exchange-bg']))
    for (const line of detail.split('\n').filter((l) => l.startsWith('['))) expect(line.split('：').slice(2).join('：').length, line).toBeGreaterThan(20)
    expect(item('tokens.darkDerived').summary).toMatch(/语义颜色按规则推出 20 个、推不出 4 个/)
    expect(item('tokens.darkDerived').summary).toMatch(/组件值按规则推出 122 个、推不出 88 个/)
  })

  // 评审修复 I2：分割线按规则取 #2D2D2D，夜间稿的 #515151 是反向证据。设计负责人 2026-10-14 决定分割线取 5 号色 #515151（依据业务页走查标注），
  // 原来的 4 条反向证据现在照夜间稿取；提单页夜间稿仍画 #2D2D2D 的 2 条按决定不照它取，detail 写出节点与取值，摘要写决定、不再提问
  it('tokens.darkDerived：分割线按设计负责人 2026-10-14 的决定取 #515151；夜间稿仍画 #2D2D2D 的 2 条，detail 写出夜间稿的节点与取值；摘要不再问「分割线夜间是 #2D2D2D 还是 #515151」', () => {
    const i = item('tokens.darkDerived')
    const lines = i.detail!.split('\n')
    for (const [p, ev] of [['checkout-address-delivery.remark-border', '6105:5813 是 #2D2D2D'], ['checkout-price-detail.subtotal-border', '6105:5929 是 #2D2D2D'], ['tab-bar.top-border', '2102:33437 是 #2D2D2D']]) {
      const line = lines.find((l) => l.includes(` ${p}：`))
      expect(line, p).toContain(`→ 夜间 #515151（{color.border.divider}）`)
      expect(line, p).toContain(`（夜间稿 ${ev}，没照它取）`)
    }
    for (const p of ['order-info-rows.divider', 'coupon-card.divider', 'coupon-card.member-divider', 'coupon-card.regular-border']) {
      const line = lines.find((l) => l.includes(` ${p}：`))
      expect(line, p).toContain('→ 夜间 #515151（{color.border.divider}）；')
    }
    expect(lines.filter((l) => /（夜间稿 \d+:\d+ 是 #[0-9A-F]{6}，没照它取）/.test(l))).toHaveLength(3)
    // 主会话裁定（2026-10-14）：描边·默认画的分割线也改用 描边·分割线，摘要写分工，不再问「要不要一起改」
    expect(i.summary).toMatch(/color\.border\.divider[^。]*#515151/)
    expect(i.summary).not.toContain('要不要一起改成 #515151')
    expect(i.summary).not.toContain('#2D2D2D 还是 #515151')
    expect(i.summary).toMatch(/设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151[^。]*5834:21145[^。]*5834:23918/)
    // 评审修复 I1：对比度不足、列为推不出的组合在摘要里点名。D4 修好了会员券主色与键盘字两组（会员券主色不再是推不出、改按夜间稿），
    // 摘要只剩 TOP 字样，另写一句 D4 怎么修的；keyboard.key-text 仍在「对照表里有、故意没照表取」那一句里点名
    for (const p of ['keyboard.key-text', 'promo-bar.top-tag-text', 'keyboard.key-bg']) expect(i.summary, p).toContain(p)
    expect(i.summary).toMatch(/列为推不出的 1 条[^。]*promo-bar\.top-tag-text/)
    expect(i.summary).toMatch(/D2 时另有两组，D4 已修/)
  })

  // D1 评审 M2：3 条的白天取值对照表里有，只是按用途故意没照表取——摘要单独点出来，免得设计负责人当成「表里没有」略过；
  // 「色差小于 2」只用来把浅色取值归到对照表的某一行（color.member.subtle），夜间值仍取那一行的原值，与「暗色色板不按色差复用」不矛盾
  // D2 起组件值也有：横条、键盘文字、按钮与加号的禁用填充、轮播选中点按用途保持原值，分割线与标签底按规则取 6 号色；
  // 评审修复后又有 3 条棕字（#955931）放在深金底上对比度不够，暂取浅字——共 13 条
  // D4 加字母键底 keyboard.key-bg（整套浅色键盘保持白色，没照 #FFFFFF → #1F1F1F 取）、勾选按钮未选中描边（按 checkbox 规则，没照 #CCCCCC → #515151 取）、灰色标签浅底（按标签填充规则，没照 #F5F5F5 → #0C0C0C 取），组件值 16 条
  // 设计负责人 2026-10-14：价格·会员为了夜间对比度不低于 4.5:1 没照「#218F47 → #218F47」取（语义颜色 4 条）；分割线改取 #515151 之后，白天 #CCCCCC 的
  // coupon-card.divider、search-bar.divider-bg 正好就是对照表 #CCCCCC → #515151 那一行，不再是偏离（组件值 19 条）
  // 主会话裁定（2026-10-14）：描边·分割线（白天 #E6E6E6）与底部导航上边线按决定取 #515151，没照 #E6E6E6 → #2D2D2D 取（语义 5 条、组件值 15 条）
// 设计负责人 2026-10-28：状态栏去掉灵动岛（删除 status-bar.pill-bg）→ 组件值 15 → 14 条、共 21 → 20 行
  it('tokens.darkDerived：摘要单独点出对照表里有、故意没照表取的语义颜色 6 条与组件值 22 条，detail 里每一行写出被偏离的那一行；写清色差小于 2 只用于找对照表的行', () => {
    const i = item('tokens.darkDerived')
    expect(i.summary).toContain('语义颜色 6 条')
    expect(i.summary).toContain('组件值 22 条')
    for (const p of ['color.border.button', 'color.text.inverse', 'color.icon.inverse', 'color.border.subtle', 'color.border.divider', 'color.price.member', 'tab-bar.top-border']) expect(i.summary, p).toContain(p)
    const lines = i.detail!.split('\n')
    for (const [p, row] of [['color.border.button', '#CCCCCC → #515151'], ['color.text.inverse', '#FFFFFF → #1F1F1F'], ['color.icon.inverse', '#FFFFFF → #1F1F1F'], ['color.border.subtle', '#F5F5F5 → #0C0C0C'], ['color.border.divider', '#E6E6E6 → #2D2D2D'], ['color.price.member', '#218F47 → #218F47'], ['tab-bar.top-border', '#E6E6E6 → #2D2D2D'], ['quality-channel-feed.depth-border', '#CCCCCC → #515151'], ['quality-product-card.reason-text-shade', '#000000 → #FFFFFF']]) {
      const line = lines.find((l) => l.includes(` ${p}：`))
      expect(line, p).toBeDefined()
      expect(line, p).toContain(`对照表有 ${row}，没照它取`)
    }
    expect(lines.filter((l) => /（对照表有 [^）]*，没照它取）/.test(l))).toHaveLength(6 + 22)
    for (const p of ['home-indicator.bar-color-light', 'notification.tag-bg']) expect(i.summary, p).toContain(p)
    expect(i.summary).not.toContain('search-bar.divider-bg')
    expect(i.summary).toMatch(/色差小于 2[^。]*归到对照表[^。]*原值/)
  })

  // 设计负责人 2026-10-14：会员文字夜间对比度不低于 4.5:1，换成会员绿色阶里更浅的一档；摘要写决定与取值，不再写「会员文字深绿 #006600 保留但对比度不足」
  it('tokens.darkDerived 摘要：会员文字按设计负责人 2026-10-14 的决定不低于 4.5:1，写出取值；不再把它列为推不出', () => {
    const s = item('tokens.darkDerived').summary
    expect(s).toMatch(/会员文字[^。]*设计负责人 2026-10-14[^。]*4\.5:1[^。]*#5EBC79/)
    expect(s).not.toContain('#006600 保留')
    expect(s).not.toMatch(/尤其会员文字的对比度/)
  })

  // 组件暗黑模式 D3（主会话补充说明裁定 5）：Icon 组件把 SVG 里的十六进制颜色换成 currentColor；换完仍写死颜色、又看得见的图标
  // 夜间不会跟着变，没有夜间设计的保留，列进 tokens.darkDerived。名单由扫描 packages/ui/src/icon/svg 得出（与 packages/ui/test/icon-dark.test.tsx 同一结论）
  it('tokens.darkDerived：列出 Icon 里换成 currentColor 后仍写死颜色的图标（like-filled、Dislike-filled 的白色描边），写尺寸、颜色与处理理由；摘要点名', () => {
    const i = item('tokens.darkDerived')
    const lines = i.detail!.split('\n').filter((l) => l.startsWith('[写死颜色的图标] '))
    expect(lines.map((l) => /^\[写死颜色的图标\] Icon (.+?)（/.exec(l)?.[1])).toEqual(['Close filled', 'Dislike-filled', 'like-filled'])
    for (const l of lines) {
      expect(l).toContain(l.includes('Close filled')?'（16）':'（12、16、24、32）')
      expect(l).toContain('white（描边）')
      expect(l).toContain('理由：')
    }
    expect(i.summary).toMatch(/写死颜色的图标 3 个[^。]*Close filled、Dislike-filled、like-filled/)
  })

  // 组件暗黑模式 D4（主会话补充说明必做 4，D3 评审 Minor 3）：原始色的来源计数按「对照表与规则」算，D3 按规则登记的两个遮罩黑不再算成「D1 按对照表」
  it('tokens.darkPalette 摘要：对照表与规则 17 个拆成 D1 按对照表 16 个、D3 按规则 1 个（16% 夜间蒙层）', () => {
    const s = item('tokens.darkPalette').summary
    expect(s).toMatch(/对照表与规则 17 个（D1 按对照表 16 个，D3 按规则 1 个：color\.neutral\.1000-a16）/)
    expect(s).not.toContain('D1 按对照表 18 个')
  })

  // 组件暗黑模式 D4（D3 评审 Minor 2）：半屏面板遮罩的夜间稿证据回写到治理项——取值仍按推不出处理，不擅改
  it('tokens.darkDerived 摘要：遮罩写出夜间稿的证据（分类页底部弹框遮罩 2102:33452 60%，各处 50%–70% 不统一）与面板底 #2D2D2D vs 卡片底 #1F1F1F', () => {
    const s = item('tokens.darkDerived').summary
    expect(s).toMatch(/遮罩浅深色统一黑色 60%[^。]*2102:33452[^。]*60%/)
    expect(s).toMatch(/50%–70%/)
    expect(s).toMatch(/面板底[^。]*2102:33453[^。]*#2D2D2D[^。]*#1F1F1F/)
  })

  // 组件暗黑模式 D4：直接 <img> 的切图逐个看过暗色截图，单色的换成了颜色取设计变量的单色图层；没换、夜间保持原样的列进 tokens.darkDerived
  // D4 评审修复轮：「榜单」未选中图标是纯单色切图，改为着色（I1），移出清单；「免配送费」子卡底图、今日疯抢翻牌卡切图自带白底（Minor 1、2），补进清单
  it('tokens.darkDerived：列出夜间保持原样的 7 张切图（路径、颜色、理由），摘要点名个数与处理办法', () => {
    const i = item('tokens.darkDerived')
    const lines = i.detail!.split('\n').filter((l) => l.startsWith('[保持原样的切图] '))
    expect(lines.map((l) => /^\[保持原样的切图\] (\S+?)：/.exec(l)?.[1])).toEqual([
      'packages/ui/src/tab-bar/assets/rank-selected.svg',
      'packages/biz/src/product-card/assets/tag-expand.svg',
      'packages/biz/src/today-frenzy/assets/flip-card.svg',
      'packages/blocks/src/profile-header/assets/member-years-badge.svg',
      'packages/blocks/src/profile-header/assets/subcard-delivery.png',
      'packages/blocks/src/ad-slot/assets/placeholder.png',
      'packages/blocks/src/product-summary/assets/sincerity-card.png',
    ])
    for (const l of lines) expect(l).toMatch(/颜色画在图片里（[^）]+），夜间不跟着变；理由：.{20,}/)
    expect(i.summary).toMatch(/保持原样、等设计负责人定的 7 张/)
    expect(i.summary).toMatch(/单色图层/)
  })

  // 设计负责人 2026-10-14：金色标签描边 3 个改按夜间稿取，也是「白天取值在对照表里、夜间稿给了别的取值」；新原始色 color.rank-gold.810 单独计数
  it('tokens.darkPalette 摘要：按夜间设计稿取、白天取值在对照表里的组件值单独点名（金色券的字、会员券面额文字与按钮文字、底部导航底、金色标签描边）', () => {
    const s = item('tokens.darkPalette').summary
    expect(s).toMatch(/其中 12 个的白天取值在对照表里、夜间稿给了别的取值[^。]*coupon-card\.member-accent、coupon-card\.member-use-text、product-card\.green-cashback-border、promo-bar\.gold-chip-border、promo-bar\.gold-chip-text、promo-bar\.surge-border、search-field\.input-bg、search-field\.overlay-input-bg、search-field\.overlay-term-bg、search-field\.term-bg、search-header\.light-ink、tab-bar\.bg/)
    expect(s).toMatch(/D4 逐个核对组件时 3 个（color\.green\.800-a0、color\.green\.800-a80、color\.rank-gold\.125/)
    expect(s).toMatch(/设计负责人 2026-10-14 决定后 1 个（color\.rank-gold\.810/)
  })

  // 组件暗黑模式 D4：业务页夜间稿上的设计走查标注（分割线 515151、弹窗底、输入框底、背景图 54%）与现在的取值不一致，写进摘要作为证据
  it('tokens.darkDerived 摘要：写出业务页夜间稿上的走查标注（节点）与按裁定先取对照表与规则的做法', () => {
    const s = item('tokens.darkDerived').summary
    for (const node of ['6887:1440', '5862:21682', '5834:21113', '5834:21153', '2310:69916', '5834:23108', '5834:21941', '6887:86373', '517:25910', '2310:68625']) expect(s, node).toContain(node)
    expect(s).toMatch(/走查[^。]*先取对照表与规则/)
    // 评审 Minor 7：标注里带 ✅ 的（走查认为稿里已经改了）要转述出来；分割线一问牵动的设计变量最多，列为合入 main 之前要定的头号问题
    expect(s).toMatch(/带 ✅[^。]*5862:21682[^。]*5834:21113[^。]*5834:21153[^。]*5834:23108[^。]*5834:21941/)
    // 设计负责人 2026-10-14 已按这些标注决定分割线取 #515151，摘要不再把它列为合入前要定的问题
    expect(s).not.toMatch(/合入 main 之前[^。]*分割线夜间是 #2D2D2D 还是 #515151/)
    expect(s).toMatch(/分割线一问设计负责人 2026-10-14 已按这些标注决定取 #515151/)
  })

  it('import 不读文件：只有访问 SEEDS[6] 才生成（与阶段 1 的 tokens.provisional 一样懒加载）', async () => {
    vi.resetModules()
    const buildPhase6 = vi.fn(() => {
      throw new Error('不应该在 import 阶段就被调用')
    })
    vi.doMock('../src/seeds-phase6.js', () => ({ buildPhase6 }))
    try {
      const { SEEDS: fresh } = await import('../src/seeds.js')
      expect(buildPhase6).not.toHaveBeenCalled()
      expect(fresh[0]!.length).toBeGreaterThan(0)
      expect(buildPhase6).not.toHaveBeenCalled()
      expect(() => fresh[6]).toThrow('不应该在 import 阶段就被调用')
    } finally {
      vi.doUnmock('../src/seeds-phase6.js')
      vi.resetModules()
    }
  })

  // 走真实的命令行：check、seed、check 各自从磁盘生成一遍阶段 6 的项（三遍整仓读文件，见上面 phase6 的说明），磁盘忙时会慢，单独放宽到 30 秒
  it('pnpm governance seed --phase 6 之后，check --phase 6 列出三项并以非零退出', { timeout: 30_000 }, () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-phase6-'))
    try {
      const logs: string[] = []
      const out = { log: (s: string) => logs.push(s), error: (s: string) => logs.push(s) }
      expect(run(['check', '--phase', '6'], root, out, () => '2026-10-09')).toBe(1)
      expect(logs.join('\n')).toContain('尚未写入阶段 6 的固定待确认项')
      logs.length = 0
      expect(run(['seed', '--phase', '6'], root, out, () => '2026-10-09')).toBe(0)
      logs.length = 0
      expect(run(['check', '--phase', '6'], root, out, () => '2026-10-09')).toBe(1)
      const text = logs.join('\n')
      expect(text).toContain('阶段 6 还有 3 条待确认')
      expect(text).toContain('tokens.darkPalette')
      expect(text).toContain('tokens.darkDerived')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
