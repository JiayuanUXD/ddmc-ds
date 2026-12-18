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
  it('参数表展示中文参数名；回调（onPress）单独在「回调」一栏展示，不再混进参数表（阶段 3 任务 2 需求 3）', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    // "回调"/"状态"/"事件"这几个标题字面量在页面上并不唯一（sidebar、rules.md 里也会出现"回调"这
    // 类词），用 getByText 找标题会撞上 strict mode violation；这里改用一个只会出现在「回调」表格里
    // 的唯一内容（回调英文名 onPress）作为等待锚点，再用 textContent 断言其余内容都在同一份渲染结果里。
    await expect.element(screen.getByText('撑满宽度')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('按钮文案')
    expect(screen.container.textContent).toContain('onPress')
    expect(screen.container.textContent).toContain('点击回调')
  })

  it('状态一节按中文名展示，英文名作为次要信息括注在后（阶段 3 任务 2 需求 3）', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByText('默认（default）')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('禁用（disabled）')
  })
})

describe('组件页：CouponList（楼层，事件带载荷）', () => {
  it('事件一节展示事件名、中文名、载荷字段与说明（阶段 3 任务 2 需求 3）', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/CouponList']}>
        <App />
      </MemoryRouter>,
    )
    // Track F：页面 h1（契约中文名）来自生成式导航索引，路由懒加载 ComponentPage chunk 一到就会
    // 立即显示，不能再当作"这个组件自己的完整契约/事件/示例都已经加载完成"的等待锚点——完整契约现在
    // 改由 ComponentPage 自己按 source 懒加载（data/component-loaders.ts），会比 h1 晚一拍出现。
    // 改用事件表格里「claim」事件自己的中文名单元格（events[].label，只会在 detail.contract?.events
    // 懒加载到位后渲染进表格，且这句话足够具体，不会像"事件"/"couponId"/"claim"这些通用词那样在
    // rules.md 正文或参数表里重复出现，不会撞 strict mode violation）作为等待锚点。
    // 接手 T8：CouponList 把「去使用」拆成 use 事件后，claim 的中文名由「领取/使用优惠券」改为「领取优惠券」，同时断言新事件 use 也在表里
    await expect.element(screen.getByRole('cell', { name: '领取优惠券', exact: true })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('claim')
    expect(screen.container.textContent).toContain('领取优惠券')
    await expect.element(screen.getByRole('cell', { name: '去使用优惠券', exact: true })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('couponId')
    // CouponList 没有声明 callbacks，「回调」一节应该整块隐藏，不是渲染一张空表格
    expect(screen.getByRole('heading', { name: '回调', exact: true }).elements()).toHaveLength(0)
  })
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

describe('覆盖率看板：/coverage 路由（阶段 4–5 修复波 Track 5.5，评审 I5）', () => {
  it('「覆盖率」栏目可点开 /coverage，页面渲染总体覆盖率与按类别表', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/coverage']}>
        <App />
      </MemoryRouter>,
    )
    // 懒加载：先等正文出现（正文里"按类别"出现两次：标题与说明文字，这里按标题定位）
    await expect.element(screen.getByRole('heading', { name: '按类别' })).toBeInTheDocument()
    const shell = document.body.textContent ?? ''
    expect(shell).toContain('覆盖率')
    expect(shell).toContain('按「凭什么覆盖」拆分')
    // 顶部栏的栏目标签行里有指向 /coverage 的链接（不是死链）
    expect([...document.querySelectorAll('a')].some((a) => a.getAttribute('href') === '/coverage')).toBe(true)
  })

  // 同步 main 后迁到文档站配色时顺带对齐（与设计变量页的最终评审 M4 同一改法）：main 提交的覆盖率页一级标题是旧字号
  // type-header-24，导语是 type-standard-14，而且两者外面包着一层 flex 间距。这里要求与别的栏目一致：一级标题
  // docs-text-h1 docs-fg，导语 docs-page-lead docs-text-body docs-fg-muted，两者之间只有导语自己的上边距。
  it('一级标题与导语的样式、间距与别的栏目相同', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/coverage']}>
        <App />
      </MemoryRouter>,
    )
    const heading = screen.getByRole('heading', { level: 1, name: '覆盖率' })
    await expect.element(heading).toBeInTheDocument()
    const h1 = heading.element()
    const lead = document.querySelector('[data-docs-article] .docs-page-lead')
    expect(lead?.textContent, '标题下的导语').toContain('普查目录')
    const probeH1 = document.createElement('h1')
    probeH1.className = 'docs-text-h1 docs-fg'
    const probeLead = document.createElement('p')
    probeLead.className = 'docs-page-lead docs-text-body docs-fg-muted'
    document.body.append(probeH1, probeLead)
    const pick = (element: Element) => {
      const style = getComputedStyle(element)
      return { fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight, color: style.color }
    }
    try {
      expect(pick(h1)).toEqual(pick(probeH1))
      expect(pick(lead!)).toEqual(pick(probeLead))
    } finally {
      probeH1.remove()
      probeLead.remove()
    }
    const gap = lead!.getBoundingClientRect().top - h1.getBoundingClientRect().bottom
    expect(gap, '标题与导语之间只有导语自己的上边距').toBeCloseTo(parseFloat(getComputedStyle(lead!).marginTop), 0)
  })

  it('顶栏的栏目标签行里也有「覆盖率」', async () => {
    await render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    const nav = document.querySelector('header nav[aria-label="栏目"]')
    expect(nav).not.toBeNull()
    expect([...nav!.querySelectorAll('a')].map((a) => a.textContent)).toContain('覆盖率')
  })
})
