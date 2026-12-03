import { DeviceProvider, type Demo } from '@ddmc-ds/ui'
import type { ReactNode } from 'react'
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render, type RenderResult } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, demos, templateContracts, templates } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

// 检测标签按规则不进入默认示例；单独检查这个可选分支，确保组件变量迁移保持实际内边距。
describe('骑手检测标签的组件内边距', () => {
  it.each(['light', 'dark'] as const)('%s：上下仍为 1.5px，左右仍为 3px', async (theme) => {
    const block = blocks.OrderRiderPanel!
    const screen = await render(
      <div data-theme={theme}>
        {block.render(block.props.parse({ riderName: '丁小咚', checkTags: ['检测样本'] }), demoBlockContext('rider-padding'))}
      </div>,
    )
    const tag = screen.getByText('检测样本').element().parentElement!
    const style = getComputedStyle(tag)
    expect(style.paddingTop).toBe('1.5px')
    expect(style.paddingBottom).toBe('1.5px')
    expect(style.paddingLeft).toBe('3px')
    expect(style.paddingRight).toBe('3px')
  })
})

// Track E（final-review.md I8）：以前是一份手写的 8 项 [kebabName, demos] 数组，新增楼层容易忘记
// 同步。`contracts`（`../../src/contracts.ts`，`pnpm manifest`/`check:pages` 依赖其完整性）里
// 混了楼层与骨架（两者共用 `layer:'block'`），骨架另外用 `template-secondary-`/`template-sheet-`
// 前缀截图（见下面「骨架示例截图基准」），这里用 `templateContracts` 反查排除，剩下的就是楼层。
const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templateContracts).map((t) => t.name))
const blockDemoSets: Array<[string, Demo[]]> = contracts
  .filter((c) => !TEMPLATE_CONTRACT_NAMES.has(c.name))
  .map((c) => [c.source.split('/').at(-1)!, demos[c.name] ?? []])

/**
 * price-estimate/product-summary/coupon-list 用到 DdmcSans 价格字体（阶段 1 任务 2）。
 * `document.fonts.ready` 不够用——它只等"已经在排队的加载"，不会主动帮你先跑一次布局去发现
 * "这段文字需要这个字体"；实测哪怕页面上确实渲染了用到 DdmcSans 的文字，`render()` 后立刻
 * `await document.fonts.ready` 仍可能在浏览器真正发起字体加载之前就已经 resolve，让截图偶发性地
 * 停在后备字体（PingFang SC）上，基准图时对时不对。直接对 FontFaceSet 里已注册的 DdmcSans 字重
 * 调用 `.load()`（无论这个 demo 是否用到价格字体都调用，成本很低，重复调用也是幂等的）能确定性地
 * 把它们冲到 loaded 状态。
 *
 * 已知限制（见 final-fix-A 报告"关注点"，`packages/biz/test/browser/components.test.tsx` 同名函数
 * 有更详细的记录）：这一步能确定性保证 FontFaceSet 状态与 getComputedStyle 解析结果正确，但这个
 * 仓库这一版 Playwright + Vitest 浏览器模式的 `toMatchScreenshot()` 截出来的像素，实测哪怕再等待
 * 更长时间也没有反映出字体切换——已用独立方法确认字体本身确实生效，判断是测试工具链在无头截图
 * 路径上的限制，不是接线问题。
 */
async function ensurePriceFontLoaded(): Promise<void> {
  await Promise.all(
    [...document.fonts].filter((f) => f.family.replace(/^['"]|['"]$/g, '') === 'DdmcSans').map((f) => f.load()),
  )
}

/**
 * 渲染楼层示例，并保证截图里每张 <img> 第一次被画出来时图片数据就已经下载完了。
 *
 * 图片还在下载时 Chromium 就会边下边画；下载完以后画出的最终像素，在半透明的边缘上与「数据到齐后才画」并不完全相同，
 * 事后再等 load 或 decode() 也改不回来。实测 ProfileHeader 的会员卡底图（member-card-bg.png，414 KB、透明圆角）：只跑
 * profile-header：default 这一条（图在刚启动的浏览器里第一次下载，最慢），8 轮里有 5 轮在卡片右上圆角与「送20元无门槛券」
 * 气泡下沿的交界 (374,139) 与基准差 1 个像素——正是执行机忙时偶发的那个失败；渲染前先把这张图下载完（不解码）就一直一致。
 * 平时图下载得快、来不及边下边画，所以只在执行机忙时偶发。
 *
 * 做法：先渲染一次，等全部 <img> 加载完（decode() 会等到加载并解码完），卸掉再渲染一次。上一次的 <img> 留着引用，图一般就留在
 * 浏览器的内存缓存里，再渲染时每张图一插入页面就是完整的。图片全是 data: 地址的示例（数据随脚本一次到齐）不需要重新渲染。
 *
 * 「一插入就完整」是浏览器缓存的行为，浏览器并不保证（2026-10-15 设计负责人的执行机上，checkout-address-delivery：default（暗色）
 * 连续 3 次 CI 第二次渲染时 3 张图都不完整，本机 7 次都完整，查不出 CI 上是哪个条件触发的）。所以不把它当断言：再渲染后还有图不完整，
 * 就再等这一轮加载完、卸掉重来，最多重来 3 次；还不行就至少等图都加载完再截图（只有这时才可能边下边画，与原来的偶发失败同一回事）。
 */
const MAX_RERENDERS = 3
/** 预热过的 <img>：放在模块级，一直被引用到下一个用例开始（局部变量在 await 之后可能被当成不再使用），图留在内存缓存里 */
const retainedImages: HTMLImageElement[] = []
async function renderWithImagesReady(renderDemo: () => Promise<RenderResult>): Promise<RenderResult> {
  const imagesOf = (screen: RenderResult) => Array.from(screen.container.querySelectorAll('img'))
  // 加载失败时 decode() 会 reject，与以前一样不拦（截图会把破图如实拍下来）
  const loaded = (images: HTMLImageElement[]) => Promise.all(images.map((img) => img.decode().catch(() => undefined)))

  let screen = await renderDemo()
  if (imagesOf(screen).every((img) => img.src.startsWith('data:'))) {
    await loaded(imagesOf(screen))
    return screen
  }
  retainedImages.length = 0
  for (let attempt = 0; attempt < MAX_RERENDERS; attempt++) {
    const warmed = imagesOf(screen)
    retainedImages.push(...warmed)
    await loaded(warmed)
    await screen.unmount()
    screen = await renderDemo()
    if (imagesOf(screen).every((img) => img.complete)) return screen
  }
  await loaded(imagesOf(screen))
  return screen
}

// Track E（final-review.md I8）：`blockDemoSets` 现在从 `contracts`+`demos` 派生（见上），新增
// 楼层、新增示例都会自动被纳入这个循环，不需要再手动往数组里加一行——这次这句话是真的。
describe('楼层示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, list] of blockDemoSets) {
    for (const demo of list) {
      it(`${kebabName}：${demo.name}`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        // Track E（final-review.md I7）：见 packages/ui/test/browser/components.test.tsx 同名
        // describe block 顶部注释——`lineHeight: 0` 让 container 与内联级 demo 根节点之间的
        // "支柱"（CSS2.1 §10.8）恒为 0 高度，不再随 body 是否加载过 antd-mobile 的全局排版而抖动；
        // 特意不用 flex（会把没有显式宽度的子节点拉伸到跟容器一样宽）。
        const screen = await renderWithImagesReady(() => render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>))
        await ensurePriceFontLoaded()
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
      })
    }
  }
})

describe('骨架示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of demos.SearchTemplate!) {
    it(`search：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await renderWithImagesReady(() => render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>))
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-search-${demo.name}`)
    })
  }

  for (const demo of demos.PrimaryTemplate!) {
    it(`primary：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-primary-${demo.name}`)
    })
  }

  for (const demo of demos.SecondaryTemplate!) {
    it(`secondary：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-secondary-${demo.name}`)
    })
  }

  for (const demo of demos.SheetTemplate!) {
    it(`sheet：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.element(screen.locator).toMatchScreenshot(`template-sheet-${demo.name}`)
    })
  }

  for (const demo of demos.DialogTemplate!) {
    it(`dialog：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.element(screen.locator).toMatchScreenshot(`template-dialog-${demo.name}`)
    })
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。 等字体与图片的步骤与浅色相同。
// 骨架示例单独渲染（没有 DeviceProvider），整屏 16% 黑蒙层就地画在骨架根节点里，所以骨架的暗色基准带着蒙层；楼层没有蒙层（只有页面骨架加）。
const darkRender = (node: ReactNode) =>
  render(
    <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
      {node}
    </div>,
  )

describe('楼层示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, list] of blockDemoSets) {
    for (const demo of list) {
      it(`${kebabName}：${demo.name}（暗色）`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        const screen = await renderWithImagesReady(() => darkRender(demo.render()))
        await ensurePriceFontLoaded()
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}-dark`)
      })
    }
  }
})

describe('骨架示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of demos.SearchTemplate!) {
    it(`search：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await renderWithImagesReady(() => darkRender(demo.render()))
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-search-${demo.name}-dark`)
    })
  }

  for (const demo of demos.PrimaryTemplate!) {
    it(`primary：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-primary-${demo.name}-dark`)
    })
  }

  for (const demo of demos.SecondaryTemplate!) {
    it(`secondary：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await ensurePriceFontLoaded()
      await expect.element(screen.locator).toMatchScreenshot(`template-secondary-${demo.name}-dark`)
    })
  }

  for (const demo of demos.SheetTemplate!) {
    it(`sheet：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await expect.element(screen.locator).toMatchScreenshot(`template-sheet-${demo.name}-dark`)
    })
  }

  for (const demo of demos.DialogTemplate!) {
    it(`dialog：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await expect.element(screen.locator).toMatchScreenshot(`template-dialog-${demo.name}-dark`)
    })
  }
})

describe('BottomActionBar 交互', () => {
  it('点击「加入购物车」触发 emit("add")', async () => {
    const emit = vi.fn()
    const screen = await render(<>{blocks.BottomActionBar.render({}, demoBlockContext('bar-1', emit))}</>)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(emit).toHaveBeenCalledWith('add')
  })

  it('点击购物车图标触发 emit("cart")', async () => {
    const emit = vi.fn()
    const screen = await render(<>{blocks.BottomActionBar.render({ badge: { count: 2 } }, demoBlockContext('bar-1', emit))}</>)
    await screen.getByRole('button', { name: '购物车', exact: true }).click()
    expect(emit).toHaveBeenCalledWith('cart')
  })
})

describe('骨架：data-ddmc-template 标记落在真正渲染内容的节点上（不是空壳）', () => {
  it('primary：标记就是骨架自己的根节点，高度非零', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const demo = demos.PrimaryTemplate![0]!
    const screen = await render(<>{demo.render()}</>)
    const marked = document.querySelector('[data-ddmc-template="primary"]')
    expect(marked).not.toBeNull()
    expect(marked).toBe(screen.container.firstElementChild)
    expect(marked!.getAttribute('data-ddmc-version')).toBe(templates.primary.version)
    expect((marked as HTMLElement).getBoundingClientRect().height).toBeGreaterThan(0)
    // 接手 T2（设计负责人 2026-09-30 决定 D-7）：骨架根节点就是整屏，按 layout.screen 渲染成参考机型 390×844
    const rect = (marked as HTMLElement).getBoundingClientRect()
    expect([rect.width, rect.height], '一级页骨架根节点是整屏 390×844（layout.screen，D-7）').toEqual([390, 844])
  })

  it('secondary：标记就是骨架自己的根节点，高度非零', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const demo = demos.SecondaryTemplate![0]!
    const screen = await render(<>{demo.render()}</>)
    const marked = document.querySelector('[data-ddmc-template="secondary"]')
    expect(marked).not.toBeNull()
    expect(marked).toBe(screen.container.firstElementChild)
    expect(marked!.getAttribute('data-ddmc-version')).toBe(templates.secondary.version)
    expect((marked as HTMLElement).getBoundingClientRect().height).toBeGreaterThan(0)
    // 接手 T2（D-7）：同上，二级页骨架根节点也是整屏 390×844
    const rect = (marked as HTMLElement).getBoundingClientRect()
    expect([rect.width, rect.height], '二级页骨架根节点是整屏 390×844（layout.screen，D-7）').toEqual([390, 844])
  })

  it('sheet：标记落在 Sheet 实际渲染面板内容的节点上（含标题与 .adm-popup-body），高度非零', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const demo = demos.SheetTemplate![0]!
    await render(<>{demo.render()}</>)
    const marked = document.querySelector('[data-ddmc-template="sheet"]')
    expect(marked).not.toBeNull()
    expect(marked!.textContent).toContain('优惠明细')
    expect(marked!.querySelector('.adm-popup-body')).not.toBeNull()
    expect((marked as HTMLElement).getBoundingClientRect().height).toBeGreaterThan(0)
  })
})

describe('ProductGallery 交互', () => {
  it('点击锚点触发 emit("anchorPress", { anchor })', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.ProductGallery.render(
          { images: ['/radish.jpg'], anchors: [{ label: '图片', active: true }, { label: '视频' }] },
          demoBlockContext('gallery-1', emit),
        )}
      </>,
    )
    await screen.getByRole('button', { name: '视频' }).click()
    expect(emit).toHaveBeenCalledWith('anchorPress', { anchor: '视频' })
  })

  it('点击养护手册触发 emit("careGuidePress")', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>{blocks.ProductGallery.render({ images: ['/radish.jpg'], anchors: [], careGuide: '养护手册' }, demoBlockContext('gallery-1', emit))}</>,
    )
    await screen.getByRole('button', { name: '养护手册' }).click()
    expect(emit).toHaveBeenCalledWith('careGuidePress')
  })
})

describe('ProductSummary 交互', () => {
  it('点击心智腰封触发 emit("beltPress")', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.ProductSummary.render(
          { beltLabel: '有机汇', relatedSpecs: [], price: '9.9', unit: '/份', title: '标题', attributes: [] },
          demoBlockContext('summary-1', emit),
        )}
      </>,
    )
    // MindBelt 的心智专区入口是 OptionalPressable：有 onPress 时是原生 <button>（隐式 role="button"，
    // 不是显式属性），getByRole 走可访问性树能找到，[role="button"] 属性选择器找不到（fix round 1 #2）
    await screen.getByRole('button', { name: '有机汇' }).click()
    expect(emit).toHaveBeenCalledWith('beltPress')
  })

  it('点击规格胶囊触发 emit("specPress", { spec })', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.ProductSummary.render(
          { beltLabel: '有机汇', relatedSpecs: [{ name: '规格A' }, { name: '规格B' }], price: '9.9', unit: '/份', title: '标题', attributes: [] },
          demoBlockContext('summary-1', emit),
        )}
      </>,
    )
    await screen.getByRole('button', { name: '规格B' }).click()
    expect(emit).toHaveBeenCalledWith('specPress', { spec: '规格B' })
  })
})

// fix round 1 #1（ruling P3-R15）：`mx-9 mt-9` 写在 OptionalPressable 上时，
// 有 press 绑定的分支渲染成原生 <button>，宽度 shrink-wrap 到内容最宽的一行，不是撑满"容器 − 2×页面
// 边距"。修复是页面边距挪到外层纯布局 <div>、OptionalPressable 自己 `w-full`（与 Cell.tsx 同一做法）。
// 这里量的是真正的卡片——有 press 绑定时 OptionalPressable 渲染出的那个 <button>，而不是外层布局 div
// （外层 div 是块级元素，永远等于容器减边距，量它测不出 w-full 被删掉的回归，Task 8 复审指出）。
// 期望宽度 = 楼层标记宽度 − 2×页面边距；页面边距从设计变量 `--space-9` 的计算值读取，
// 不在测试里手抄数值。内容故意很短（shrink-wrap 时会比整宽窄得多），回归会被明确捕获。
// 接手 T2：参考机型换成 390 后逐张查看截图基准，发现 QualityTraceability 是同一个坑——品控溯源卡片要整宽
// （外边距 9 9 0，整宽减页边距），这里页面边距写在 OptionalPressable 上，
// 绑定了 press（商品详情页 page.json 绑了）就渲染成 <button> 并收缩到内容宽度（375 下约 262 宽，390 下不变），一并收进这组用例。
// 接手 T2 修复轮 1（评审 I-1）：Faq 是最后一个把页面边距写在 OptionalPressable 上的楼层（常见问题卡片同样要整宽，
// 外边距 9 9 0）；现有示例的回答很长所以看着是整宽，内容一短就会收缩，这里用短文案量。
describe('PromoBar/ServiceBar/QualityTraceability/Faq 卡片宽度铺满容器（fix round 1 #1；QualityTraceability 接手 T2 补，Faq 接手 T2 修复轮 1 补）', () => {
  function pageGutterPx(): number {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--space-9').trim()
    const px = Number.parseFloat(raw)
    if (!Number.isFinite(px) || px <= 0) throw new Error(`读不到设计变量 --space-9（得到 "${raw}"）`)
    return px
  }

  function pressableCardWidth(blockName: string): { width: number; expected: number } {
    const marker = document.querySelector<HTMLElement>(`[data-ddmc-block="${blockName}"]`)
    if (!marker) throw new Error(`没有找到 [data-ddmc-block="${blockName}"] 标记`)
    const card = marker.querySelector('button')
    if (!card) throw new Error(`${blockName} 绑定了 press，但没有渲染出可点击的卡片 <button>`)
    return { width: card.getBoundingClientRect().width, expected: marker.getBoundingClientRect().width - 2 * pageGutterPx() }
  }

  it('PromoBar（绑定 press、渲染成 <button>）：卡片宽度 = 容器宽度 − 2×页面边距，不随内容 shrink-wrap', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(<>{blocks.PromoBar.render({ rows: [{ title: '活动', text: '文案', coupons: [] }] }, demoBlockContext('promo-w', vi.fn()))}</>)
    const { width, expected } = pressableCardWidth('PromoBar')
    expect(Math.abs(width - expected), `实测宽度 ${width}px，期望 ${expected}px`).toBeLessThanOrEqual(0.1)
  })

  it('ServiceBar（绑定 press、渲染成 <button>）：卡片宽度 = 容器宽度 − 2×页面边距，不随内容 shrink-wrap', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(
      <>{blocks.ServiceBar.render({ deliveryLabel: '明日送达', deliveryText: '文案', qualifications: [], services: [] }, demoBlockContext('service-w', vi.fn()))}</>,
    )
    const { width, expected } = pressableCardWidth('ServiceBar')
    expect(Math.abs(width - expected), `实测宽度 ${width}px，期望 ${expected}px`).toBeLessThanOrEqual(0.1)
  })

  it('QualityTraceability（绑定 press、渲染成 <button>）：卡片宽度 = 容器宽度 − 2×页面边距，不随内容 shrink-wrap', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(<>{blocks.QualityTraceability.render({ title: '品控', steps: ['直采', '配送'] }, demoBlockContext('quality-w', vi.fn()))}</>)
    const { width, expected } = pressableCardWidth('QualityTraceability')
    expect(Math.abs(width - expected), `实测宽度 ${width}px，期望 ${expected}px`).toBeLessThanOrEqual(0.1)
  })

  it('Faq（绑定 press、渲染成 <button>）：卡片宽度 = 容器宽度 − 2×页面边距，不随内容 shrink-wrap', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(<>{blocks.Faq.render({ totalCount: 1, faq: { question: '短', answer: '短' } }, demoBlockContext('faq-w', vi.fn()))}</>)
    const { width, expected } = pressableCardWidth('Faq')
    expect(Math.abs(width - expected), `实测宽度 ${width}px，期望 ${expected}px`).toBeLessThanOrEqual(0.1)
  })
})

// 接手 T2 修复轮 1（评审 I-1）：OptionalPressable 绑定了事件就渲染成原生 <button>，浏览器默认的 text-align: center 会被卡片里的
// 文字继承（Tailwind 4 的 preflight 不重置 text-align）——Faq 的回答、SoulRecipe 的菜谱名因此居中。这三张卡的文字
// 都要靠左（品控溯源、常见问题、灵魂菜谱的菜谱名）。
// 上面的宽度用例量不出对齐，这里直接读卡片 <button> 计算后的 text-align。
describe('块级 OptionalPressable 卡片的文字靠左，不继承 <button> 默认的居中（接手 T2 修复轮 1）', () => {
  function pressableCardTextAlign(blockName: string): string {
    const card = document.querySelector<HTMLElement>(`[data-ddmc-block="${blockName}"] button`)
    if (!card) throw new Error(`${blockName} 绑定了事件，但没有渲染出可点击的卡片 <button>`)
    return getComputedStyle(card).textAlign
  }

  it('QualityTraceability 整卡（press）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(<>{blocks.QualityTraceability.render({ title: '品控', steps: ['直采', '配送'] }, demoBlockContext('quality-align', vi.fn()))}</>)
    expect(pressableCardTextAlign('QualityTraceability')).toBe('left')
  })

  it('Faq 整卡（press）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(<>{blocks.Faq.render({ totalCount: 1, faq: { question: '短', answer: '短' } }, demoBlockContext('faq-align', vi.fn()))}</>)
    expect(pressableCardTextAlign('Faq')).toBe('left')
  })

  it('SoulRecipe 菜谱卡（recipePress）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(
      <>
        {blocks.SoulRecipe.render(
          { title: '灵魂菜谱', recipes: [{ cover: '/radish.jpg', title: '白萝卜排骨汤', cookCount: 1, duration: 10, difficulty: '简单', authorName: '小叮' }] },
          demoBlockContext('soul-align', vi.fn()),
        )}
      </>,
    )
    expect(pressableCardTextAlign('SoulRecipe')).toBe('left')
  })
})

describe('PromoBar 交互', () => {
  it('点击整卡触发 emit("press")', async () => {
    const emit = vi.fn()
    const screen = await render(<>{blocks.PromoBar.render({ rows: [{ title: '活动', text: '文案', coupons: [] }] }, demoBlockContext('promo-1', emit))}</>)
    await screen.getByRole('button').click()
    expect(emit).toHaveBeenCalledWith('press')
  })
})

describe('ServiceBar 交互', () => {
  it('点击整卡触发 emit("press")', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>{blocks.ServiceBar.render({ deliveryLabel: '明日送达', deliveryText: '文案', qualifications: [], services: [] }, demoBlockContext('service-1', emit))}</>,
    )
    await screen.getByRole('button').click()
    expect(emit).toHaveBeenCalledWith('press')
  })

  // C3（final-fix-C）：资质列表原来用 `key={q}` 拿文案本身当 key，两条相同文案的资质
  // （如两份"质检报告"）会撞出重复 key。改成 `key={`${q}-${i}`}`（与紧接着的服务列表同一种写法）后，
  // 真实 DOM 渲染（这里用浏览器模式而不是 SSR：React 的重复 key 校验发生在客户端 Fiber 协调阶段，
  // `renderToStaticMarkup` 走的是纯字符串序列化，不做这层校验，测不出区别）不应该再触发 React 那条
  // "Encountered two children with the same key" 警告。
  it('重复的资质文案不触发 React 的重复 key 警告（碰撞不安全的 key 已改为 q+下标）', async () => {
    const errors: unknown[] = []
    const originalError = console.error
    console.error = (...args: unknown[]) => {
      errors.push(args)
      originalError(...args)
    }
    try {
      await render(
        <>
          {blocks.ServiceBar.render(
            { deliveryLabel: '明日送达', deliveryText: '文案', qualifications: ['质检报告', '质检报告'], services: [] },
            demoBlockContext('service-1'),
          )}
        </>,
      )
    } finally {
      console.error = originalError
    }
    expect(errors).toEqual([])
  })
})

describe('PromoActivities 交互', () => {
  it('点击「查看全部」触发 emit("viewAll")', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.PromoActivities.render(
          { activities: [{ badge: '满两件', text: '文案', gifts: [] }] },
          demoBlockContext('activities-1', emit),
        )}
      </>,
    )
    await screen.getByRole('button', { name: '查看全部' }).click()
    expect(emit).toHaveBeenCalledWith('viewAll')
  })
})

describe('CouponList 交互', () => {
  it('点击「去使用」触发 emit("use", { couponId })（接手 T8：「去使用」不再发 claim；claim 的载荷见 event-payloads.test.tsx）', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.CouponList.render(
          {
            title: '可用优惠券',
            coupons: [{ id: 'coupon-9', amount: '9', threshold: '满 99 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59' }],
          },
          demoBlockContext('coupons-1', emit),
        )}
      </>,
    )
    await screen.getByRole('button', { name: '去使用' }).click()
    expect(emit).toHaveBeenCalledWith('use', { couponId: 'coupon-9' })
  })

  it('点击「使用范围」行触发 emit("scopePress", { couponId })（fix round 1 #2）', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.CouponList.render(
          {
            title: '可用优惠券',
            coupons: [
              {
                id: 'coupon-9',
                amount: '9',
                threshold: '满 99 元使用',
                title: '优惠券名称',
                expiry: '有效期至 2026-08-31 23:59',
                scope: '限指定商品可用',
              },
            ],
          },
          demoBlockContext('coupons-1', emit),
        )}
      </>,
    )
    await screen.getByRole('button', { name: '限指定商品可用' }).click()
    expect(emit).toHaveBeenCalledWith('scopePress', { couponId: 'coupon-9' })
  })

  it('P1-R11：没有 scope 字段时不渲染使用范围行（也没有多余的可聚焦控件）', async () => {
    const emit = vi.fn()
    const screen = await render(
      <>
        {blocks.CouponList.render(
          {
            title: '可用优惠券',
            coupons: [{ id: 'coupon-1', amount: '9', threshold: '满 99 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59' }],
          },
          demoBlockContext('coupons-1', emit),
        )}
      </>,
    )
    const buttons = screen.container.querySelectorAll('button')
    // 只有「去使用」这一个按钮，没有额外的使用范围按钮
    expect(buttons.length).toBe(1)
  })
})

describe('CategoryHeader 视觉精准还原（C2）', () => {
  it('背景渐变与一级分类高度 70px', async () => {
    const screen = await render(
      <>
        {blocks.CategoryHeader.render(
          {
            searchPlaceholder: '搜索',
            categories: [{ id: '1', label: '热销' }],
            selectedId: '1',
          },
          demoBlockContext('cat-1', vi.fn()),
        )}
      </>,
    )
    const header = screen.container.querySelector('[data-ddmc-block="CategoryHeader"] > div') as HTMLElement
    expect(header.style.background).toContain('category-header-bg-gradient')
    const row = header.querySelector('.relative.flex.items-center') as HTMLElement
    expect(window.getComputedStyle(row).height).toBe('70px')
  })
})

// 接手 T9（复验收 §3 C2 第 16 行、§4 严重-2；治理项 component.profileMemberStatesWithoutSource，Q4 取 A）：原来这里断言「黑金卡不是会员绿」，
// 黑金卡没有出处，连同非会员态一起删除。改为守住「删干净了」：
// 契约没有 memberType 开关、渲染里没有黑金/非会员态文案、三个黑金设计变量不再存在。各楼层的计算样式断言在
// test/browser/profile-blocks.test.tsx。本段保持 22 行，不挪动下面各条的行号（各 rules.md 按行号引用）。
describe('ProfileHeader：无来源的会员态已删除（Q4 取 A，接手 T9）', () => {
  it('契约没有 memberType，默认示例里没有「黑金」「开通绿卡会员」文案，黑金变量不再存在', async () => {
    expect(Object.keys(blocks.ProfileHeader!.props.shape)).not.toContain('memberType')
    const variant = contracts.find((c) => c.name === 'ProfileHeader')!.variants![0]!
    const screen = await render(
      <>{blocks.ProfileHeader!.render(blocks.ProfileHeader!.props.parse(variant.props), demoBlockContext('prof-1', vi.fn()))}</>,
    )
    const text = screen.container.textContent ?? ''
    expect(text).not.toContain('黑金')
    expect(text).not.toContain('开通绿卡会员')
    expect(text).toContain('已过期')
    const style = getComputedStyle(document.documentElement)
    for (const name of ['--profile-header-black-gold-bg', '--profile-header-black-gold-text', '--profile-header-black-gold-tag-bg']) {
      expect(style.getPropertyValue(name), name).toBe('')
    }
  })
})


// 接手 T4（主会话裁定第 5 条，CONVENTIONS §7）：PrimaryTemplate 的购物车角标改为 badge（Badge 数据形状），原样交给底部 TabBar 的
// 购物车 Tab（items[].badge），数字与文字角标都能显示。
describe('PrimaryTemplate：购物车角标（badge，Badge 数据形状）显示在底部 TabBar 的购物车 Tab 上', () => {
  async function cartTabText(badge: unknown): Promise<string> {
    await page.viewport(DEVICE.width, DEVICE.height)
    const props = templates.primary!.props.parse({ activeTab: 'cart', badge })
    const screen = await render(<>{templates.primary!.render(props, {}, demoBlockContext('primary-badge'))}</>)
    const text = screen.getByRole('tab', { name: '购物车' }).element().textContent ?? ''
    await screen.unmount()
    return text
  }

  it('{ count: 5 } 显示 5；{ type: "text", text: "新" } 显示「新」；不传不显示', async () => {
    expect(await cartTabText({ count: 5 })).toContain('5')
    expect(await cartTabText({ type: 'text', text: '新' })).toContain('新')
    expect(await cartTabText(undefined)).toBe('购物车')
  })
})

// 接手 T4 修复轮 1（评审 M-3）：「清空失效商品」按钮用 z-sticky 抬到失效商品行之上（触控热区，见 cart-item-group/index.tsx），
// 但 CartItemGroup 自己不建层叠上下文时，这个 z-index 会外溢到页面骨架里：沉浸式头部（header: 'immersive'）的状态栏也是 z-sticky，
// 在 DOM 里更靠前，内容滚到顶部时按钮会画在状态栏上面。这里在楼层前面放一个绝对定位、z-sticky 的遮罩盖住按钮（模拟状态栏），
// 命中的必须是遮罩——与 ProductCard 用根节点 isolate 把加购按钮的层级关在卡片里是同一个要求（ProductCard.tsx 根节点）。
describe('CartItemGroup：「清空失效商品」的 z-sticky 关在楼层里，不盖过页面上更早出现的 z-sticky 层（接手 T4 修复轮 1）', () => {
  it('楼层前面一个盖住按钮的 z-sticky 遮罩：按钮中心命中的是遮罩，不是按钮', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const variant = contracts.find((c) => c.name === 'CartItemGroup')!.variants!.find((v) => v.name === 'with-expired')!
    const props = blocks.CartItemGroup!.props.parse(variant.props)
    const screen = await render(
      <div className="relative">
        <div data-testid="sticky-overlay" className="absolute inset-0 z-sticky" />
        {blocks.CartItemGroup!.render(props, demoBlockContext('cart-item-group-isolate'))}
      </div>,
    )
    const button = screen.getByRole('button', { name: '清空失效商品' }).element()
    const rect = button.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    expect(hit).toBe(screen.getByTestId('sticky-overlay').element())
  })
})

// 接手 T5 先做的 T4 遗留小项（复审 task-T4-rereview-1 Minor-1）：商详真实配置只给 ReviewArea 绑 headerPress/tagPress/reviewPress、
// 不绑 like（content/pages/product-detail/page.json 的 reviewArea）。这时点赞位置不是按钮（OptionalPressable 渲染成 span），
// 点它属于点评价卡片本身：恰好发一次 reviewPress，不发 like。event-payloads.test.tsx 的 CASES 都在全绑定的 demoBlockContext 下跑，覆盖不到这条分支。
describe('ReviewArea：只绑 reviewPress、不绑 like（商详真实配置）时，点点赞图标只发 reviewPress（接手 T5 / T4 复审 Minor-1）', () => {
  it('点点赞图标：reviewPress 恰好一次、载荷为评价人昵称，like 不发', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const emit = vi.fn()
    const ctx = {
      id: 'review-area-no-like',
      emit,
      handler: (event: string) => (event === 'reviewPress' ? (payload?: unknown) => emit(event, payload) : undefined),
    } as unknown as Parameters<typeof blocks.ReviewArea.render>[1]
    const variant = contracts.find((c) => c.name === 'ReviewArea')!.variants!.find((v) => v.name === 'default')!
    const screen = await render(<>{blocks.ReviewArea!.render(blocks.ReviewArea!.props.parse(variant.props), ctx)}</>)
    // 没绑 like：页面上不该有名为「点赞」的按钮
    expect(screen.container.querySelector('button[aria-label="点赞"]')).toBeNull()
    const card = screen.getByRole('button', { name: /白萝卜非常新鲜/ }).element()
    const likeIcon = card.querySelector('.hit-area-min') as HTMLElement
    expect(likeIcon).not.toBeNull()
    await page.elementLocator(likeIcon).click()
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledWith('reviewPress', { nickname: '叮咚优质买家' })
  })
})

// 接手 T5（D-6，设计负责人 2026-09-30：8 个占位浮层保留并标注、不再借 Faq 拼装）：SheetTemplate 的 placeholder 设置后，
// 面板正文只显示这段中性说明，content 插槽即使传了也不渲染。
describe('SheetTemplate：placeholder（占位说明，D-6）', () => {
  it('带 placeholder：面板里显示这段说明（<p>），不渲染 content 插槽内容', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const text = '占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）'
    await render(
      <DeviceProvider>
        {templates.sheet!.render(
          templates.sheet!.props.parse({ title: '选择配送时段', placeholder: text }),
          { content: <div data-testid="slot-content">插槽内容</div> },
          {},
        )}
      </DeviceProvider>,
    )
    const marked = document.querySelector('[data-ddmc-template="sheet"]')
    expect(marked).not.toBeNull()
    const p = [...marked!.querySelectorAll('p')].find((el) => el.textContent === text)
    expect(p, '面板里有一段 <p> 正好是占位说明').toBeDefined()
    expect(document.querySelector('[data-testid="slot-content"]'), 'content 插槽不渲染').toBeNull()
  })

  it('不带 placeholder：照常渲染 content 插槽', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    await render(
      <DeviceProvider>
        {templates.sheet!.render(templates.sheet!.props.parse({ title: '优惠明细' }), { content: <div data-testid="slot-content">插槽内容</div> }, {})}
      </DeviceProvider>,
    )
    expect(document.querySelector('[data-testid="slot-content"]')).not.toBeNull()
  })
})
