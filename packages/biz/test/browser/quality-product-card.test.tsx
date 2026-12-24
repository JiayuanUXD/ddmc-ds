import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { vars } from '@ddmc-ds/tokens'
import { QualityProductCard, QualityReviewBubble } from '../../src/quality-product-card/QualityProductCard.js'
import { legacyModuleQualityProductCardProps, legacyQualityProductCardProps, qualityProductCardContract, qualityProductCardProps } from '../../src/quality-product-card/quality-product-card.contract.js'

it('独立商卡复用真实事件，主图、推荐理由、加购及菜谱入口互不干扰', async () => {
  const sample = qualityProductCardContract.variants!.find(item => item.name === 'with-recipe')!
  const props = qualityProductCardProps.parse({ ...sample.props, bubble: { kind: 'comment', text: '“性价比很高，鲜!”' } })
  const onPress = vi.fn()
  const onCartPress = vi.fn()
  const onRecipePress = vi.fn()
  const screen = await render(<div style={{ width: vars.qualityProductCard.referenceNarrowWidth }}>
    <QualityProductCard {...props} onPress={onPress} onCartPress={onCartPress} onRecipePress={onRecipePress} />
  </div>)
  const card = screen.container.querySelector<HTMLElement>('[data-ddmc-component="QualityProductCard"]')!
  expect(card).not.toBeNull()
  expect(Math.round(card.getBoundingClientRect().width)).toBe(328)
  expect(Math.round(card.querySelector<HTMLElement>('.quality-product-photo')!.getBoundingClientRect().height)).toBe(185)
  await screen.getByRole('button', { name: props.title, exact: true }).click()
  await screen.getByRole('button', { name: '立即加购', exact: true }).click()
  await screen.getByRole('button', { name: props.recipe!.title, exact: true }).click()
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(onCartPress).toHaveBeenCalledTimes(1)
  expect(onRecipePress).toHaveBeenCalledTimes(1)
  expect(card.dataset.theme).toBe('light')
  expect(card.querySelector('.quality-review')).not.toBeNull()
  expect(card.querySelector('.quality-recipe')).not.toBeNull()
})

it('无二级分类时，商卡由父容器提供 372px 宽度，主图自适应', async () => {
  const props = qualityProductCardProps.parse(qualityProductCardContract.variants![0]!.props)
  const screen = await render(<div style={{ width: vars.qualityProductCard.referenceWideWidth }}><QualityProductCard {...props} /></div>)
  const card = screen.container.querySelector<HTMLElement>('[data-ddmc-component="QualityProductCard"]')!
  expect(Math.round(card.getBoundingClientRect().width)).toBe(372)
  expect(Math.round(card.querySelector<HTMLElement>('.quality-product-photo')!.getBoundingClientRect().height)).toBe(210)
  expect(card.querySelector('button')).toBeNull()
})

it.each([
  [false, false], [true, false], [false, true], [true, true],
] as const)('口碑气泡 %s 和菜谱 %s 可以独立选填', async (hasBubble, hasRecipe) => {
  const base = qualityProductCardContract.variants!.find(item => item.name === 'default')!
  const recipe = qualityProductCardContract.variants!.find(item => item.name === 'with-recipe')!
  const props = qualityProductCardProps.parse({
    ...base.props,
    recommendation: { ...(base.props.recommendation as object), mainColor: 'yellow' },
    bubble: hasBubble ? { kind: 'approval', text: '好评率超96%' } : undefined,
    recipe: hasRecipe ? recipe.props.recipe : undefined,
  })
  const screen = await render(<div style={{ width: vars.qualityProductCard.referenceNarrowWidth }}><QualityProductCard {...props} /></div>)
  const card = screen.container.querySelector<HTMLElement>('.quality-product-card')!
  expect(card.querySelector('.quality-product-photo img')).not.toBeNull()
  expect(card.textContent).toContain(props.title)
  expect(card.textContent).toContain(props.price.value)
  expect(card.textContent).toContain('立即加购')
  expect(Boolean(card.querySelector('.quality-review'))).toBe(hasBubble)
  expect(Boolean(card.querySelector('.quality-recipe'))).toBe(hasRecipe)
  const reason = card.querySelector<HTMLElement>('.quality-reason')!
  expect(reason.dataset.mainColor).toBe('yellow')
  expect(getComputedStyle(reason).getPropertyValue('--quality-reason-main-color').trim().toLowerCase()).toBe('#ffff67')
})

it('兼容早期模块化配置，以原强调色为主色', async () => {
  const base = qualityProductCardProps.parse(qualityProductCardContract.variants![0]!.props)
  const legacy = legacyModuleQualityProductCardProps.parse({
    ...base,
    recommendation: {
      title: base.recommendation!.title,
      description: base.recommendation!.description,
      emphasisColor: 'cyan',
      backgroundColor: 'yellow',
      backgroundStyle: 'subtle',
    },
  })
  const screen = await render(<QualityProductCard {...legacy} />)
  expect(screen.container.querySelector('.quality-reason')?.getAttribute('data-main-color')).toBe('cyan')
})

it('兼容旧页面的平铺字段与榜单口碑', async () => {
  const base = qualityProductCardProps.parse(qualityProductCardContract.variants![0]!.props)
  const legacy = legacyQualityProductCardProps.parse({
    id: base.id,
    image: base.image,
    title: base.title,
    highlightTitle: '原生高钙',
    bulletPoints: ['说明一', '说明二'],
    reasonTone: 'cyan',
    rankBadge: 'TOP 牛奶人气榜第1名',
    badgeKind: 'ranking',
    price: '12.8',
  })
  const screen = await render(<QualityProductCard {...legacy} />)
  expect(screen.container.querySelector('.quality-review')?.getAttribute('data-kind')).toBe('ranking')
  expect(screen.container.querySelector('[data-part="quality-review-copy"]')?.textContent?.trim()).toBe('牛奶人气榜第1名')
  expect(screen.container.querySelector('.quality-reason')?.textContent).toContain('说明一｜说明二')
})

it.each([
  ['comment', 22], ['aiComment', 20],
] as const)('气泡 %s 随父容器宽度在单行与两行之间自适应，文案完整显示', async (kind, height) => {
  const text = '“新鲜好喝，会回购”'
  const screen = await render(<div style={{ width: 188 }}><QualityReviewBubble kind={kind} text={text} /></div>)
  const bubble = screen.container.querySelector<HTMLElement>('.quality-review')!
  const parent = bubble.parentElement!
  const copy = bubble.querySelector<HTMLElement>('[data-part="quality-review-copy"]')!
  const arrow = bubble.querySelector('[data-ddmc-component="Icon"]')!
  const size = () => Math.round(bubble.getBoundingClientRect().height)
  const lines = () => copy.parentElement!.offsetHeight / parseFloat(getComputedStyle(copy.parentElement!).lineHeight)
  const expectArrowAfterCopy = () => {
    const ending = copy.querySelector('[data-part="quality-review-ending"]')!.getBoundingClientRect()
    const icon = arrow.getBoundingClientRect()
    expect(icon.left).toBeCloseTo(ending.right)
    expect(icon.top).toBeGreaterThanOrEqual(ending.top)
    expect(icon.top).toBeLessThan(ending.bottom)
  }
  expect(size()).toBe(height)
  expect(lines()).toBe(1)
  expectArrowAfterCopy()
  parent.style.width = '128px'
  await expect.poll(() => bubble.dataset.wrapped).toBe('true')
  expect(Math.round(bubble.getBoundingClientRect().width)).toBe(128)
  expect(size()).toBe(34)
  expect(lines()).toBe(2)
  expect(copy.textContent?.trim()).toBe(text)
  expectArrowAfterCopy()
  parent.style.width = '188px'
  await expect.poll(() => bubble.dataset.wrapped).toBe('false')
  expect(size()).toBe(height)
})
