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

    // 断言"共 N 个图标"用真实的 ICON_NAMES.length（199），不是写死的数字——数据源变化时这条
    // 断言跟着变化，不会因为图标库以后新增/删减图标而失真。
    await expect.element(screen.getByText(`共 ${ICON_NAMES.length} 个图标`)).toBeInTheDocument()

    for (const name of ICON_NAMES) {
      await expect.element(screen.getByText(name, { exact: true })).toBeInTheDocument()
    }
  })

  it('搜索框按名称过滤列表（不区分大小写），且能触发"没有找到匹配"的空状态', async () => {
    const screen = await render(<IconGallery />)
    await expect.element(screen.getByText(`共 ${ICON_NAMES.length} 个图标`)).toBeInTheDocument()

    const input = screen.getByPlaceholder('搜索图标名称')

    // ICON_NAMES 里恰好只有 "Cart"、"Cart2" 两个名字包含 "cart"（不区分大小写）；用小写输入验证
    // 过滤本身不区分大小写。
    await input.fill('cart')
    await expect.element(screen.getByText('共 2 个图标')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('Cart2')
    expect(screen.container.textContent).not.toContain('Bell')

    await input.fill('这个字符串不会匹配任何图标zzz')
    await expect.element(screen.getByText(/没有找到匹配/)).toBeInTheDocument()
    expect(screen.container.textContent).toContain('共 0 个图标')
  })
})
