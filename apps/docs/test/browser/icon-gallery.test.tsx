// fix round 1 item 1（阶段 3 任务 4 裁决 5 / P3-R7）：Icon 组件页的全部图标图库，docs-only。
//
// 直接渲染 IconGallery 组件本身，不经过 `/components/Icon` 路由导航——PreviewComponent.tsx 顶部
// 注释记录过 Vitest 浏览器模式下经由全新页面导航到一个用 React.lazy 的组件会撞上 `@vitest/mocker`
// 的 `wrapDynamicImport` 报错；ComponentPage.tsx 本身就是 `React.lazy` 懒加载的路由组件，为了避开
// 同一类风险（即使这里是 MemoryRouter 内部客户端跳转，不是全新页面导航，风险本来就更低），按简报
// 的建议直接测组件本身，不测"导航到 /components/Icon 之后图库有没有出现"这条集成路径。
import { ICON_NAMES } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { IconGallery } from '../../src/pages/components/IconGallery.js'

describe('IconGallery：Icon 组件页的全部图标图库', () => {
  it('全量图标集注册完成后，渲染出全部 ICON_NAMES（先经历"加载中"再出现列表）', async () => {
    const screen = await render(<IconGallery />)

    // 断言"共 N 个图标"用真实的 ICON_NAMES.length，不是写死的数字——数据源变化时这条
    // 断言跟着变化，不会因为图标库以后新增/删减图标而失真。
    await expect.element(screen.getByText(`共 ${ICON_NAMES.filter(name => name !== 'Close filled').length} 个图标`)).toBeInTheDocument()

    for (const name of ICON_NAMES.filter(name => name !== 'Close filled')) {
      await expect.element(screen.getByText(name, { exact: true })).toBeInTheDocument()
    }
  })

  it('没有搜索框；默认只显示一个尺寸（24），可切换到 12、16、24、32', async () => {
    const screen = await render(<IconGallery />)
    await expect.element(screen.getByText(`共 ${ICON_NAMES.filter(name => name !== 'Close filled').length} 个图标`)).toBeInTheDocument()

    expect(screen.container.querySelector('input')).toBeNull()

    const iconSizes = () => new Set([...screen.container.querySelectorAll('li > span:first-child')].map((el) => String(Math.round(el.getBoundingClientRect().width))))
    const radios = [...screen.container.querySelectorAll('[role="radio"]')]
    expect(radios.map((r) => r.textContent)).toEqual(['12', '16', '24', '32'])
    expect(screen.container.querySelector('[role="radio"][aria-checked="true"]')?.textContent).toBe('24')
    expect(iconSizes()).toEqual(new Set(['24']))

    // 格子大小、列数不随尺寸变化；图标名平时不可见，悬停才显示
    const cell = () => screen.container.querySelector('li')!.getBoundingClientRect()
    const before = cell()
    const nameOf = () => getComputedStyle(screen.container.querySelector('li .docs-icon-cell-name')!).visibility
    expect(nameOf()).toBe('hidden')
    await screen.getByLabelText(ICON_NAMES[0]!, { exact: true }).hover()
    await expect.poll(nameOf).toBe('visible')

    for (const size of ['12', '16', '32']) {
      await screen.getByRole('radio', { name: `${size} 尺寸` }).click()
      expect(cell().width).toBe(before.width)
      expect(cell().height).toBe(before.height)
      await expect.element(screen.getByRole('radio', { name: `${size} 尺寸` })).toHaveAttribute('aria-checked', 'true')
      expect(iconSizes()).toEqual(new Set([size]))
      expect(screen.container.querySelector('[data-ddmc-icon-missing]')).toBeNull()
      await expect.element(screen.getByText('Sheet Close', { exact: true })).not.toBeInTheDocument()
      await expect.element(screen.getByText('Coupon Close', { exact: true })).not.toBeInTheDocument()
    }
  })
})
