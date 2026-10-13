// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4；主会话补充说明 .superpowers/sdd/dark-mode/D4-notes.md）：
// 组件逐个核对时对设计变量的改动——每条都写依据（对照表与规则 → 夜间稿 → 推不出），推不出的照实标 unresolved、写进治理项。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Leaf = { $value: unknown; $description?: string; $extensions?: { 'com.ddmc'?: Record<string, unknown> } }
const read = (rel: string) => JSON.parse(readFileSync(new URL(`../src/${rel}`, import.meta.url), 'utf8')) as Record<string, unknown>
function leaf(file: Record<string, unknown>, path: string): Leaf {
  let node: unknown = file
  for (const k of path.split('.')) node = (node as Record<string, unknown> | undefined)?.[k]
  if (!node || typeof node !== 'object' || !('$value' in node)) throw new Error(`没有 ${path}`)
  return node as Leaf
}
const basis = (l: Leaf) => l.$extensions?.['com.ddmc']?.darkBasis

describe('D3 评审 Minor 2：半屏面板遮罩的夜间稿证据回写到 color.overlay.mask（取值不改，仍是推不出）', () => {
  const dark = read('semantic/color.dark.json')
  it('color.overlay.mask 夜间：仍引用黑色 50%、依据仍是 unresolved；说明写出分类页底部弹框的遮罩 2102:33452（60%）与各处不统一（50%–70%），面板底 2102:33453 #2D2D2D', () => {
    const l = leaf(dark, 'color.overlay.mask')
    expect(l.$value).toBe('{color.neutral.1000-a50}')
    expect(basis(l)).toBe('unresolved')
    expect(l.$description).toMatch(/2102:33452[^；。]*60%/)
    expect(l.$description).toMatch(/50%–70%/)
    expect(l.$description).toMatch(/2102:33453[^；。]*#2D2D2D/)
  })
  it('color.bg.mask（别名）的说明同样指向新证据', () => {
    const l = leaf(dark, 'color.bg.mask')
    expect(l.$value).toBe('{color.overlay.mask}')
    expect(basis(l)).toBe('unresolved')
    expect(l.$description).toContain('2102:33452')
  })
})

// D4 逐张看暗色截图之后对组件值的改动（RED 在前）：每条写依据与节点；推不出的仍标 unresolved，只是不再是浅色块
describe('D4 组件值：暗色截图里的浅色块、看不清的字与图标', () => {
  const comp = (name: string, mode: 'light' | 'dark') => read(`component/${name}${mode === 'dark' ? '.dark' : ''}.json`)
  const prim = read('primitive/color.json')

  it('tab-bar.bg：浅色 #F5F5F5（与原来的 bg-page 相同），夜间按夜间稿 2102:33437 取卡片底 #1F1F1F', () => {
    const light = leaf(comp('tab-bar', 'light'), 'tab-bar.bg')
    // 浅色写原始色 #F5F5F5（与页面底同值）：组件值要么浅色引用语义颜色、要么写夜间取值，二者只居其一（dark-components.test.ts）
    expect(light.$value).toBe('{color.neutral.50}')
    expect(light.$extensions?.['com.ddmc']?.label).toBe('底部导航·底色')
    const dark = leaf(comp('tab-bar', 'dark'), 'tab-bar.bg')
    expect(dark.$value).toBe('{color.bg.card}')
    expect(basis(dark)).toBe('design')
    expect(dark.$extensions?.['com.ddmc']?.darkSpecOverride).toBe('#F5F5F5 → #0C0C0C')
    expect(dark.$description).toMatch(/2102:33437[^；。]*#1F1F1F/)
  })

  it('keyboard.key-bg：浅色白（与原来的 bg-card 同值），夜间按夜间稿 895:38585 整套浅色键盘暂保留固定白（推不出，照实标）；key-text 的说明不再是低对比度', () => {
    expect(leaf(comp('keyboard', 'light'), 'keyboard.key-bg').$value).toBe('{color.white.1000}')
    const dark = leaf(comp('keyboard', 'dark'), 'keyboard.key-bg')
    expect(dark.$value).toBe('{color.white.1000}')
    expect(basis(dark)).toBe('unresolved')
    expect(dark.$extensions?.['com.ddmc']?.darkSpecOverride).toBe('#FFFFFF → #1F1F1F')
    expect(dark.$description).toContain('895:38585')
    const text = leaf(comp('keyboard', 'dark'), 'keyboard.key-text')
    expect(basis(text)).toBe('unresolved')
    expect(text.$description).not.toContain('低于 3:1')
  })

  it('select-button.gold-unselected-fill：夜间先取色板对比 yellow-opacity02 一行的夜间值 #8A650F 40%（推不出，照实标）', () => {
    const dark = leaf(comp('select-button', 'dark'), 'select-button.gold-unselected-fill')
    expect(dark.$value).toBe('{color.yellow.800-a40}')
    expect(basis(dark)).toBe('unresolved')
    expect(dark.$description).toContain('7768:8512')
  })

  it('coupon-card：会员券主色拆成面额文字 member-accent 与「去使用」按钮文字 member-use-text，夜间按优惠券夜间稿取 #FFF4CB、#77553A', () => {
    expect(leaf(comp('coupon-card', 'light'), 'coupon-card.member-accent').$value).toBe('{color.rank-gold.800}')
    const useLight = leaf(comp('coupon-card', 'light'), 'coupon-card.member-use-text')
    expect(useLight.$value).toBe('{color.rank-gold.800}')
    expect(useLight.$extensions?.['com.ddmc']?.label).toBe('优惠券卡片·会员券按钮文字色')
    for (const p of ['coupon-card.member-accent', 'coupon-card.member-use-text']) expect(leaf(comp('coupon-card', 'dark'), p).$extensions?.['com.ddmc']?.darkSpecOverride, p).toBe('#955931 → #955931')
    const accent = leaf(comp('coupon-card', 'dark'), 'coupon-card.member-accent')
    expect(accent.$value).toBe('{color.rank-gold.125}')
    expect(basis(accent)).toBe('design')
    expect(accent.$description).toMatch(/4755:14956[^；。]*#FFF4CB/)
    const use = leaf(comp('coupon-card', 'dark'), 'coupon-card.member-use-text')
    expect(use.$value).toBe('{color.rank-gold.825}')
    expect(basis(use)).toBe('design')
    expect(use.$description).toMatch(/4755:14981[^；。]*#77553A/)
    const p = leaf(prim, 'color.rank-gold.125')
    expect(p.$value).toBe('#FFF4CB')
    expect(p.$description).toContain('7768:8542')
  })

  it('profile-header.subcard-bg：夜间先取对照表最接近的一行（#B3E9C6 → #1F723C）同透明度的绿（推不出，照实标）', () => {
    const dark = leaf(comp('profile-header', 'dark'), 'profile-header.subcard-bg')
    expect(dark.$value).toEqual([
      { color: '{color.green.800-a0}', position: 0.82 },
      { color: '{color.green.800-a80}', position: 1 },
    ])
    expect(basis(dark)).toBe('unresolved')
    expect(dark.$description).toContain('#B3E9C6 → #1F723C')
    expect(leaf(prim, 'color.green.800-a0').$value).toBe('rgba(31,114,60,0)')
    expect(leaf(prim, 'color.green.800-a80').$value).toBe('rgba(31,114,60,0.8)')
    expect(leaf(comp('profile-header', 'light'), 'profile-header.account-icon-size').$value).toBe('13px')
  })

  it('quality-traceability.card-bg-gradient-1：白色 40% 提亮层夜间取全透明（推不出，照实标），卡片底就是对照表绿色浅底的夜间值', () => {
    const dark = leaf(comp('quality-traceability', 'dark'), 'quality-traceability.card-bg-gradient-1')
    expect(dark.$value).toBe('{color.neutral.1000-a0}')
    expect(basis(dark)).toBe('unresolved')
  })

  it('quality-traceability 标题字（第二轮看图）：夜间渐变取品牌绿、黑色 60% 叠加层取全透明（推不出，照实标，说明写对比度）', () => {
    const base = leaf(comp('quality-traceability', 'dark'), 'quality-traceability.title-gradient-base')
    expect(base.$value).toEqual([
      { color: '{color.brand.default}', position: 0 },
      { color: '{color.brand.default}', position: 1 },
    ])
    expect(basis(base)).toBe('unresolved')
    expect(base.$description).toContain('对比度')
    const overlay = leaf(comp('quality-traceability', 'dark'), 'quality-traceability.title-gradient-overlay')
    expect(overlay.$value).toBe('{color.neutral.1000-a0}')
    expect(basis(overlay)).toBe('unresolved')
  })

  it('product-summary.spec-avatar-icon-color：规格占位图标浅色 #E6E6E6，夜间按对照表 #E6E6E6 → #2D2D2D', () => {
    expect(leaf(comp('product-summary', 'light'), 'product-summary.spec-avatar-icon-color').$value).toBe('{color.neutral.100}')
    const dark = leaf(comp('product-summary', 'dark'), 'product-summary.spec-avatar-icon-color')
    expect(dark.$value).toBe('{color.neutral.800}')
    expect(basis(dark)).toBe('spec')
  })
})

describe('D4 新登记的 3 个暗色原始色（只给夜间取值用）', () => {
  const prim = read('primitive/color.json')
  for (const [path, value, label] of [
    ['color.rank-gold.125', '#FFF4CB', '榜单金·125'],
    ['color.green.800-a0', 'rgba(31,114,60,0)', '绿·800·全透明'],
    ['color.green.800-a80', 'rgba(31,114,60,0.8)', '绿·800·80%透明'],
  ] as const) {
    it(`${path}：取值 ${value}、中文标签、暂定，说明写 Figma 暗黑模式文件的节点与治理项 tokens.darkPalette`, () => {
      const l = leaf(prim, path)
      expect(l.$value).toBe(value)
      expect(l.$extensions?.['com.ddmc']?.label).toBe(label)
      expect(l.$extensions?.['com.ddmc']?.provisional).toBe(true)
      expect(l.$description).toMatch(/^暗黑模式 D4 新登记/)
      expect(l.$description).toMatch(/Figma J8ggVhfJYKHceGctw21hOo \d+:\d+/)
      expect(l.$description).toContain('tokens.darkPalette')
    })
  }
})

describe('D4 checkbox：对照表写明的 checkbox 规则（「我的-收藏」配色说明 7256:27926、7256:28098、7256:28007）优先于中性灰一行', () => {
  const dark = read('component/select-button.dark.json')
  it('select-button.unselected-stroke：#999999（3 号色）、标 rule、写 darkSpecOverride（对照表 #CCCCCC → #515151 那一行没照它取）', () => {
    const l = leaf(dark, 'select-button.unselected-stroke')
    expect(l.$value).toBe('{color.neutral.400}')
    expect(basis(l)).toBe('rule')
    expect(l.$extensions?.['com.ddmc']?.darkSpecOverride).toBe('#CCCCCC → #515151')
    expect(l.$description).toContain('7256:27926')
  })
  it('select-button.disabled-fill、disabled-stroke：#2D2D2D（6 号色）、#5C5C5C（4 号色），标 rule', () => {
    const fill = leaf(dark, 'select-button.disabled-fill')
    expect(fill.$value).toBe('{color.neutral.800}')
    expect(basis(fill)).toBe('rule')
    expect(fill.$description).toContain('7256:28007')
    const stroke = leaf(dark, 'select-button.disabled-stroke')
    expect(stroke.$value).toBe('{color.neutral.650}')
    expect(basis(stroke)).toBe('rule')
    expect(stroke.$description).toContain('7256:28007')
  })
})

describe('D4 标签：配色说明「标签-填充色替换为6号色#2D2D2D」（7256:27809）', () => {
  it('tag.bg-neutral-subtle：浅色 #F5F5F5（与原来的页面底同值），夜间 #2D2D2D、标 rule、写 darkSpecOverride（对照表页面背景一行没照它取）', () => {
    expect(leaf(read('component/tag.json'), 'tag.bg-neutral-subtle').$value).toBe('{color.neutral.50}')
    const l = leaf(read('component/tag.dark.json'), 'tag.bg-neutral-subtle')
    expect(l.$value).toBe('{color.neutral.800}')
    expect(basis(l)).toBe('rule')
    expect(l.$extensions?.['com.ddmc']?.darkSpecOverride).toBe('#F5F5F5 → #0C0C0C')
    expect(l.$description).toContain('7256:27809')
  })
})

describe('D4 评审修复轮', () => {
  it('keyboard.key-secondary-bg 的说明写对字母键底的引用（Minor 6：keyboard.key-bg 浅色是 color.white.1000，不是 color.bg.card）', () => {
    const d = leaf(read('component/keyboard.json'), 'keyboard.key-secondary-bg').$description!
    expect(d).toContain('keyboard.key-bg')
    expect(d).toContain('color.white.1000')
    expect(d).not.toContain('浅色仍引用 color.bg.card')
  })
})

