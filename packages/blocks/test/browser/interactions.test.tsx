// 楼层真实交互（阶段 4–5 修复波 Track 5，评审 C4 第 6 条 / I4）：
// 「页面交互要真的改变状态（数量变化、选中切换、Tab 切换都用页面状态实现）」。
// 这里用真实浏览器点击断言"点了之后界面真的变了"，不再靠 toast 冒充成功。
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { blocks, type BlockContext } from '../../src/index.js'
import { categoryViewProps } from '../../src/category-view/category-view.contract.js'
import { placeholderImage } from '@ddmc-ds/ui'

/** 没有绑定任何事件时的 ctx（与 blocks.test.tsx 的 noHandlerCtx 一致） */
function noHandlerCtx(id: string): BlockContext {
  return { id, emit: () => {}, handler: () => undefined }
}

const products = [
  {
    id: 'p1',
    title: '崇明茼蒿 200g',
    price: '6.90',
    unit: '/份',
    image: placeholderImage('茼蒿', 200, 200),
    subCategoryIds: ['rec', 'shell'],
    salesCount: 100,
  },
  {
    id: 'p2',
    title: '大连鲜活生蚝 6颗',
    price: '29.90',
    unit: '/盒',
    image: placeholderImage('生蚝', 200, 200),
    subCategoryIds: ['live', 'shell'],
    salesCount: 900,
  },
  {
    id: 'p3',
    title: '北海道扇贝 500g',
    price: '19.90',
    unit: '/袋',
    image: placeholderImage('扇贝', 200, 200),
    subCategoryIds: ['shell'],
    salesCount: 500,
  },
]

const baseProps = categoryViewProps.parse({
  subCategories: [
    { id: 'rec', name: '推荐' },
    { id: 'live', name: '活鲜' },
    { id: 'shell', name: '贝类' },
  ],
  subTags: ['全部', '崇明好菜'],
  products,
})

/** 读某个胶囊/排序按钮当前的 inline 文字色（选中态与未选中态用的是不同的设计变量）。 */
function textColorOf(container: HTMLElement, text: string): string {
  const el = [...container.querySelectorAll('button')].find((button) => button.textContent === text) as HTMLElement | undefined
  if (!el) throw new Error(`找不到按钮：${text}`)
  return el.style.color
}

function tabOf(container: HTMLElement, label: string): HTMLElement {
  const el = [...container.querySelectorAll('[role="tab"]')].find((node) => node.textContent === label) as HTMLElement | undefined
  if (!el) throw new Error(`找不到 tab：${label}`)
  return el
}

describe('CategoryView：点二级分类真的切换选中并过滤右侧列表', () => {
  it('默认显示「推荐」下的商品；点「活鲜」后列表真的变了', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-1'))}</>)
    expect(screen.container.textContent).toContain('崇明茼蒿 200g')
    expect(screen.container.textContent).not.toContain('大连鲜活生蚝 6颗')

    await screen.getByRole('tab', { name: '活鲜' }).click()

    expect(tabOf(screen.container, '活鲜').getAttribute('aria-selected')).toBe('true')
    expect(screen.container.textContent).toContain('大连鲜活生蚝 6颗')
    expect(screen.container.textContent).not.toContain('北海道扇贝 500g')
  })

  it('点「贝类」显示三种贝类商品；选中项 aria-selected 真的跟着变', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-2'))}</>)
    await screen.getByRole('tab', { name: '贝类' }).click()
    expect(screen.container.textContent).toContain('崇明茼蒿 200g')
    expect(screen.container.textContent).toContain('大连鲜活生蚝 6颗')
    expect(screen.container.textContent).toContain('北海道扇贝 500g')
    expect(tabOf(screen.container, '贝类').getAttribute('aria-selected')).toBe('true')
    expect(tabOf(screen.container, '推荐').getAttribute('aria-selected')).toBe('false')
  })

  it('点三级标签真的切换选中态（「崇明好菜」被选中后与「全部」文字色互换）', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-3'))}</>)
    // 初始选中第一个标签「全部」：它的文字色是 brand，未选中的「崇明好菜」是 primary
    const selectedColor = textColorOf(screen.container, '全部')
    const idleColor = textColorOf(screen.container, '崇明好菜')
    expect(selectedColor).toBeTruthy()
    expect(selectedColor).not.toBe(idleColor)

    await screen.getByText('崇明好菜').click()

    expect(textColorOf(screen.container, '崇明好菜')).toBe(selectedColor)
    expect(textColorOf(screen.container, '全部')).toBe(idleColor)
  })

  it('三级标签与排序项的选中态报给读屏：选中项 aria-pressed="true"、其余 "false"，点击后跟着变（接手 T16 逐页点击发现选中态只靠颜色）', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-3b'))}</>)
    const pressed = (label: string) => screen.getByRole('button', { name: label, exact: true }).element().getAttribute('aria-pressed')
    expect([pressed('全部'), pressed('崇明好菜')]).toEqual(['true', 'false'])
    expect([pressed('综合'), pressed('销量'), pressed('价格')]).toEqual(['true', 'false', 'false'])

    await screen.getByRole('button', { name: '崇明好菜', exact: true }).click()
    await screen.getByRole('button', { name: '价格', exact: true }).click()

    expect([pressed('全部'), pressed('崇明好菜')]).toEqual(['false', 'true'])
    expect([pressed('综合'), pressed('销量'), pressed('价格')]).toEqual(['false', 'false', 'true'])
  })

  it('点「价格」真的按价格升序重排列表', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-4'))}</>)
    await screen.getByRole('tab', { name: '贝类' }).click()
    const before = screen.container.textContent ?? ''
    // 贝类下初始顺序：茼蒿(6.90) → 生蚝(29.90) → 扇贝(19.90)
    expect(before.indexOf('大连鲜活生蚝 6颗')).toBeLessThan(before.indexOf('北海道扇贝 500g'))

    await screen.getByText('价格').click()

    const after = screen.container.textContent ?? ''
    // 升序后：茼蒿(6.90) → 扇贝(19.90) → 生蚝(29.90)
    expect(after.indexOf('北海道扇贝 500g')).toBeLessThan(after.indexOf('大连鲜活生蚝 6颗'))
  })

  it('点「销量」真的按销量降序重排列表', async () => {
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-4b'))}</>)
    await screen.getByRole('tab', { name: '贝类' }).click()
    await screen.getByText('销量').click()
    const after = screen.container.textContent ?? ''
    // 销量：生蚝 900 > 扇贝 500 > 茼蒿 100
    expect(after.indexOf('大连鲜活生蚝 6颗')).toBeLessThan(after.indexOf('北海道扇贝 500g'))
    expect(after.indexOf('北海道扇贝 500g')).toBeLessThan(after.indexOf('崇明茼蒿 200g'))
  })

  it('选中的分类下没有商品时给出空态提示，而不是一片空白', async () => {
    const props = categoryViewProps.parse({
      subCategories: [{ id: 'empty', name: '刺身' }],
      subTags: [],
      products,
    })
    const screen = await render(<>{blocks.CategoryView!.render(props, noHandlerCtx('category-view-5'))}</>)
    expect(screen.container.textContent).toContain('该分类下暂无商品')
    const empty = screen.container.querySelector<HTMLElement>('[data-part="empty-state"]')!
    expect(getComputedStyle(empty).paddingTop).toBe('30px')
    expect(getComputedStyle(empty).paddingBottom).toBe('30px')
  })

  it('空态容器带 data-part="empty-state"（逐页点击脚本据此识别「空态内切换」），有商品时没有它', async () => {
    const empty = categoryViewProps.parse({ subCategories: [{ id: 'empty', name: '刺身' }], subTags: [], products })
    const emptyScreen = await render(<>{blocks.CategoryView!.render(empty, noHandlerCtx('category-view-5b'))}</>)
    expect(emptyScreen.container.querySelector('[data-part="empty-state"]')?.textContent).toContain('该分类下暂无商品')
    const full = await render(<>{blocks.CategoryView!.render(baseProps, noHandlerCtx('category-view-5c'))}</>)
    expect(full.container.querySelector('[data-part="empty-state"]')).toBeNull()
  })

  it('接了 subCategoryChange 回调时，切换会同时把载荷发出去（并且仍然是真切换）', async () => {
    const onSubCategoryChange = vi.fn()
    const ctx: BlockContext = {
      id: 'category-view-6',
      emit: () => {},
      handler: (event) => (event === 'subCategoryChange' ? onSubCategoryChange : undefined),
    }
    const screen = await render(<>{blocks.CategoryView!.render(baseProps, ctx)}</>)
    await screen.getByRole('tab', { name: '活鲜' }).click()
    expect(onSubCategoryChange).toHaveBeenCalledTimes(1)
    expect(onSubCategoryChange).toHaveBeenCalledWith({ id: 'live', name: '活鲜' })
    expect(screen.container.textContent).toContain('大连鲜活生蚝 6颗')
  })
})

describe('DraftBlock：点击带 toastText 的按钮真的弹出轻提示', () => {
  it('点击「立即参与」弹出「点击了草稿按钮」', async () => {
    const props = blocks.DraftBlock!.props.parse({
      title: '新增营销卡片',
      surface: 'accent',
      elements: [
        { kind: 'text', content: '限时活动说明', variant: 'body' },
        { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
      ],
    })
    const screen = await render(<>{blocks.DraftBlock!.render(props, noHandlerCtx('draft-block-1'))}</>)
    await screen.getByRole('button', { name: '立即参与' }).click()
    await expect.poll(() => document.body.textContent ?? '').toContain('点击了草稿按钮')
  })
})
