// 阶段 2 任务 7 需求 1/7：设计变量栏目十一个类别页（颜色/文字/间距/尺寸/圆角/阴影/透明度/层级/
// 模糊/动效/版式）各至少一条渲染断言，外加「普查与覆盖」。每条用例走真实的 `/tokens/:category`
// 路由（懒加载），断言该类别页面上一定会出现的、真实来自 tokens.json 的变量路径或典型文案——
// 不是泛泛地断言"页面渲染了什么东西"，而是断言这个类别特有的、换了类别就不会出现的内容。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

async function renderCategory(category: string) {
  const screen = await render(
    <MemoryRouter initialEntries={[`/tokens/${category}`]}>
      <App />
    </MemoryRouter>,
  )
  // TokensPage 是懒加载的（阶段 2 任务 7 需求 5），先等标题出现，确认懒加载 chunk 已经渐染完成，
  // 后续断言才不会撞上 Suspense 的「加载中…」占位。用页面标题（「设计变量 · xxx」，每个类别都有）
  // 而不是搜索框——「普查与覆盖」类别不显示搜索框（TokensPage.tsx 的 isCoverage 分支）。
  await expect.element(screen.getByText(/^设计变量 ·/)).toBeInTheDocument()
  return screen
}

describe('设计变量：各类别页至少一条渲染断言', () => {
  it('颜色：展示语义色 color.bg.brand 与它的十六进制取值', async () => {
    const screen = await renderCategory('color')
    expect(screen.container.textContent).toContain('color.bg.brand')
    expect(screen.container.textContent).toContain('#00B740')
  })

  it('颜色：渐变一节展示 gradient.brand 的色标百分比', async () => {
    const screen = await renderCategory('color')
    expect(screen.container.textContent).toContain('gradient.brand')
    expect(screen.container.textContent).toContain('0%')
  })

  it('文字：展示语义文字样式 text.header.16', async () => {
    const screen = await renderCategory('typography')
    expect(screen.container.textContent).toContain('text.header.16')
  })

  it('文字：展示原始值一节里的字号 font.size.12（字号·12）（修复轮 1 repro：搜索「字号」以前找不到任何东西，见下面搜索用例）', async () => {
    const screen = await renderCategory('typography')
    await expect.element(screen.getByRole('heading', { name: '原始值' })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('font.size.12')
    expect(screen.container.textContent).toContain('字号·12')
    expect(screen.container.textContent).toContain('font.family.base')
    expect(screen.container.textContent).toContain('font.weight.bold')
  })

  it('间距：展示间距阶梯 space.16', async () => {
    const screen = await renderCategory('spacing')
    expect(screen.container.textContent).toContain('space.16')
  })

  it('间距：展示原始值一节里的像素阶梯 dimension.16（像素·16）（修复轮 1，重要项 1：原来任何类别页/搜索都找不到 dimension.*）', async () => {
    const screen = await renderCategory('spacing')
    // getByRole 收窄到标题元素本身——正文里另有一句提示文字也包含「原始值」子串，getByText 会
    // 命中两个元素触发 strict mode 报错。
    await expect.element(screen.getByRole('heading', { name: '原始值' })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('dimension.16')
    expect(screen.container.textContent).toContain('像素·16')
  })

  it('尺寸：展示尺寸阶梯里的图标具名值 size.icon.24', async () => {
    const screen = await renderCategory('size')
    expect(screen.container.textContent).toContain('size.icon.24')
  })

  it('圆角：展示圆角阶梯 radius.12', async () => {
    const screen = await renderCategory('radius')
    expect(screen.container.textContent).toContain('radius.12')
  })

  it('阴影：展示阴影阶梯 shadow.level-2', async () => {
    const screen = await renderCategory('shadow')
    expect(screen.container.textContent).toContain('shadow.level-2')
  })

  it('透明度：展示 opacity.pressed 及其取值 0.7', async () => {
    const screen = await renderCategory('opacity')
    expect(screen.container.textContent).toContain('opacity.pressed')
    expect(screen.container.textContent).toContain('0.7')
  })

  it('层级：展示 z.dropdown（下拉菜单层级）', async () => {
    const screen = await renderCategory('z')
    expect(screen.container.textContent).toContain('z.dropdown')
    expect(screen.container.textContent).toContain('层级·下拉菜单')
  })

  it('模糊：展示 blur.glass 及其取值', async () => {
    const screen = await renderCategory('blur')
    expect(screen.container.textContent).toContain('blur.glass')
    expect(screen.container.textContent).toContain('9.7px')
  })

  it('动效：展示演示区（时长/缓动选择器 + 播放按钮）与 motion.duration.fast', async () => {
    const screen = await renderCategory('motion')
    expect(screen.container.textContent).toContain('motion.duration.fast')
    await expect.element(screen.getByText('播放')).toBeInTheDocument()
  })

  it('版式：展示安全区 layout.safe-area.top', async () => {
    const screen = await renderCategory('layout')
    expect(screen.container.textContent).toContain('layout.safe-area.top')
  })

  it(
    '组件值（修复轮 1 新增）：已迁移组件按契约中文名分组，能跳到组件页；未迁移组件带「待迁移」与解析出的阶段号，' +
      '150+ 个未迁移变量（如 product-card.*）此前在任何类别页都找不到',
    async () => {
      const screen = await renderCategory('component')
      // 已迁移：add-to-cart-bar 有对应契约 AddToCartBar（加购栏）。
      expect(screen.container.textContent).toContain('add-to-cart-bar')
      expect(screen.container.textContent).toContain('加购栏')
      expect(screen.container.textContent).toContain('add-to-cart-bar.ai-badge-radius')
      // 38 个分组里已迁移的都会有同样文案的「查看组件页」链接，getByRole 按文案找会撞 strict
      // mode；改成直接检查 add-to-cart-bar 分组那一条链接确实指向它自己的契约名 AddToCartBar。
      expect(screen.container.querySelector('a[href="/components/AddToCartBar"]')).not.toBeNull()
      // 未迁移（仍有 plannedComponent）：product-card 没有对应契约，说明里解析出规划阶段 4 落地。
      expect(screen.container.textContent).toContain('product-card')
      expect(screen.container.textContent).toContain('待迁移')
      expect(screen.container.textContent).toContain('阶段 4')
    },
  )

  it('组件值：阶段 3 任务 12 的 tab→tabs 迁移——tabs 已迁移（Tabs/选项卡），tab 是没有 plannedComponent 的孤儿弃用组（仍显示「待迁移」，但不带阶段号）', async () => {
    const screen = await renderCategory('component')
    expect(screen.container.textContent).toContain('选项卡')
    expect(screen.container.querySelector('a[href="/components/Tabs"]')).not.toBeNull()
    expect(screen.container.textContent).toContain('tabs.vertical-rail-width')
    // 弃用别名仍然存在（迁移流程不直接改名，只打标记+指向替代变量），但不再带 plannedComponent，
    // 因此不会出现"（规划为 Tab）"这类文案——组名本身（kebabToPascal("tab") = "Tab"）也确实没有
    // 对应的真实契约。
    expect(screen.container.textContent).toContain('tab.padding-x-two-col')
    expect(screen.container.textContent).toContain('替代变量：tabs.padding-x-two-col')
    expect(screen.container.textContent).not.toContain('规划为 Tab）')
  })

  it('普查与覆盖：展示总覆盖率与至少一个分类', async () => {
    const screen = await renderCategory('coverage')
    expect(screen.container.textContent).toContain('总覆盖率')
    expect(screen.container.textContent).toContain('分类覆盖率')
  })
})
