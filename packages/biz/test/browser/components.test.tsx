import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { AddToCartBar } from '../../src/add-to-cart-bar/AddToCartBar.js'
import { contracts, demos } from '../../src/index.js'
import { CouponCard } from '../../src/coupon-card/CouponCard.js'
import type { Demo } from '@ddmc-ds/ui'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('AddToCartBar 交互', () => {
  it('点击「加入购物车」触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<AddToCartBar onPress={onPress} />)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('缺货时点击不触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<AddToCartBar outOfStock onPress={onPress} />)
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '到货提醒' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('点击购物车图标触发 onCartPress', async () => {
    const onCartPress = vi.fn()
    const screen = await render(<AddToCartBar badge={{ count: 2 }} onCartPress={onCartPress} />)
    // exact：默认的子串匹配会连"加入购物车"主按钮也算作命中，需要精确匹配这个图标入口自己的无障碍名
    await screen.getByRole('button', { name: '购物车', exact: true }).click()
    expect(onCartPress).toHaveBeenCalledTimes(1)
  })

  it('Tab 到购物车图标、按 Enter 触发 onCartPress（原生 button 天生可通过 Tab 聚焦、Enter 激活，不是手写 role="button" 的 span）', async () => {
    const onCartPress = vi.fn()
    await render(<AddToCartBar onCartPress={onCartPress} />)
    // 购物车是渲染顺序里第一个可聚焦元素，从空白焦点状态 Tab 一次即可到达
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onCartPress).toHaveBeenCalledTimes(1)
  })

  it('Tab 两次到收藏图标、按 Space 触发 onFavoritePress', async () => {
    const onFavoritePress = vi.fn()
    // onCartPress 也要传：P1-R11 之后，没有回调的图标不再进 Tab 顺序（fix round 1 #2），
    // 这里特意保留购物车可交互，才能验证"收藏是第二个可聚焦元素"这个 Tab 顺序
    await render(<AddToCartBar onCartPress={() => {}} onFavoritePress={onFavoritePress} />)
    // 购物车、收藏依次是第一、第二个可聚焦元素
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard(' ')
    expect(onFavoritePress).toHaveBeenCalledTimes(1)
  })
})

describe('CouponCard', () => {
  it('无「使用范围」的卡片与带「使用范围」的卡片渲染高度一致（面额区/信息区的最小高度组件值把两者都撑到同一个楼层）', async () => {
    const base = { amount: '8', threshold: '满 55 元使用', title: '正大品牌优惠券', expiry: '有效期至 2026-08-31 23:59' }

    // 内容最少：没有 scope/note，信息区自然高度（标题 + 有效期两行）远小于 content-min-height（71px），
    // 外层也没有 scope 行，自然高度更小，全靠 panel-min-height（99px）撑到跟下面这张一样高
    const bareScreen = await render(
      <div style={{ width: 357 }}>
        <CouponCard {...base} />
      </div>,
    )
    const bareHeight = bareScreen.locator.element().getBoundingClientRect().height

    // 带一行「使用范围」：信息区自然高度 = content-min-height（71px，同样被内层最小高度撑住）+
    // 使用范围行自身高度，如果这个组件值取得准，应该正好落在 panel-min-height（99px）
    const withScopeScreen = await render(
      <div style={{ width: 357 }}>
        <CouponCard {...base} scope="限指定商品可用" />
      </div>,
    )
    const withScopeHeight = withScopeScreen.locator.element().getBoundingClientRect().height

    // 允许 1px 的次像素舍入误差（不同内容触发的字体度量/边框取整可能差 1px），
    // 但两者应该都被撑到同一个楼层，不是相差一整行内容的高度
    expect(Math.abs(withScopeHeight - bareHeight)).toBeLessThanOrEqual(1)
  })

  describe('P1-R11：「使用范围」行的可选交互', () => {
    const base = { amount: '8', threshold: '满 55 元使用', title: '正大品牌优惠券', expiry: '有效期至 2026-08-31 23:59', scope: '限指定商品可用' }

    it('没有 onScopePress 时不渲染按钮（鼠标点不出东西，也 Tab 不到）', async () => {
      const screen = await render(<CouponCard {...base} />)
      await expect.element(screen.getByRole('button')).not.toBeInTheDocument()
    })

    it('提供 onScopePress 时，Tab 聚焦、Enter 激活（原生 button 天生可达，不是手写 role="button" 的 span）', async () => {
      const onScopePress = vi.fn()
      await render(<CouponCard {...base} onScopePress={onScopePress} />)
      // 「使用范围」是唯一的可聚焦控件（button="use" 但没传 onButtonPress，去使用按钮此时不可交互）
      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      expect(onScopePress).toHaveBeenCalledTimes(1)
    })
  })
})

// Track E（final-review.md I8）：以前是一份手写的 4 项数组，新增契约容易忘记同步；`contracts`
// （`../../src/contracts.ts`，`pnpm manifest`/`check:pages` 依赖其完整性）已经是权威登记表，这里
// 直接派生。
const demoSets: Array<[string, Demo[]]> = contracts.map((c) => [c.source.split('/').at(-1)!, demos[c.name] ?? []])

/**
 * price/coupon-card 用到 DdmcSans 价格字体（阶段 1 任务 2）。`document.fonts.ready` 不够用——它只等
 * "已经在排队的加载"，不会主动帮你先跑一次布局去发现"这段文字需要这个字体"。直接对 FontFaceSet 里
 * 已注册的 DdmcSans 字重调用 `.load()`（无论这个 demo 是否用到价格字体都调用，成本很低，重复调用
 * 也是幂等的），确保断言/截图发生时 FontFaceSet 状态已经确定性地落定，不依赖布局触发的隐式加载时机。
 *
 * 已知限制（见 final-fix-A 报告"关注点"）：这一步只能保证 `document.fonts` 里的加载状态和
 * `getComputedStyle` 解析的 font-family 值确定性正确（`packages/ui/test/browser/fonts.test.tsx`
 * 就是这样验证的，结果稳定可靠）。但这个仓库这一版 Playwright + Vitest 浏览器模式的
 * `toMatchScreenshot()`（底层是 `locator.screenshot()`）截出来的像素，实测哪怕再等待更长时间
 * （包含真实墙钟延时）也没有反映出这个字体切换——同一份渲染内容在独立开的 Chromium 页面里截图能
 * 看到两种字体明显不同，但走这条测试基础设施的截图路径就是稳定复现"跟旧的后备字体截图完全一样"。
 * 已经用三种独立方法确认字体本身确实生效（FontFace.status、getComputedStyle、独立 HTML 页面里的
 * 真实截图对比），判断这是测试工具链在无头截图这条路径上的限制，不是字体接线有问题——不为了让
 * 某张基准图"看起来变了"而伪造或强行让测试变红。
 */
async function ensurePriceFontLoaded(): Promise<void> {
  await Promise.all(
    [...document.fonts].filter((f) => f.family.replace(/^['"]|['"]$/g, '') === 'DdmcSans').map((f) => f.load()),
  )
}

async function ensureImagesLoaded(): Promise<void> {
  const imgs = Array.from(document.querySelectorAll('img'))
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve()
      return new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true })
        img.addEventListener('error', () => resolve(), { once: true })
      })
    }),
  )
}

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：遍历每个契约的每一个示例，不是只截固定的
// 第一个——原来单独为 coupon-card「会员券·已膨胀」加的一条用例现在被这个循环自然覆盖，不需要再
// 单独写。Track E（final-review.md I8）：`demoSets` 现在从 `contracts` 派生，新契约自动被纳入。
describe('组件示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, demoList] of demoSets) {
    for (const demo of demoList) {
      it(`${kebabName}：${demo.name}`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        // Track E（final-review.md I7）：见 packages/ui/test/browser/components.test.tsx 同名
        // describe block 顶部注释——`lineHeight: 0` 消灭 container 与内联级 demo 根节点之间的
        // "支柱"，让截图尺寸不再受 body 是否加载过 antd-mobile 全局排版影响；不用 flex（会拉伸
        // 没有显式宽度的子节点）。
        const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
        await ensurePriceFontLoaded()
        await ensureImagesLoaded()
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
      })
    }
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。 等字体与图片的步骤与浅色相同。
describe('组件示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, demoList] of demoSets) {
    for (const demo of demoList) {
      it(`${kebabName}：${demo.name}（暗色）`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        const screen = await render(
          <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
            {demo.render()}
          </div>,
        )
        await ensurePriceFontLoaded()
        await ensureImagesLoaded()
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}-dark`)
      })
    }
  }
})

// 接手 T4：AddToCartBar 的回调按 CONVENTIONS §2 改名（onAdd→onPress、onCart→onCartPress、onFavorite→onFavoritePress、onAssistant→onAssistantPress，
// 上面「AddToCartBar 交互」一组原地改了名字），这里补上原来缺的四条：主按钮键盘、收藏点击、AI 助手点击与键盘（rules.md「组件状态」(d) 列的缺口）。
// 放在文件末尾，不挪动前面用例的行号（各 rules.md「组件状态」段按行号引用它们）。
describe('AddToCartBar 交互（接手 T4 补）', () => {
  it('Tab 到「加入购物车」、按 Enter 触发 onPress（只传 onPress 时它是唯一可聚焦的元素）', async () => {
    const onPress = vi.fn()
    await render(<AddToCartBar onPress={onPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('点击收藏图标触发 onFavoritePress', async () => {
    const onFavoritePress = vi.fn()
    const screen = await render(<AddToCartBar onFavoritePress={onFavoritePress} />)
    await screen.getByRole('button', { name: '收藏' }).click()
    expect(onFavoritePress).toHaveBeenCalledTimes(1)
  })

  it('点击「AI助手」触发 onAssistantPress', async () => {
    const onAssistantPress = vi.fn()
    const screen = await render(<AddToCartBar onAssistantPress={onAssistantPress} />)
    await screen.getByRole('button', { name: 'AI助手' }).click()
    expect(onAssistantPress).toHaveBeenCalledTimes(1)
  })

  it('Tab 到「AI助手」、按 Enter 触发 onAssistantPress（只传它时它是唯一可聚焦的元素）', async () => {
    const onAssistantPress = vi.fn()
    await render(<AddToCartBar onAssistantPress={onAssistantPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onAssistantPress).toHaveBeenCalledTimes(1)
  })
})
