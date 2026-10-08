// 接手 T7（评审 I4、复验收用 ra-cat-scroll*.mjs 测出的失败）：分类页是一级页骨架 `scrollContent: false`——头部固定，
// 右侧商品列表要在剩余高度里自己滚。以前 CategoryView 外包的 data-ddmc-block 元素是普通块，楼层被内容撑高、
// 超出部分被内容区的 overflow-hidden 裁掉，右侧列表 scrollHeight === clientHeight，滚不动，最后几个商品永远看不到。
// 这里不依赖 @ddmc-ds/page：直接把 CategoryHeader 与 CategoryView（8 个商品）放进 templates.primary 渲染。
// 真实页面的同一断言在 packages/page/test/browser/category-page.test.tsx。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, templates } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

function variantProps(block: string): Record<string, unknown> {
  const props = contracts.find((c) => c.name === block)?.variants?.[0]?.props
  if (!props) throw new Error(`${block} 没有变体`)
  return props
}

/** 8 个商品：用默认变体的两件商品轮流复制，id/标题各不相同 */
function eightProducts(): Record<string, unknown>[] {
  const base = variantProps('CategoryView').products as Record<string, unknown>[]
  return Array.from({ length: 8 }, (_, i) => ({ ...base[i % base.length]!, id: `p${i + 1}`, title: `${String(base[i % base.length]!.title)} 第${i + 1}件` }))
}

/** el 最近的纵向滚动祖先（overflow-y 为 auto/scroll） */
function scrollParentOf(el: Element): HTMLElement {
  let current = el.parentElement
  while (current) {
    if (/(auto|scroll)/.test(getComputedStyle(current).overflowY)) return current
    current = current.parentElement
  }
  throw new Error('没有找到纵向滚动祖先')
}

describe('分类页布局：一级页骨架（scrollContent: false）里 CategoryView 右侧列表可以独立滚动', () => {
  it('8 个商品：右侧列表 scrollHeight > clientHeight；滚到底后最后一个商品卡片的下沿不低于 TabBar 顶边', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const header = blocks.CategoryHeader!
    const view = blocks.CategoryView!
    const headerProps = header.props.parse(variantProps('CategoryHeader'))
    const viewProps = view.props.parse({ ...variantProps('CategoryView'), products: eightProducts() })
    const templateProps = templates.primary!.props.parse({ activeTab: 'category', header: 'immersive', scrollContent: false, showTabBar: true })
    const content = (
      <>
        {header.render(headerProps, demoBlockContext('header'))}
        {view.render(viewProps, demoBlockContext('view'))}
      </>
    )
    const screen = await render(<>{templates.primary!.render(templateProps, { content }, {})}</>)

    const cards = screen.container.querySelectorAll('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]')
    expect(cards.length, '前提：8 个商品卡片都渲染了').toBe(8)
    const last = cards[cards.length - 1]!
    const list = scrollParentOf(last)
    expect(list.scrollHeight, '右侧列表的内容比可视高度高（能滚）').toBeGreaterThan(list.clientHeight)

    list.scrollTop = list.scrollHeight
    expect(list.scrollTop, '真的滚动了').toBeGreaterThan(0)
    const tabBar = screen.container.querySelector('[data-ddmc-component="TabBar"]')
    expect(tabBar, '前提：TabBar 渲染了').not.toBeNull()
    expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBar!.getBoundingClientRect().top)
  })
})
