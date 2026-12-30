// 组件暗黑模式 D2（docs/superpowers/plans/2026-10-09-dark-mode.md）：组件值的暗色取值。
// 设计依据：Figma J8ggVhfJYKHceGctw21hOo——7256:28010「配色方案及规范」（白天/夜间对照表与规则）、7768:8135「暗夜模式配色方案 — Light / Dark 色板对比」
// 与各业务页的夜间稿；节点逐个用 Figma API 核对过（docs/superpowers/reports/2026-10-09-dark-mode-evidence/D2/），登记在
// tools/structure/test/fixtures/figma-verified-nodes.json（tools/structure 的测试核对说明里写到的节点都在清单里）。
//
// 守卫（主会话补充说明裁定 4）：每个颜色类组件值（color、gradient、shadow）要么浅色改成引用语义颜色、夜间跟着语义颜色变，
// 要么在 <组件>.dark.json 里写了夜间取值并标依据（darkBasis）——对照表（spec）、夜间设计稿（design）、按规则推出（rule）、
// 推不出（unresolved，进治理项 tokens.darkDerived）；夜间取值与浅色相同的（夜间不变）在说明里写明理由。
// 浅色解析值一条都不许变：与 D2 之前的产物（fixtures/component-colors-light.json）逐条比对。
// 新登记暗色原始色说明里写的色差在 tools/figma/test/dark-palette.test.ts 复算。
//
// D2 评审修复（.superpowers/sdd/dark-mode/review-D2.md，主会话裁定）：
// - I3：颜色类组件值按取值认，不只看 $type——值里带颜色字面值、或引用了颜色类设计变量的都算（keyboard.key-shadow、switch.thumb-shadow 是 string）；
// - I2：取舍顺序是「对照表与规则 → 对照表外的看夜间稿 → 待确认」，所有分割线统一取 6 号色 #2D2D2D，夜间稿的 #515151 用 darkDesignOverride 记成反向证据
//   （设计负责人 2026-10-14 决定分割线改取 5 号色 #515151，依据业务页走查标注，见下方 DIVIDERS；夜间稿仍画 #2D2D2D 的两条改记反向证据）；
// - I1：同一组件里成对的「底 + 字」夜间对比度不低于 3:1，达不到的必须列为推不出（进 tokens.darkDerived）并在说明里写对比度。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadTokenManifest, type TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(PKG_ROOT, 'src')
const DIST = join(PKG_ROOT, 'dist')
const DARK_KEY = 'J8ggVhfJYKHceGctw21hOo'
const FIGMA_SPEC = `Figma ${DARK_KEY} 7256:28010`
const COLOR_TYPES = new Set(['color', 'gradient', 'shadow'])
/** 取值里的颜色字面值：#RGB…#RRGGBBAA、rgb()/rgba()/hsl()/hsla() */
const COLOR_LITERAL = /#[0-9A-Fa-f]{3,8}\b|\b(?:rgba?|hsla?)\(/
/** 夜间对比度底线 3:1：WCAG 2.x 1.4.11（非文字内容）与 1.4.3 大号文字的最低对比度。标签、角标上的字很小，按正文 4.5:1 浅色稿里本来就有不少达不到，这里不强求 */
const MIN_CONTRAST = 3

/** 对照表「配色方案(适用于全局叠加16%#000000）」：白天 → 夜间（与 dark-mode.test.ts 同一张表） */
const SPEC: Record<string, string> = {
  '#000000': '#FFFFFF', '#1A1A1A': '#F9F9F9', '#4D4D4D': '#999999', '#808080': '#999999', '#B3B3B3': '#5C5C5C', '#CCCCCC': '#515151',
  '#E6E6E6': '#2D2D2D', '#F5F5F5': '#0C0C0C', '#FFFFFF': '#1F1F1F', '#EDEDED': '#2D2D2D',
  '#00B740': '#00B740', '#FF3133': '#FF3133', '#218F47': '#218F47', '#009BFF': '#009BFF', '#FF7A00': '#FF7A00', '#FFB51C': '#FFB51C',
  '#955931': '#955931', '#D29F24': '#D29F24',
  '#F2FBF5': '#16301F', '#EBF8F0': '#16301F', '#B3E9C6': '#1F723C', '#FFF5F5': '#352020', '#FFC1C2': '#812425',
  '#FFF8F2': '#392A1C', '#FFD7B3': '#975415', '#F2FAFF': '#1A2B36', '#B3E1FF': '#146498', '#E3CA9E': '#735520',
}

/** 浅色改成引用语义颜色的 21 个组件值（白天取值与这个语义颜色相同，或就是这个语义角色；解析值不变） */
const SEMANTIC_REPOINT: Record<string, string | string[]> = {
  'button.neutral-border': '{color.border.button}',
  'coupon-card.checkout-unavailable-bg': '{color.status.error-subtle}',
  'dingdong-features.tile-text-color': '{color.text.primary}',
  'faq.question-tag-bg': '{color.status.warning}',
  'frenzy-countdown.digit-bg': '{color.price.default}',
  'icon-grid.badge-bg': '{color.status.error}',
  'icon-grid.block-bg-gradient': ['{color.bg.card}', '{color.bg.page}'],
  'icon-grid.label-color-standard': '{color.text.secondary}',
  'price-estimate.header-bg': '{color.status.error-subtle}',
  'product-card.tag-blue-bg': '{color.status.info-subtle}',
  'product-card.tag-blue-border': '{color.status.info-border}',
  'promo-bar.red-chip-bg': '{color.status.error-subtle}',
  'promo-bar.red-chip-border': '{color.status.error-border}',
  'secondary-template.header-backdrop': ['{color.brand.default}', '{color.bg.page}'],
  'service-bar.delivery-badge-bg': '{color.status.info-subtle}',
  'service-bar.delivery-badge-border': '{color.status.info-border}',
  'tag.bg-blue-subtle': '{color.status.info-subtle}',
  'tag.bg-red-subtle': '{color.status.error-subtle}',
  'today-frenzy.brand-text-color': '{color.text.tertiary}',
  'today-frenzy.module-bg-base': '{color.bg.card}',
  'today-frenzy.separator-color': '{color.text.primary}',
  'today-frenzy.subtitle-text-color': '{color.text.tertiary}',
}

/** 白天取值在对照表里有、夜间却没照那一行取的组件值：源文件写 darkSpecOverride（被偏离的那一行），治理项单独点出 */
const SPEC_OVERRIDES: Record<string, string> = {
  // 品质之爱原稿明确未支持暗黑模式，深度浮球固定浅色描边。
  'quality-channel-feed.depth-border': '#CCCCCC → #515151',
  'quality-product-card.reason-text-shade': '#000000 → #FFFFFF',
  'search-field.overlay-input-bg':'#FFFFFF → #1F1F1F',
  'search-field.overlay-term-bg':'#B3B3B3 → #5C5C5C',
  'search-header.light-ink':'#1A1A1A → #F9F9F9',
  'payment-benefit-bar.notice-amount': '#E3CA9E → #735520',
  'search-field.input-bg': '#FFFFFF → #1F1F1F',
  'search-field.term-bg': '#B3B3B3 → #5C5C5C',
  'search-ranking-card.action-text': '#FFFFFF → #1F1F1F',
  'floating-action.arrow-color': '#1A1A1A → #F9F9F9',
  'cart-benefit-card.benefit-action': '#218F47 → #218F47',
  'cart-gift-card.tag-text': '#955931 → #955931',
  'floating-action.close-fill': '#CCCCCC → #515151',
  'sheet.scrollbar-color': '#B3B3B3 → #5C5C5C',
  'cart-button.disabled-fill': '#CCCCCC → #515151',
  'home-indicator.bar-color-dark': '#FFFFFF → #1F1F1F',
  'home-indicator.bar-color-light': '#000000 → #FFFFFF',
  'keyboard.key-text': '#000000 → #FFFFFF',
  'notification.tag-bg': '#808080 → #999999',
  'product-card.rank-tag-text': '#955931 → #955931',
  'profile-header.subcard-tag-color': '#955931 → #955931',
  'promo-bar.gold-chip-text': '#955931 → #955931',
  'promo-bar.surge-text': '#955931 → #955931',
  'swiper.indicator-active-dot-color': '#FFFFFF → #1F1F1F',
  // D4：会员券的面额文字与按钮文字按优惠券夜间稿换色（#FFF4CB、#77553A）；整套浅色键盘的字母键底保持白色；底部导航夜间按夜间稿取卡片底
  'coupon-card.member-accent': '#955931 → #955931',
  'coupon-card.member-use-text': '#955931 → #955931',
  'keyboard.key-bg': '#FFFFFF → #1F1F1F',
  'tab-bar.bg': '#F5F5F5 → #0C0C0C',
  // D4 核对 checkbox：配色说明的「checkbox-描边色替换为3号色#999999」比中性灰一行 #CCCCCC → #515151 更具体
  'select-button.unselected-stroke': '#CCCCCC → #515151',
  // D4 核对标签：配色说明的「标签-填充色替换为6号色」比页面背景一行 #F5F5F5 → #0C0C0C 更具体
  'tag.bg-neutral-subtle': '#F5F5F5 → #0C0C0C',
  // 设计负责人 2026-10-14：金色标签描边以夜间稿为准取 #7B5A1F，不照对照表这一行（分割线改取 #515151 之后，coupon-card.divider、search-bar.divider-bg
  // 的白天 #CCCCCC 正好就是对照表 #CCCCCC → #515151 那一行，不再是偏离，从名单里去掉）
  'product-card.green-cashback-border': '#E3CA9E → #735520',
  'promo-bar.gold-chip-border': '#E3CA9E → #735520',
  'promo-bar.surge-border': '#E3CA9E → #735520',
  // 主会话裁定（2026-10-14）：底部导航上边线是分割线，白天 #E6E6E6 在对照表里是 #E6E6E6 → #2D2D2D，按决定取 #515151
  'tab-bar.top-border': '#E6E6E6 → #2D2D2D',
}

/** 夜间稿另有取值、按「对照表与规则优先」没照它取的组件值：源文件写 darkDesignOverride（「节点 取值」），交设计负责人（评审 I2、M1） */
const DESIGN_OVERRIDES: Record<string, string> = {
  // D3：跟随页面主题的横条按对照表 #000000 → #FFFFFF 取白条，夜间稿里的横条是 #F9F9F9
  'home-indicator.bar-color': '2102:33438 #F9F9F9',
  // 设计负责人 2026-10-14 决定分割线取 5 号色 #515151（依据业务页走查标注），提单页夜间稿这两条线画的是 #2D2D2D，按决定不照它取。
  // 原来夜间稿是 #515151 的 4 条分割线（优惠券 3 条、订单信息行）与金色标签描边 2 条（夜间稿 #7B5A1F）现在照夜间稿取，不再是反向证据
  'checkout-address-delivery.remark-border': '6105:5813 #2D2D2D',
  'checkout-price-detail.subtotal-border': '6105:5929 #2D2D2D',
  // 主会话裁定（2026-10-14）：底部导航上边线也是分割线，单独登记为组件值取 #515151；夜间稿 2102:33437 画的是 #2D2D2D，照上面两条记反向证据
  'tab-bar.top-border': '2102:33437 #2D2D2D',
}

const PAYMENT_ADDED: Record<string, unknown> = {
  'payment-benefit-bar.background': 'rgba(254,247,242,0.1)',
  'payment-benefit-bar.border': 'rgba(255,255,255,0.18)',
  'payment-benefit-bar.notice-amount': '#E3CA9E',
  'payment-benefit-bar.notice-text': '#955931',
  'payment-campaign-card.auxiliary-text': '#999999',
  'payment-flip-reward.caption': '#BE3F4C',
  'payment-flip-reward.reward-threshold': '#FF5F5F',
  'payment-flip-reward.title': '#B31D2C',
  'payment-order-gift.received': '#FF9899',
  'payment-order-gift.rules': '#FF5F5F',
  'payment-result-header.member-text': 'rgba(255,255,255,0.93)',
}

/** D3（运行时）新增的颜色类组件值：D2 之前没有，不在 fixtures/component-colors-light.json 里，浅色解析值单独钉住 */
const SEARCH_APPEARANCE_ADDED: Record<string, unknown> = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/search-appearance-colors-light.json'), 'utf8')).values
const SEARCH_ADDED: Record<string, unknown> = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/search-colors-light.json'), 'utf8')).values
const QUALITY_LOVE_ADDED = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/quality-love-colors-light.json'), 'utf8')) as Record<string, unknown>
const HOME_COUPON_ADDED = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/home-coupon-modal-colors-light.json'), 'utf8')) as Record<string, unknown>
const COUPON_ADDED = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/coupon-colors-light.json'), 'utf8')) as Record<string, unknown>
const CART_ADDED = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/cart-colors-light.json'), 'utf8')) as Record<string, unknown>

const D3_ADDED: Record<string, unknown> = {
  // HomeIndicator 的 mode 不传时跟随页面主题：浅色引用 bar-color-light（黑条），夜间引用 bar-color-dark（白条）
  'home-indicator.bar-color': '#000000',
}

/** 主会话裁定（2026-10-14）后新增的颜色类组件值：浅色解析值与组件原来用的颜色相同（像素不变），单独钉住 */
const DECIDED_ADDED: Record<string, unknown> = {
  'button.neutral-border': '#CCCCCC',
  // 底部导航上边线原来用语义颜色 描边·默认（#E6E6E6），它是分割线：夜间取 描边·分割线 #515151、夜间稿 2102:33437 是 #2D2D2D（反向证据），单独登记
  'tab-bar.top-border': '#E6E6E6',
}

/** 2026-10-27 新增的颜色类组件值：沉浸式页头的压暗渐变（无 Figma 出处，工程补的默认值，见治理项 tokens.provisional） */
const TEMPLATE_SCRIM_ADDED: Record<string, unknown> = {
  'secondary-template.header-scrim': [
    { color: 'rgba(0,0,0,0.6)', position: 0 },
    { color: 'rgba(0,0,0,0)', position: 1 },
  ],
}

/** 2026-10-28 新增的颜色类组件值：通知条「重要」类型的文字色。浅色 #8A650F（原用警示黄 #FFB51C，浅黄底上对比度约 1.68:1，改后约 5.05:1），
 * 夜间保持警示黄；浅色解析值单独钉住 */
const NOTICE_IMPORTANT_ADDED: Record<string, unknown> = {
  'notice-bar.important-text': '#8A650F',
}

// 叮咚超市页新增的颜色类组件值
const SUPERMARKET_ADDED: Record<string, unknown> = {
  'supermarket-categories.selected': '#F98024',
  'supermarket-header.chip-active-bg': '#FFF8F2',
  'supermarket-header.chip-active-text': '#FF7A00',
  'supermarket-header.tab-indicator': '#FF9633',
  'supermarket-theme.cart-fill': '#FD840A',
}

/** 2026-11-12 疯抢补充稿：浅色值逐项钉住，夜间未核对的七项保留 unresolved；倒计时直接复用价格红语义。 */
const FRENZY_ADDED: Record<string, unknown> = {
  'frenzy-section.page-background': [{ color: '#E71113', position: 0.40536 }, { color: '#FFEBEB', position: 0.71161 }],
  'frenzy-section.panel-blue': '#ADE1F3',
  'frenzy-section.panel-countdown-bg': 'rgba(255,255,255,0.3)',
  'frenzy-section.panel-header-blue': '#00AAFF',
  'frenzy-section.panel-header-wash': [{ color: '#00A7FF', position: 0 }, { color: '#0096FF', position: 0.56712 }, { color: '#00A7FF', position: 1 }],
  'frenzy-section.panel-header-fade': [{ color: '#01B0FF', position: 0 }, { color: 'rgba(1,165,255,0)', position: 0.93878 }],
  'frenzy-chrome.entry-bg': 'rgba(255,255,255,0.9)',
  'frenzy-chrome.button-bg': [{ color: '#FF8B4A', position: 0.071429 }, { color: '#FF2E2E', position: 0.93862 }],
  'frenzy-chrome.task-text': '#333333',
  'frenzy-chrome.task-highlight': '#FF2318',
  'frenzy-chrome.task-track': '#EBEBEB',
  'frenzy-product-card.list-price-gradient': [{ color: '#FF3133', position: 0 }, { color: '#FF6030', position: 1 }],
  'frenzy-countdown.digit-bg': '#FF3133',
  'frenzy-section.chip-bg': '#FFE872',
  'frenzy-section.chip-text': '#CC3637',
  'frenzy-section.title-badge-bg': '#FFE4E4',
  'frenzy-section.warm-wash': [
    { color: '#FFF8EF', position: 0.050576 },
    { color: 'rgba(255,255,255,0)', position: 0.68323 },
  ],
  'frenzy-section.wash': [
    { color: '#FFEFEC', position: 0 },
    { color: '#FFFFFF', position: 1 },
  ],
  'frenzy-product-card.compact-info-gradient': [
    { color: 'rgba(255,255,255,0.5)', position: 0 },
    { color: '#FFFFFF', position: 0.28736 },
  ],
}

/** D4（组件逐个核对）新增的颜色类组件值：浅色解析值与组件原来用的颜色相同（像素不变），单独钉住 */
const D4_ADDED: Record<string, unknown> = {
  // 底部导航原来用 bg-page 类（#F5F5F5），夜间稿的底是卡片底，单独登记
  'tab-bar.bg': '#F5F5F5',
  // 键盘字母键原来用 bg-card 类（#FFFFFF），夜间整套键盘保持浅色，单独登记
  'keyboard.key-bg': '#FFFFFF',
  // 会员券「去使用」按钮文字原来与面额文字共用 member-accent（#955931），夜间稿分成两个取值
  'coupon-card.member-use-text': '#955931',
  // 商详规格占位图标切图的颜色 #E6E6E6（夜间换成同形状单色图层时用）
  'product-summary.spec-avatar-icon-color': '#E6E6E6',
  // 灰色标签原来用语义颜色 页面底（#F5F5F5），夜间按标签填充规则取 #2D2D2D，单独登记
  'tag.bg-neutral-subtle': '#F5F5F5',
}

/**
 * 分割线：夜间一律 5 号色 #515151，引用语义颜色 描边·分割线（主会话裁定后新登记）——设计负责人 2026-10-14 决定，依据业务页走查标注「分割线统一改为5号色（即515151）」
 * （Figma J8ggVhfJYKHceGctw21hOo 5834:21145）、「这5个弹窗分割线统一改为5号色（即515151）」（5834:23918）；原来按对照表规则「所有分割线在暗黑模式下
 * 都替换为6号色」取 #2D2D2D（评审 I2）。中文标签里带「分隔线、分割线、上边线」的都必须在这里
 */
const DIVIDERS = [
  'cart-gift-bar.border',
  'checkout-address-delivery.remark-border', 'checkout-price-detail.subtotal-border', 'coupon-card.divider', 'coupon-card.member-divider', 'coupon-card.checkout-member-divider',
  'coupon-card.regular-border', 'menu.divider', 'order-info-rows.divider', 'order-rider-panel.safety-divider', 'search-bar.divider-bg',
  'tab-bar.top-border',
]

/**
 * 同一组件里成对登记的「字 / 底」（标签、角标、胶囊、按钮上的字与它的底），夜间对比度检查用（评审 I1）。
 * 底带透明度的按叠在卡片底（color.bg.card 的浅色或夜间值）上合成；底是渐变的取各色标里最差的一个。
 * 键盘字母键的底用的是语义颜色 卡片底（组件没有单独登记），也列进来。
 */
const TEXT_ON_BG: [text: string, bg: string][] = [
  ['promo-bar.gold-chip-text', 'promo-bar.gold-chip-bg'],
  ['promo-bar.surge-text', 'promo-bar.surge-bg'],
  ['promo-bar.top-tag-text', 'promo-bar.top-tag-bg'],
  ['product-card.rank-tag-text', 'product-card.rank-tag-bg'],
  ['product-card.tag-orange-text', 'product-card.tag-orange-bg'],
  ['product-card.tag-blue-text', 'product-card.tag-blue-bg'],
  ['product-card.order-count-text', 'product-card.rank-banner-bg'],
  ['checkout-member-card.badge-text', 'checkout-member-card.badge-bg'],
  ['checkout-member-card.muted-text', 'checkout-member-card.bg'],
  ['coupon-card.member-accent', 'coupon-card.member-bg'],
  // D4：会员券「去使用」按钮文字单独登记后，写在不变的金色按钮上
  ['coupon-card.member-use-text', 'coupon-card.member-button-bg'],
  ['review-area.orange-tag-text', 'review-area.orange-tag-bg'],
  ['service-bar.delivery-badge-text', 'service-bar.delivery-badge-bg'],
  ['soul-recipe.chip-label-text', 'soul-recipe.chip-bg'],
  ['profile-header.subcard-tag-color', 'profile-header.subcard-tag-bg'],
  ['profile-header.action-color', 'profile-header.action-bg'],
  ['order-rider-panel.safety-text', 'order-rider-panel.safety-bg'],
  ['order-rider-panel.check-text', 'order-rider-panel.safety-bg'],
  ['keyboard.key-text', 'keyboard.key-secondary-bg'],
  // D4：字母键底单独登记为 keyboard.key-bg（原来直接用语义颜色 卡片底，夜间跟着变深），这一对改成字与它真正的底
  ['keyboard.key-text', 'keyboard.key-bg'],
]
/**
 * 夜间对比度低于 3:1 的组合（都已列为推不出、说明写了对比度）：白天就低的 TOP 字。
 * D2 时还有两组，D4 已修：会员券主色拆成两个组件值、面额文字按夜间稿取 #FFF4CB（12.43:1）；字母键底单独登记、夜间保持白色（黑字 21:1）
 */
const LOW_CONTRAST = ['promo-bar.top-tag-text / promo-bar.top-tag-bg']

/** D2 新登记的暗色原始色：路径 → 取值、中文标签（夜间设计稿里的取值，按原值登记）；后 4 个是评审修复补的（深金底上的浅字、黄色 40% 标签底） */
const NEW_PRIMITIVES: Record<string, { value: string; label: string }> = {
  'color.neutral.825': { value: '#272727', label: '中性色·825' },
  'color.neutral.825-a0': { value: 'rgba(39,39,39,0)', label: '中性色·825·0%透明' },
  'color.member-gold.250': { value: '#F3DB98', label: '会员金·250' },
  'color.rank-gold.825': { value: '#77553A', label: '榜单金·825' },
  'color.rank-gold.860': { value: '#5E4D25', label: '榜单金·860' },
  'color.rank-gold.860-a30': { value: 'rgba(94,77,37,0.3)', label: '榜单金·860·30%透明' },
  'color.rank-gold.865': { value: '#5A4C28', label: '榜单金·865' },
  'color.rank-gold.865-a30': { value: 'rgba(90,76,40,0.3)', label: '榜单金·865·30%透明' },
  'color.rank-gold.875': { value: '#4D452D', label: '榜单金·875' },
  'color.red.350': { value: '#E89797', label: '红·350' },
  'color.red.350-a8': { value: 'rgba(232,151,151,0.08)', label: '红·350·8%透明' },
  'color.red.450': { value: '#FF3A27', label: '红·450' },
  'color.red.600': { value: '#BA5A5A', label: '红·600' },
  'color.red.600-a8': { value: 'rgba(186,90,90,0.08)', label: '红·600·8%透明' },
  'color.orange.350': { value: '#FFB95F', label: '橙·350' },
  'color.rank-gold.250': { value: '#DCD3B7', label: '榜单金·250' },
  'color.rank-gold.550': { value: '#CEA066', label: '榜单金·550' },
  'color.yellow.800': { value: '#8A650F', label: '黄·800' },
  'color.yellow.800-a40': { value: 'rgba(138,101,15,0.4)', label: '黄·800·40%透明' },
}

type Basis = 'spec' | 'design' | 'rule' | 'unresolved'
interface Leaf {
  $type?: string
  $value: unknown
  $description?: string
  $extensions?: { 'com.ddmc'?: { provisional?: boolean; darkBasis?: string; darkSpecOverride?: string; darkDesignOverride?: string } }
}

function leaves(file: string): Map<string, Leaf> {
  const out = new Map<string, Leaf>()
  const walk = (node: unknown, prefix: string[]): void => {
    if (!node || typeof node !== 'object') return
    if ('$value' in (node as Record<string, unknown>)) {
      out.set(prefix.join('.'), node as Leaf)
      return
    }
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) if (!k.startsWith('$')) walk(v, [...prefix, k])
  }
  walk(JSON.parse(readFileSync(file, 'utf8')), [])
  return out
}

const componentDir = join(SRC, 'component')
const componentFiles = readdirSync(componentDir).filter((f) => f.endsWith('.json'))
/** 浅色组件值（不带模式段的源文件）：路径 → 叶子与所在文件 */
const lightLeaves = new Map<string, { leaf: Leaf; file: string }>()
for (const f of componentFiles.filter((x) => !x.endsWith('.dark.json'))) for (const [p, leaf] of leaves(join(componentDir, f))) lightLeaves.set(p, { leaf, file: f })
/** <组件>.dark.json 的夜间取值：路径 → 叶子与所在文件 */
const darkLeaves = new Map<string, { leaf: Leaf; file: string }>()
for (const f of componentFiles.filter((x) => x.endsWith('.dark.json'))) for (const [p, leaf] of leaves(join(componentDir, f))) darkLeaves.set(p, { leaf, file: f })

const semanticColorPaths = new Set([...leaves(join(SRC, 'semantic/color.light.json'))].filter(([, l]) => l.$type === 'color').map(([p]) => p))

const manifest = loadTokenManifest(join(DIST, 'tokens.json'))
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

/**
 * 颜色类组件值（评审 I3）：$type 是 color/gradient/shadow 的，以及 $type 是别的（如 string 的 box-shadow 原始写法）、
 * 但取值里带颜色字面值或引用了颜色类设计变量的。只看 $type 会漏掉 keyboard.key-shadow、switch.thumb-shadow 这样的 string。
 */
function isColorLike(leaf: Leaf, typeOf: (path: string) => string | undefined = (p) => byPath.get(p)?.type): boolean {
  if (COLOR_TYPES.has(leaf.$type ?? '')) return true
  const text = JSON.stringify(leaf.$value)
  if (COLOR_LITERAL.test(text)) return true
  return [...text.matchAll(/\{([a-z0-9.-]+)\}/g)].some((m) => COLOR_TYPES.has(typeOf(m[1]!) ?? ''))
}
const colorLike = [...lightLeaves].filter(([, { leaf }]) => isColorLike(leaf)).map(([p]) => p).sort()
const lightOf = (e: TokenEntry): unknown => e.modes?.light ?? e.value
const darkOf = (e: TokenEntry): unknown => e.modes?.dark ?? e.value
const fixture = JSON.parse(readFileSync(join(PKG_ROOT, 'test/fixtures/component-colors-light.json'), 'utf8')) as { values: Record<string, unknown> }

/** 一个取值里的全部颜色（颜色本身、渐变的色标、阴影的颜色） */
function colorsOf(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.map((s) => String((s as { color: unknown }).color))
  if (v && typeof v === 'object' && 'color' in v) return [String((v as { color: unknown }).color)]
  return []
}
const isAlias = (c: string) => /^\{[a-z0-9.-]+\}$/.test(c)
const basisOf = (p: string) => darkLeaves.get(p)?.leaf.$extensions?.['com.ddmc']?.darkBasis as Basis | undefined
const isSameAsLight = (p: string) => JSON.stringify(darkLeaves.get(p)!.leaf.$value) === JSON.stringify(lightLeaves.get(p)!.leaf.$value)

describe('组件值的暗色取值：守卫（每个颜色类组件值都有着落）', () => {
  // 评审的反证：新加一个 string 类型、值里带浅色的投影，只看 $type 的守卫认不出来
  it('按取值认颜色类组件值：string 类型的投影里带颜色字面值、或引用颜色类设计变量的都算；纯数字、纯尺寸的 string 不算', () => {
    expect(isColorLike({ $type: 'string', $value: '0px 0px 0px 1px #FFFFFF' })).toBe(true)
    expect(isColorLike({ $type: 'string', $value: '0px 1px 0px rgba(0,0,0,0.3)' })).toBe(true)
    expect(isColorLike({ $type: 'string', $value: '0 0 4px {color.bg.card}' })).toBe(true)
    expect(isColorLike({ $type: 'string', $value: 'cubic-bezier(0.4, 0, 0.2, 1)' })).toBe(false)
    expect(isColorLike({ $type: 'dimension', $value: '{dimension.8}' })).toBe(false)
    expect(colorLike.filter((p) => !COLOR_TYPES.has(lightLeaves.get(p)!.leaf.$type ?? ''))).toEqual(['keyboard.key-shadow', 'switch.thumb-shadow'])
  })

  it('颜色类组件值共323个（含绿卡9个、品质之爱16个）：旧快照保持不变，购物车23个、普通搜索12个、搜索氛围5个、支付结果11个、优惠券10个、首页券弹窗6个、疯抢19个与超市5个浅色取值有独立快照', () => {
    const greenCard = {
    "green-card-benefits.boost": [
        {
            "color": "#FF6A43",
            "position": 0
        },
        {
            "color": "#FF7254",
            "position": 0.5
        },
        {
            "color": "#FFDFAB",
            "position": 1
        }
    ],
    "green-card-benefits.coupon-ink": "#904613",
    "green-card-benefits.placeholder": "#EEEBE8",
    "green-card-benefits.privilege": [
        {
            "color": "#0B6C67",
            "position": 0
        },
        {
            "color": "#197F54",
            "position": 0.5
        },
        {
            "color": "#16872E",
            "position": 1
        }
    ],
    "green-card-benefits.voucher": [
        {
            "color": "#FFF7DC",
            "position": 0
        },
        {
            "color": "#FFE7A7",
            "position": 0.5
        },
        {
            "color": "#FFD980",
            "position": 1
        }
    ],
    "green-card-header.backdrop": [
        {
            "color": "#0D4641",
            "position": 0
        },
        {
            "color": "#073C3A",
            "position": 0.5
        },
        {
            "color": "#094541",
            "position": 1
        }
    ],
    "green-card-header.badge-bg": [
        {
            "color": "#FFEDBE",
            "position": 0
        },
        {
            "color": "#FFE3A0",
            "position": 0.5
        },
        {
            "color": "#F5D282",
            "position": 1
        }
    ],
    "green-card-header.badge-ink": "#0A383A",
    "green-card-header.card": [
        {
            "color": "#05504E",
            "position": 0
        },
        {
            "color": "#0F7142",
            "position": 0.5
        },
        {
            "color": "#16832E",
            "position": 1
        }
    ]
}
    const NEW_ARRIVALS_ADDED: Record<string, unknown> = {
      'new-arrivals-header.hero-body-bg': [
        { color: '#FFFFFF', position: 0.31 },
        { color: '#DBFFB7', position: 1 },
      ],
    }
    const added: Record<string, unknown> = { ...QUALITY_LOVE_ADDED, ...greenCard, ...SEARCH_APPEARANCE_ADDED, ...PAYMENT_ADDED, ...SEARCH_ADDED, ...CART_ADDED, ...COUPON_ADDED, ...HOME_COUPON_ADDED, ...FRENZY_ADDED, ...D3_ADDED, ...D4_ADDED, ...DECIDED_ADDED, ...TEMPLATE_SCRIM_ADDED, ...NOTICE_IMPORTANT_ADDED, ...SUPERMARKET_ADDED, ...NEW_ARRIVALS_ADDED, 'sheet.scrollbar-color': '#B3B3B3', 'cart-button.fill': '#01C435' }
    // 删除购物车独立款，禁用色复用 cart-button.disabled-fill，颜色组件值相应减少一条。
    expect(colorLike).toHaveLength(324)
    expect(colorLike).toEqual([...Object.keys(fixture.values), ...Object.keys(added)].sort())
    for (const p of colorLike) expect(lightOf(byPath.get(p)!), p).toEqual(p in added ? added[p] : fixture.values[p])
  })

  it('每个颜色类组件值要么浅色引用语义颜色，要么在 <组件>.dark.json 里有夜间取值，二者只居其一', () => {
    const offenders: string[] = []
    for (const p of colorLike) {
      const raw = lightLeaves.get(p)!.leaf.$value
      const colors = colorsOf(raw)
      const semantic = colors.length > 0 && colors.every((c) => isAlias(c) && semanticColorPaths.has(c.slice(1, -1)))
      const dark = darkLeaves.has(p)
      if (semantic === dark) offenders.push(`${p}（${semantic ? '引用了语义颜色又写了夜间取值' : '既没引用语义颜色也没写夜间取值'}）`)
    }
    expect(offenders).toEqual([])
  })

  it('改引用语义颜色的恰好是这 21 个，浅色写法与预期一致；夜间解析值就是所引用语义颜色的夜间值', () => {
    const repointed = colorLike.filter((p) => !darkLeaves.has(p))
    expect(repointed).toEqual(Object.keys(SEMANTIC_REPOINT).sort())
    for (const [p, want] of Object.entries(SEMANTIC_REPOINT)) {
      const raw = lightLeaves.get(p)!.leaf.$value
      expect(Array.isArray(want) ? colorsOf(raw) : raw, p).toEqual(want)
      const targets = Array.isArray(want) ? want : [want]
      const darkColors = colorsOf(darkOf(byPath.get(p)!))
      targets.forEach((t, i) => expect(darkColors[i], `${p} 第 ${i + 1} 个颜色`).toBe(darkOf(byPath.get(t.slice(1, -1))!)))
    }
  })

  it('非颜色的夜间模式只允许两条搜索活动图片显隐值，浅深值互补', () => {
    const extra=[...darkLeaves].filter(([,{leaf}])=>!isColorLike(leaf)).map(([p])=>p).sort()
    expect(extra).toEqual(['search-header.dark-art-opacity','search-header.light-art-opacity'])
    expect([lightOf(byPath.get('search-header.light-art-opacity')!), darkOf(byPath.get('search-header.light-art-opacity')!)]).toEqual([1,0])
    expect([lightOf(byPath.get('search-header.dark-art-opacity')!), darkOf(byPath.get('search-header.dark-art-opacity')!)]).toEqual([0,1])
  })

  it('<组件>.dark.json 写颜色与登记的搜索图片显隐模式：路径在同名浅色源文件里有、类型一致；渐变色标个数与位置不变，阴影除颜色外不变', () => {
    expect(darkLeaves.size).toBe(324 - Object.keys(SEMANTIC_REPOINT).length + 2)
    for (const [p, { leaf, file }] of darkLeaves) {
      const light = lightLeaves.get(p)
      expect(light, `${file} 里的 ${p} 在浅色源文件里没有`).toBeDefined()
      expect(light!.file, p).toBe(file.replace(/\.dark\.json$/, '.json'))
      expect(leaf.$type, p).toBe(light!.leaf.$type)
      const lv = light!.leaf.$value
      const dv = leaf.$value
      if (leaf.$type === 'gradient') {
        expect((dv as { position: number }[]).map((s) => s.position), p).toEqual((lv as { position: number }[]).map((s) => s.position))
      } else if (leaf.$type === 'shadow') {
        const strip = (v: unknown) => Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k]) => k !== 'color'))
        expect(strip(dv), p).toEqual(strip(lv))
      }
    }
  })

  it('夜间取值与浅色写法相同的（夜间不变）说明写「夜间不变」，推不出而暂取浅色的写「暂保留浅色取值」；与浅色不同的颜色全部引用设计变量，不写死', () => {
    for (const [p, { leaf }] of darkLeaves) {
      const d = leaf.$description ?? ''
      if (isSameAsLight(p)) {
        if (basisOf(p) === 'unresolved') expect(d, `${p} 要写「暂保留浅色取值」`).toContain('暂保留浅色取值')
        else expect(d, `${p} 要写「夜间不变」`).toContain('夜间不变')
        continue
      }
      for (const c of colorsOf(leaf.$value)) expect(isAlias(c), `${p} 的夜间取值写死了颜色 ${c}`).toBe(true)
    }
  })

  // 评审 M8：反过来也要成立——说明里写了夜间不变（或暂保留浅色）的，写法必须真的与浅色相同；以后浅色改了而夜间没跟着改，这里会报出来
  it('说明里写「夜间不变」或「暂保留浅色取值」的，夜间写法与浅色写法逐字相同', () => {
    for (const [p, { leaf }] of darkLeaves) {
      const d = leaf.$description ?? ''
      if (d.includes('夜间不变') || d.includes('暂保留浅色取值')) expect(isSameAsLight(p), `${p} 说明写了不变，写法却与浅色不同`).toBe(true)
    }
  })
})

describe('组件值的暗色取值：依据（darkBasis）', () => {
  it('每条都标暂定与合法暗色依据：spec 9、design 85、rule 122、unresolved 88', () => {
    const count: Record<string, number> = {}
    for (const [p, { leaf }] of darkLeaves) {
      const ext = leaf.$extensions?.['com.ddmc']
      expect(['spec', 'design', 'rule', 'unresolved'], p).toContain(ext?.darkBasis)
      expect(ext?.provisional, p).toBe(true)
      count[ext!.darkBasis!] = (count[ext!.darkBasis!] ?? 0) + 1
    }
    expect(count).toEqual({ spec: 9, design: 85, rule: 122, unresolved: 88 })
  })

  it('对照表（spec）：浅色解析值的每个颜色都在对照表里，夜间解析值就是对照表的夜间值，说明写对照表出处与这一行', () => {
    for (const [p, { leaf }] of darkLeaves) {
      if (basisOf(p) !== 'spec') continue
      const e = byPath.get(p)!
      const lights = colorsOf(lightOf(e)).map((c) => c.toUpperCase())
      const darks = colorsOf(darkOf(e)).map((c) => c.toUpperCase())
      lights.forEach((c, i) => {
        expect(SPEC[c], `${p} 的白天取值 ${c} 不在对照表里，不能标 spec`).toBeDefined()
        expect(darks[i], p).toBe(SPEC[c])
        expect(leaf.$description, p).toContain(`${c} → ${SPEC[c]}`)
      })
      expect(leaf.$description, p).toContain(FIGMA_SPEC)
    }
  })

  it('夜间设计稿（design）的说明写 Figma 暗黑模式文件的节点；按规则推出（rule）的写所依据的规则；推不出（unresolved）的写「推不出」', () => {
    for (const [p, { leaf }] of darkLeaves) {
      const d = leaf.$description ?? ''
      const basis = basisOf(p)
      if (basis === 'design') {
        const searchNode = p.startsWith('search-header.') ? (['search-header.light-ink', 'search-header.campaign-gradient'].includes(p) ? '11788:179956' : '11788:180024') : p.startsWith('search-field.overlay-') ? '11788:180034' : p === 'search-field.term-bg' ? '12692:5413' : p === 'search-field.input-bg' ? '12692:5350' : undefined
        if (searchNode) expect(d, p).toContain(`Figma SqyZjJ4dOJ6cPnzsD5iDFP ${searchNode}`)
        else expect(d, p).toMatch(new RegExp(`Figma ${DARK_KEY} \\d+:\\d+`))
      }
      if (basis === 'rule') expect(d, p).toContain('规则')
      if (basis === 'unresolved') expect(d, p).toContain('推不出')
      expect(d.length, `${p} 说明太短`).toBeGreaterThan(20)
    }
  })

  it('白天取值在对照表里、夜间又没照那一行取的，写 darkSpecOverride（被偏离的那一行）；名单包含明确登记的偏离项（历史D2 14条，D4 6 条，2026-10-14 金色标签描边 3 条、分割线 2 条不再偏离，裁定后底部导航上边线 1 条；2026-10-28 去掉状态栏灵动岛背景减 1 条），其余不写', () => {
    const overrides: Record<string, string> = {}
    for (const [p, { leaf }] of darkLeaves) {
      const o = leaf.$extensions?.['com.ddmc']?.darkSpecOverride
      const light = lightOf(byPath.get(p)!)
      const dark = darkOf(byPath.get(p)!)
      if (typeof light === 'string' && SPEC[light.toUpperCase()] && String(dark).toUpperCase() !== SPEC[light.toUpperCase()]) {
        expect(o, `${p} 的白天取值在对照表里，夜间没照它取，要写 darkSpecOverride`).toBe(`${light.toUpperCase()} → ${SPEC[light.toUpperCase()]}`)
      }
      if (o) overrides[p] = o
    }
    expect(overrides).toEqual(SPEC_OVERRIDES)
  })

  it('夜间稿另有取值、按对照表与规则没照它取的，写 darkDesignOverride（「节点 取值」）；名单恰好是这 4 条（D3 横条 1 条，2026-10-14 夜间稿仍画 #2D2D2D 的分割线 3 条：提单页 2 条、底部导航上边线），节点写在说明里，取值与实际夜间值不同', () => {
    const overrides: Record<string, string> = {}
    for (const [p, { leaf }] of darkLeaves) {
      const o = leaf.$extensions?.['com.ddmc']?.darkDesignOverride
      if (!o) continue
      overrides[p] = o
      const [node, value] = o.split(' ')
      expect(o, p).toMatch(/^\d+:\d+ #[0-9A-F]{6}$/)
      expect(leaf.$description, `${p} 的说明要写反向证据的节点 ${node}`).toContain(node!)
      expect(leaf.$description, p).toContain('反向证据')
      expect(String(darkOf(byPath.get(p)!)).toUpperCase(), p).not.toBe(value)
      expect(['spec', 'rule'], `${p}：夜间稿被压下去，只能是因为对照表或规则优先`).toContain(basisOf(p))
    }
    expect(overrides).toEqual(DESIGN_OVERRIDES)
  })

  it('所有分割线夜间都是 5 号色 #515151（设计负责人 2026-10-14）、标 rule、引用语义颜色 描边·分割线；中文标签里带「分隔线、分割线、上边线」的组件值都在分割线名单里', () => {
    for (const p of DIVIDERS) {
      expect(darkOf(byPath.get(p)!), p).toBe('#515151')
      expect(basisOf(p), p).toBe('rule')
      expect(darkLeaves.get(p)!.leaf.$value, p).toBe('{color.border.divider}')
    }
    const labelled = colorLike.filter((p) => /分隔线|分割线|上边线/.test(byPath.get(p)!.label))
    for (const p of labelled) expect(DIVIDERS, p).toContain(p)
  })
})

describe('组件值的暗色取值：底与字的夜间对比度（评审 I1）', () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi! + 0.05) / (lo! + 0.05)
  }
  /** 带透明度的颜色叠在底色上合成成不透明色 */
  const over = (c: string, base: string) => {
    const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(c)
    if (!m) return c.toUpperCase()
    const a = Number(m[4])
    const b = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16))
    return `#${[1, 2, 3].map((i, k) => Math.round(Number(m[i]) * a + b[k]! * (1 - a)).toString(16).padStart(2, '0')).join('').toUpperCase()}`
  }
  const darkCard = String(darkOf(byPath.get('color.bg.card')!))
  const worst = (text: string, bg: string) => {
    const t = String(darkOf(byPath.get(text)!))
    return Math.min(...colorsOf(darkOf(byPath.get(bg)!)).map((c) => ratio(t, over(c, darkCard))))
  }

  it('成对的「字 / 底」夜间对比度不低于 3:1；低于 3:1 的字已列为推不出（进 tokens.darkDerived），说明里写了对比度；名单恰好是这 1 组（D2 时 3 组，D4 修了 2 组）', () => {
    const low: string[] = []
    for (const [text, bg] of TEXT_ON_BG) {
      expect(byPath.get(text), text).toBeDefined()
      expect(byPath.get(bg), bg).toBeDefined()
      if (worst(text, bg) >= MIN_CONTRAST) continue
      low.push(`${text} / ${bg}`)
      expect(basisOf(text), `${text} 在 ${bg} 上夜间对比度 ${worst(text, bg).toFixed(2)}:1，低于 3:1，要列为推不出`).toBe('unresolved')
      expect(darkLeaves.get(text)!.leaf.$description, `${text} 的说明要写对比度`).toContain('对比度')
    }
    expect(low.sort()).toEqual(LOW_CONTRAST)
  })

  it('评审点名的四组改过之后达到 3:1：促销栏金色券、膨胀券、商卡榜单标签、绿卡会员角条；「我的」页低价爆品标签也成套改了', () => {
    for (const [text, bg] of [
      ['promo-bar.gold-chip-text', 'promo-bar.gold-chip-bg'], ['promo-bar.surge-text', 'promo-bar.surge-bg'], ['product-card.rank-tag-text', 'product-card.rank-tag-bg'],
      ['checkout-member-card.badge-text', 'checkout-member-card.badge-bg'], ['profile-header.subcard-tag-color', 'profile-header.subcard-tag-bg'],
    ] as const) expect(worst(text, bg), `${text} / ${bg}`).toBeGreaterThanOrEqual(MIN_CONTRAST)
  })
})

describe('组件值的暗色取值：处理方式计数与产物', () => {
  it('处理方式：语义引用22、新增夜间值75、夜间不变139、待确认88', () => {
    const kinds = { 改引用语义: 0, 新增夜间取值: 0, 夜间不变: 0, 待确认: 0 }
    for (const p of colorLike) {
      if (!darkLeaves.has(p)) kinds.改引用语义++
      else if (basisOf(p) === 'unresolved') kinds.待确认++
      else if (JSON.stringify(darkOf(byPath.get(p)!)) === JSON.stringify(lightOf(byPath.get(p)!))) kinds.夜间不变++
      else kinds.新增夜间取值++
    }
    expect(kinds).toEqual({ 改引用语义: 22, 新增夜间取值: 75, 夜间不变: 139, 待确认: 88 })
  })

  it('143个夜间取值变化的组件值进入显式浅深色CSS块，不变的值不重复生成', () => {
    const css = readFileSync(join(DIST, 'tokens.css'), 'utf8')
    const block = (head: string, nth = 0) => {
      const starts = [...css.matchAll(new RegExp(`^${head.replace(/[[\]"]/g, (m) => `\\${m}`)} \\{$`, 'gm'))].map((m) => m.index!)
      const start = starts[nth]
      return start === undefined ? [] : css.slice(start, css.indexOf('\n}', start)).split('\n').slice(1).map((l) => l.trim())
    }
    const darkBlock = block('[data-theme="dark"]', 1)
    const lightBlock = block('[data-theme="light"]')
    let changed = 0
    for (const p of colorLike) {
      const e = byPath.get(p)!
      const inDark = darkBlock.find((l) => l.startsWith(`${e.cssVar}:`))
      const inLight = lightBlock.find((l) => l.startsWith(`${e.cssVar}:`))
      if (e.modes?.dark === undefined) {
        expect(inDark, `${p} 夜间没变，不该进深色块`).toBeUndefined()
        expect(inLight, p).toBeUndefined()
        continue
      }
      changed++
      expect(inDark, p).toBeDefined()
      expect(inLight, p).toBeDefined()
    }
    expect(changed).toBe(143)
  })

  it('D2 新登记 19 个暗色原始色（夜间设计稿里的取值，按原值登记）：取值、中文标签、暂定，说明写 Figma 暗黑模式文件的节点与治理项 tokens.darkPalette', () => {
    for (const [path, { value, label }] of Object.entries(NEW_PRIMITIVES)) {
      const e = byPath.get(path)
      expect(e, `缺原始色 ${path}`).toBeDefined()
      expect(e!.tier, path).toBe('primitive')
      expect(e!.value, path).toBe(value)
      expect(e!.label, path).toBe(label)
      expect(e!.provisional, path).toBe(true)
      expect(e!.description, path).toMatch(new RegExp(`Figma ${DARK_KEY} \\d+:\\d+`))
      expect(e!.description, path).toContain('tokens.darkPalette')
    }
  })

  it('每个 <组件>.dark.json 都有同名浅色源文件', () => {
    for (const f of componentFiles.filter((x) => x.endsWith('.dark.json'))) expect(existsSync(join(componentDir, f.replace(/\.dark\.json$/, '.json'))), f).toBe(true)
  })
})
