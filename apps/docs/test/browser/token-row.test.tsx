// 阶段 2 任务 7 需求 2/7：TokenRow 的「暂定」「已弃用」标记，以及点开「详情」后展示的 CSS 变量/
// 工具类/Figma 路径/说明。用构造出来的 TokenEntry 直接渲染 TokenRow（不经过任何路由/真实数据），
// 因为真实数据里目前没有任何一条 deprecated 的变量（阶段 2 弃用流程还没有实际用到——
// 设计方案 §4.2「不改名，走弃用流程」目前没有变量被合并），没法从真实数据反向找一条来测已弃用
// 标记，只能用夹具。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import type { TokenCensusEvidence } from '../../src/data/coverage.js'
import type { TokenUsage } from '../../src/data/manifest.js'
import type { TokenEntry } from '../../src/data/tokens.js'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { COPY_FEEDBACK_MS } from '../../src/hooks/useCopy.js'
import { TokensTable } from '../../src/pages/components/TokensTable.js'
import { TokenRow } from '../../src/pages/tokens/TokenRow.js'
import { holdCopyFeedback } from './copy-feedback.js'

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

// 阶段 2 任务 7 修复轮 1（重要项 2）：「使用它的组件与楼层」「普查证据」两节此前直接读
// data/manifest.ts、data/coverage.ts 的模块级数据（import.meta.glob 在导入时就固定下来的结果），
// 测试没法在不碰模块级状态的前提下分别渲染出"清单/普查数据缺失""有数据但查不到这条变量"
// "有数据且查到了"三种分支——只能被动地跟着仓库里当下有没有跑过 `pnpm manifest`/
// `pnpm census proxy && pnpm tokens:coverage` 摆布，不确定、也不该依赖真实文件系统状态。
// TokenRow 现在把这两份数据做成可选 props（默认值就是真实数据，不传时行为与改动前完全一致——
// ColorPalette/TypeScale/…现有全部调用方都不传，见它们的源码，未受影响），这里用构造好的替身
// 覆盖全部分支。
describe('TokenRow：「使用它的组件与楼层」「普查证据」两节的三种分支（依赖注入，不碰真实数据）', () => {
  it('清单缺失（manifestAvailable=false）：提示先运行 pnpm manifest', async () => {
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} manifestAvailable={false} usersOfToken={() => undefined} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('尚未生成组件/楼层清单')
    expect(screen.container.textContent).toContain('pnpm manifest')
  })

  it('清单存在但没有任何组件/楼层用到这条变量：提示未检测到使用方', async () => {
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} manifestAvailable={true} usersOfToken={() => undefined} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('未检测到使用这个变量的组件/楼层')
    expect(screen.container.textContent).not.toContain('尚未生成组件/楼层清单')
  })

  it('清单存在且查到了使用方：逐个展示中文名与英文名', async () => {
    const usage: TokenUsage[] = [{ name: 'AddToCartBar', label: '加购栏', layer: 'biz' }]
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} manifestAvailable={true} usersOfToken={() => usage} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('加购栏（AddToCartBar）')
  })

  it('普查数据缺失（hasCoverageData=false）：提示先运行 pnpm census proxy && pnpm tokens:coverage', async () => {
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} hasCoverageData={false} censusEvidenceFor={() => undefined} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('尚未生成普查覆盖率数据')
    expect(screen.container.textContent).toContain('pnpm census proxy && pnpm tokens:coverage')
  })

  it('普查数据存在但这条变量没有被任何取值命中：提示没有取值命中', async () => {
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} hasCoverageData={true} censusEvidenceFor={() => undefined} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('这次普查没有取值命中这个变量')
    expect(screen.container.textContent).not.toContain('尚未生成普查覆盖率数据')
  })

  it('普查数据存在且命中：展示命中次数与出处样例', async () => {
    const evidence: TokenCensusEvidence = {
      count: 7,
      entries: [{ group: 'spacing', key: '9', count: 7, status: 'exact', token: PROVISIONAL_TOKEN.path, samples: [{ source: '设计上下文', ref: '夹具节点（fixture:1）' }] }],
    }
    const screen = await render(
      <TokenRow token={PROVISIONAL_TOKEN} preview={<div />} hasCoverageData={true} censusEvidenceFor={() => evidence} />,
    )
    await screen.getByText('详情').click()
    expect(screen.container.textContent).toContain('普查命中 7 次')
    expect(screen.container.textContent).toContain('设计上下文 · 夹具节点（fixture:1）')
  })
})

// 复制按钮（详情里的 CSS 变量、工具类）：复制成功时按钮上出现「已复制」，过一会儿自己消失；复制被拒绝时不出错、也没有任何提示
// （沿用原来的取舍：复制只是辅助功能，不为它另设失败提示）。评审修复轮（I5）把这里的复制逻辑并进了 hooks/useCopy.ts，
// 这几条是并之前先钉住的现有行为，并之后照样要过。
describe('TokenRow：复制按钮', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const openDetails = async () => {
    const screen = await render(<TokenRow token={PROVISIONAL_TOKEN} preview={<div />} />)
    await screen.getByText('详情').click()
    return screen
  }

  it('点复制按钮把 var(--space-9) 写进剪贴板，按钮上出现「已复制」，过一会儿消失', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await openDetails()
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制 var(--space-9)' }).click()
    expect(writeText).toHaveBeenCalledWith('var(--space-9)')
    await expect.element(screen.getByText('已复制')).toBeInTheDocument()
    vi.advanceTimersByTime(COPY_FEEDBACK_MS)
    await expect.element(screen.getByText('已复制')).not.toBeInTheDocument()
  })

  it('工具类的复制按钮同理', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await openDetails()
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制 p-9' }).click()
    expect(writeText).toHaveBeenCalledWith('p-9')
    await expect.element(screen.getByText('已复制')).toBeInTheDocument()
  })

  it('剪贴板写入被拒绝：不出错，也没有「已复制」或「复制失败」的提示', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const screen = await openDetails()
    await screen.getByRole('button', { name: '复制 var(--space-9)' }).click()
    await expect.poll(() => writeText.mock.calls.length).toBe(1)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(screen.container.textContent).not.toContain('已复制')
    expect(screen.container.textContent).not.toContain('复制失败')
  })
})

// 组件暗黑模式 D5（主会话补充说明 D5-notes.md「现状」第 3 条、D1 评审 M3）：设计变量页的语义色块用 var(--color-*)，深色外壳里显示夜间颜色，
// 旁边的取值文字原来却一直是浅色取值。改成：取值一行写外壳当前主题的取值（与色块一致），夜间取值与浅色不同的，括号里再写另一个主题的取值；
// 外壳切换主题时跟着变。组件页「设计变量」一节的取值同理（原来只在挂载时读一次计算样式，切换主题后文字不变、色块变了）。
describe('取值跟着外壳当前的主题（组件暗黑模式 D5）', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
  })

  const CARD: TokenEntry = {
    path: 'color.bg.card',
    cssVar: '--color-bg-card',
    tier: 'semantic',
    type: 'color',
    value: '#FFFFFF',
    label: '背景·卡片',
    provisional: true,
    figmaPath: 'color/bg/card',
    modes: { light: '#FFFFFF', dark: '#1F1F1F' },
  }
  const BRAND: TokenEntry = { ...CARD, path: 'color.brand.primary', cssVar: '--color-brand-primary', value: '#00B740', label: '品牌·主色', modes: undefined }

  const valueLine = (container: HTMLElement) => container.querySelector('[data-docs-token-value]')?.textContent

  it('浅色外壳：写浅色取值，括号里写深色取值；深色外壳：写深色取值，括号里写浅色取值；切换时跟着变', async () => {
    document.documentElement.dataset.theme = 'light'
    const screen = await render(<TokenRow token={CARD} preview={null} />)
    expect(valueLine(screen.container)).toBe('#FFFFFF（深色 #1F1F1F）')
    document.documentElement.dataset.theme = 'dark'
    await expect.poll(() => valueLine(screen.container)).toBe('#1F1F1F（浅色 #FFFFFF）')
    document.documentElement.dataset.theme = 'light'
    await expect.poll(() => valueLine(screen.container)).toBe('#FFFFFF（深色 #1F1F1F）')
  })

  it('没有夜间取值（彩色不变）的只写一个取值', async () => {
    document.documentElement.dataset.theme = 'dark'
    const screen = await render(<TokenRow token={BRAND} preview={null} />)
    expect(valueLine(screen.container)).toBe('#00B740')
  })
})

describe('组件页「设计变量」一节的取值跟着外壳当前的主题（组件暗黑模式 D5）', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
  })

  it('Tag：夜间取值不同的颜色类组件值，切到深色后取值文字是夜间值，切回浅色是浅色值', async () => {
    const modes = new Map((tokensManifest.tokens as TokenEntry[]).map((t) => [t.path, t.modes]))
    document.documentElement.dataset.theme = 'light'
    const screen = await render(<TokensTable contractName="Tag" />)
    await expect.poll(() => screen.container.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
    const rows = () =>
      [...screen.container.querySelectorAll('tbody tr')].map((row) => ({
        path: row.querySelector('td code')!.textContent!,
        value: row.querySelectorAll('td')[2]!.textContent!,
      }))
    const changing = rows().filter(({ path }) => {
      const m = modes.get(path)
      return typeof m?.dark === 'string' && /^#/.test(m.dark) && m.dark !== m.light
    })
    expect(changing.length, '前提：Tag 用到夜间取值不同的颜色').toBeGreaterThan(0)
    for (const { path, value } of changing) expect(value, `${path} 浅色`).toBe(modes.get(path)!.light)
    document.documentElement.dataset.theme = 'dark'
    await expect.poll(() => rows().filter(({ path }) => changing.some((c) => c.path === path)).map((r) => r.value)).toEqual(changing.map(({ path }) => modes.get(path)!.dark))
    document.documentElement.dataset.theme = 'light'
    await expect.poll(() => rows().filter(({ path }) => changing.some((c) => c.path === path)).map((r) => r.value)).toEqual(changing.map(({ path }) => modes.get(path)!.light))
  })
})

// D5 评审 Minor 5：设计变量页一页几百行，每行都跟着外壳主题；原来每个组件实例各建一个 MutationObserver。改成模块里共用一个观察者
describe('跟着外壳主题的组件共用一个观察者（useDocsTheme）', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme
  })

  it('同时挂 60 行 TokenRow：只建一个 MutationObserver；切换主题时每一行都跟着变；全部卸载后观察者断开', async () => {
    const Original = window.MutationObserver
    const created: MutationObserver[] = []
    let disconnected = 0
    window.MutationObserver = class extends Original {
      constructor(callback: MutationCallback) {
        super(callback)
        created.push(this)
      }
      override disconnect(): void {
        disconnected++
        super.disconnect()
      }
    }
    try {
      document.documentElement.dataset.theme = 'light'
      const token: TokenEntry = {
        path: 'color.bg.card',
        cssVar: '--color-bg-card',
        tier: 'semantic',
        type: 'color',
        value: '#FFFFFF',
        label: '背景·卡片',
        provisional: true,
        figmaPath: 'color/bg/card',
        modes: { light: '#FFFFFF', dark: '#1F1F1F' },
      }
      const screen = await render(
        <div>
          {Array.from({ length: 60 }, (_, i) => (
            <TokenRow key={i} token={{ ...token, path: `${token.path}.${i}` }} preview={null} />
          ))}
        </div>,
      )
      expect(created.length, '60 行共用一个观察者').toBe(1)
      document.documentElement.dataset.theme = 'dark'
      await expect.poll(() => [...screen.container.querySelectorAll('[data-docs-token-value]')].every((el) => el.textContent === '#1F1F1F（浅色 #FFFFFF）')).toBe(true)
      await screen.unmount()
      expect(disconnected, '全部卸载后断开').toBe(1)
    } finally {
      window.MutationObserver = Original
    }
  })
})
