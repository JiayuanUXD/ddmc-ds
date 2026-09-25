// 文档站关键行为的浏览器测试（Vitest 浏览器模式 + 内存路由）：覆盖任务简报要求的三条断言——
// 设计变量颜色页的中文名与「暂定」标记、Button 组件页参数表的中文参数名、页面预览状态切换会
// 改变 iframe 地址。`pnpm docs:build` 成功与否在任务流程里单独用真实构建命令验证，不在这里模拟。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

describe('设计变量：颜色页', () => {
  it('展示 color.text.primary 的中文名与「暂定」标记', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.container.textContent).toContain('文字·主要')
    expect(screen.container.textContent).toContain('暂定')
  })
})

describe('设计变量：圆角页——非尺寸值不当边框圆角画', () => {
  it('radius.smoothing（超椭圆平滑度，type: number）渲染成数值行，不是圆角示例形状', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/radius']}>
        <App />
      </MemoryRouter>,
    )
    // fix round 1 item 4：0.6 没有单位，塞进 style.borderRadius 会被浏览器直接忽略（渲染成直角方块，
    // 视觉上没有意义）。这里断言不存在任何引用 --radius-smoothing 的内联样式。
    expect(document.querySelector('[style*="--radius-smoothing"]')).toBeNull()
    expect(screen.container.textContent).toContain('圆角·平滑度')
    expect(screen.container.textContent).toContain('0.6')
    expect(screen.container.textContent).toContain('超椭圆平滑度')
  })
})

describe('组件页：Button', () => {
  it('参数表展示中文参数名', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.container.textContent).toContain('撑满宽度')
    expect(screen.container.textContent).toContain('点击回调')
  })
})

describe('页面预览：状态切换', () => {
  it('切换状态会改变 iframe 地址', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/pages/product-detail']}>
        <App />
      </MemoryRouter>,
    )
    const iframe = screen.getByTitle('页面预览')
    const before = (iframe.element() as HTMLIFrameElement).getAttribute('src')

    await screen.getByRole('combobox').selectOptions('viewCoupons')

    const after = (iframe.element() as HTMLIFrameElement).getAttribute('src')
    expect(after).not.toBe(before)
    expect(after).toContain('viewCoupons')
  })
})
