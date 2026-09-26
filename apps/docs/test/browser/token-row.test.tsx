// 阶段 2 任务 7 需求 2/7：TokenRow 的「暂定」「已弃用」标记，以及点开「详情」后展示的 CSS 变量/
// 工具类/Figma 路径/说明。用构造出来的 TokenEntry 直接渲染 TokenRow（不经过任何路由/真实数据），
// 因为真实数据里目前没有任何一条 deprecated 的变量（阶段 2 弃用流程还没有实际用到——
// 设计方案 §4.2「不改名，走弃用流程」目前没有变量被合并），没法从真实数据反向找一条来测已弃用
// 标记，只能用夹具。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { TokenEntry } from '../../src/data/tokens.js'
import { TokenRow } from '../../src/pages/tokens/TokenRow.js'

const PROVISIONAL_TOKEN: TokenEntry = {
  path: 'space.9',
  cssVar: '--space-9',
  tier: 'semantic',
  type: 'dimension',
  value: '9px',
  label: '间距·9',
  provisional: true,
  figmaPath: 'space/9',
  description: '这是一条测试用的说明文字。',
  utilities: ['p-9', 'gap-9'],
}

const DEPRECATED_TOKEN: TokenEntry = {
  ...PROVISIONAL_TOKEN,
  path: 'space.old-9',
  label: '间距·旧·9',
  provisional: false,
  deprecated: { replacedBy: 'space.9', since: '0.2.0' },
}

const STABLE_TOKEN: TokenEntry = {
  ...PROVISIONAL_TOKEN,
  path: 'space.stable-9',
  label: '间距·稳定·9',
  provisional: false,
}

describe('TokenRow：暂定/已弃用标记与详情', () => {
  it('provisional 为 true 时展示「暂定」标记', async () => {
    const screen = await render(<TokenRow token={PROVISIONAL_TOKEN} preview={<div />} />)
    await expect.element(screen.getByText('暂定')).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('已弃用')
  })

  it('deprecated 存在时展示「已弃用」标记与替代变量信息', async () => {
    const screen = await render(<TokenRow token={DEPRECATED_TOKEN} preview={<div />} />)
    // exact: true——徽标本身是「已弃用」，紧接着的说明行是「已弃用，替代变量：…」，子串匹配会
    // 连带命中说明行；断言收窄到徽标那一个元素。
    await expect.element(screen.getByText('已弃用', { exact: true })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('space.9')
    expect(screen.container.textContent).toContain('0.2.0')
  })

  it('既不暂定也未弃用时不展示任何状态标记', async () => {
    const screen = await render(<TokenRow token={STABLE_TOKEN} preview={<div />} />)
    await expect.element(screen.getByText('space.stable-9')).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('暂定')
    expect(screen.container.textContent).not.toContain('已弃用')
  })

  it('点击「详情」展示 CSS 变量、工具类、Figma 路径与说明；再点一次收起', async () => {
    const screen = await render(<TokenRow token={PROVISIONAL_TOKEN} preview={<div />} />)
    expect(screen.container.textContent).not.toContain('var(--space-9)')

    await screen.getByText('详情').click()

    await expect.element(screen.getByText('var(--space-9)')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('p-9')
    expect(screen.container.textContent).toContain('gap-9')
    expect(screen.container.textContent).toContain('space/9')
    expect(screen.container.textContent).toContain('这是一条测试用的说明文字。')

    await screen.getByText('收起详情').click()
    expect(screen.container.textContent).not.toContain('var(--space-9)')
  })
})
