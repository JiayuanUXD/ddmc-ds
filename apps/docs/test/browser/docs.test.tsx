// 文档站关键行为的浏览器测试（Vitest 浏览器模式 + 内存路由）：覆盖任务简报要求的三条断言——
// 设计变量颜色页的中文名与「暂定」标记、Button 组件页参数表的中文参数名、页面预览状态切换会
// 改变 iframe 地址。`pnpm docs:build` 成功与否在任务流程里单独用真实构建命令验证，不在这里模拟。
//
// 阶段 2 任务 7：`/tokens/:category`、`/components/:name`、`/pages/:id` 都改成 `React.lazy` 懒加载
// （需求 5），`render()` 之后正文区域先渐染 Suspense 的「加载中…」占位，真正内容要等懒加载 chunk
// 下载/解析完成才出现——这里统一先 `await expect.element(...).toBeInTheDocument()`
// 等到懒加载内容确实出现（与 packages/page/test/browser/page-view.test.tsx 等既有测试同样的
// 惯用法），再做后续断言/操作，不假设内容在 `render()` 返回时已经同步渐染完毕。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

describe('设计变量：颜色页', () => {
  it('color.text.primary 这一行同时展示中文名与「暂定」标记（final-fix E4：断言收窄到这一行本身，' +
    '不是随便哪一行出现「暂定」就算数——页面上其它暂定变量的行不应该让这条用例失真地通过）', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    // ColorPalette.tsx 经 TokenRow 把 token.path（如 "color.text.primary"，全局唯一）与
    // token.label（"文字·主要"）、「暂定」标记渲染在同一个容器里；用路径文本定位到那一个
    // 容器节点，再断言中文名和「暂定」都落在这同一行里，而不是笼统地找整个页面的 textContent。
    const pathLocator = screen.getByText('color.text.primary')
    await expect.element(pathLocator).toBeInTheDocument()
    const row = pathLocator.element().parentElement!
    expect(row.textContent).toContain('文字·主要')
    expect(row.textContent).toContain('暂定')
  })
})

describe('设计变量：圆角页——非尺寸值不当边框圆角画', () => {
  it('radius.smoothing（超椭圆平滑度，type: number）渲染成数值行，不是圆角示例形状', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/radius']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByText('圆角·平滑度')).toBeInTheDocument()
    // fix round 1 item 4：0.6 没有单位，塞进 style.borderRadius 会被浏览器直接忽略（渲染成直角方块，
    // 视觉上没有意义）。这里断言不存在任何引用 --radius-smoothing 的内联样式。
    expect(document.querySelector('[style*="--radius-smoothing"]')).toBeNull()
    expect(screen.container.textContent).toContain('圆角·平滑度')
    expect(screen.container.textContent).toContain('0.6')
    expect(screen.container.textContent).toContain('超椭圆平滑度')
  })
})

describe('组件页：Button', () => {
  it(
    '参数表展示中文参数名（契约 v2：回调 onPress 已经移到 callbacks，不再是 props 的一部分，' +
      '参数表暂时只展示 props——文档站参数表拆出「回调」一栏是 Task 2 的范围，见任务简报）',
    async () => {
      const screen = await render(
        <MemoryRouter initialEntries={['/components/Button']}>
          <App />
        </MemoryRouter>,
      )
      await expect.element(screen.getByText('撑满宽度')).toBeInTheDocument()
      expect(screen.container.textContent).toContain('按钮文案')
      expect(screen.container.textContent).not.toContain('点击回调')
    },
  )
})

describe('页面预览：状态切换', () => {
  it('切换状态会改变 iframe 地址', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/pages/product-detail']}>
        <App />
      </MemoryRouter>,
    )
    const iframeLocator = screen.getByTitle('页面预览')
    await expect.element(iframeLocator).toBeInTheDocument()
    const before = (iframeLocator.element() as HTMLIFrameElement).getAttribute('src')

    await screen.getByRole('combobox').selectOptions('viewCoupons')

    const after = (iframeLocator.element() as HTMLIFrameElement).getAttribute('src')
    expect(after).not.toBe(before)
    expect(after).toContain('viewCoupons')
  })
})
