// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4；主会话补充说明 .superpowers/sdd/dark-mode/D4-notes.md）：
// 逐张看暗色截图找出来、要改组件或补组件值的问题，以及重点组件对照夜间稿的计算样式断言（用例名写 Figma 夜间节点）。
// 暗黑模式用外层 <div data-theme="dark"> 显式指定（与暗色截图基准、页面根节点的写法相同）。
import tokensCss from '@ddmc-ds/tokens/tokens.css?raw'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import darkOnlyCss from '../../src/device/dark-only.css?raw'
import { Button, demos, DeviceProvider, Icon, Keyboard, LayerImg, NavBar, SelectButton, Sheet, TabBar, Tag, TintedImg } from '../../src/index.js'

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const PNG_1X1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

/** 规则头（@media 写成「条件 选择器」），只取设置了某个自定义属性的规则；引号统一成双引号（与 dark-runtime.test.tsx 同一写法） */
function headsSetting(css: string, prop: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'/g, '"')
  const heads: string[] = []
  for (const m of text.matchAll(/(@media[^{]+)\{\s*([^{}]+?)\s*\{([^{}]*)\}\s*\}|([^{}@]+?)\s*\{([^{}]*)\}/g)) {
    const [head, body] = m[1] ? [`${m[1].trim()} ${m[2]!.trim()}`, m[3]!] : [m[4]!.trim(), m[5]!]
    if (new RegExp(`${prop}\\s*:`).test(body)) heads.push(head)
  }
  return heads
}

describe('主题根节点重新取正文文字色（暗色截图里不带颜色类的图标、文字停在浅色模式的深色字）', () => {
  it('写 data-theme="dark" 的元素里，继承来的文字色是夜间的主要文字色 #F9F9F9；嵌套 data-theme="light" 回到 #1A1A1A；不写主题仍继承 body', async () => {
    const screen = await render(
      <>
        <div data-theme="dark"><span data-testid="dark">字</span><div data-theme="light"><span data-testid="nested-light">字</span></div></div>
        <span data-testid="none">字</span>
      </>,
    )
    const color = (id: string) => getComputedStyle(screen.container.querySelector(`[data-testid="${id}"]`)!).color
    expect(color('dark')).toBe(rgb('#F9F9F9'))
    expect(color('nested-light')).toBe(rgb('#1A1A1A'))
    expect(color('none')).toBe(getComputedStyle(document.body).color)
  })

  it('不带颜色类的 Icon（currentColor）在暗黑模式下跟着变成 #F9F9F9', async () => {
    const screen = await render(<div data-theme="dark"><Icon name="like" /></div>)
    expect(getComputedStyle(screen.container.querySelector('svg [stroke]')!).stroke).toBe(rgb('#F9F9F9'))
  })
})

describe('切图图标的夜间着色（TintedImg、LayerImg 的 tint）：浅色原样画切图，暗黑模式换成同形状、颜色取设计变量的单色图层', () => {
  it('只在浅色下显示的开关 --ddmc-light-only-display 与 --ddmc-dark-only-display 是同一组主题选择器（双向）', () => {
    expect(headsSetting(darkOnlyCss, '--ddmc-light-only-display').sort()).toEqual(headsSetting(darkOnlyCss, '--ddmc-dark-only-display').sort())
    const tokenHeads = headsSetting(tokensCss, '--color-bg-page').filter((h) => h !== ':root')
    expect([...new Set(tokenHeads)].sort()).toEqual(headsSetting(darkOnlyCss, '--ddmc-light-only-display').sort())
    expect(darkOnlyCss.replace(/\s+/g, ' ')).toContain('.ddmc-light-only { display: var(--ddmc-light-only-display, block); }')
  })

  it('TintedImg：浅色显示 <img>、单色图层不渲染；暗黑模式隐藏 <img>、单色图层显示（背景色取 tint，切图当遮罩）；就近的 data-theme 说了算', async () => {
    const screen = await render(
      <>
        <div data-theme="light" data-testid="light"><TintedImg src={PNG_1X1} tint="var(--color-icon-primary)" className="block" style={{ width: '16px', height: '16px' }} /></div>
        <div data-theme="dark" data-testid="dark"><TintedImg src={PNG_1X1} tint="var(--color-icon-primary)" className="block" style={{ width: '16px', height: '16px' }} /></div>
        <div data-theme="dark"><div data-theme="light" data-testid="nested"><TintedImg src={PNG_1X1} tint="var(--color-icon-primary)" className="block" style={{ width: '16px', height: '16px' }} /></div></div>
      </>,
    )
    const parts = (id: string) => {
      const root = screen.container.querySelector(`[data-testid="${id}"]`)!
      return { img: getComputedStyle(root.querySelector('img')!), tint: getComputedStyle(root.querySelector('[data-part="tinted-img"]')!) }
    }
    expect(parts('light').img.display).toBe('block')
    expect(parts('light').tint.display).toBe('none')
    expect(parts('nested').img.display).toBe('block')
    expect(parts('nested').tint.display).toBe('none')
    const dark = parts('dark')
    expect(dark.img.display).toBe('none')
    expect(dark.tint.display).toBe('block')
    expect(dark.tint.backgroundColor).toBe(rgb('#F9F9F9'))
    expect(dark.tint.maskImage).toContain(PNG_1X1)
    expect([dark.tint.width, dark.tint.height]).toEqual(['16px', '16px'])
  })

  it('LayerImg 传 tint：同一个绝对定位的层里放切图与单色图层；不传 tint 时与原来一样只有切图', async () => {
    const screen = await render(
      <div data-theme="dark" className="relative" style={{ width: '30px', height: '30px' }}>
        <LayerImg src={PNG_1X1} inset="10%" tint="var(--color-icon-primary)" />
        <LayerImg src={PNG_1X1} inset="20%" />
      </div>,
    )
    const [tinted, plain] = [...screen.container.querySelectorAll<HTMLElement>('[data-theme="dark"] > div')]
    expect(getComputedStyle(tinted!.querySelector('img')!).display).toBe('none')
    expect(getComputedStyle(tinted!.querySelector('[data-part="tinted-img"]')!).backgroundColor).toBe(rgb('#F9F9F9'))
    expect(plain!.querySelector('[data-part="tinted-img"]')).toBeNull()
    expect(getComputedStyle(plain!.querySelector('img')!).display).toBe('block')
  })
})

describe('底部导航 TabBar（Figma J8ggVhfJYKHceGctw21hOo 2102:33436 分类页夜间帧的底部导航）', () => {
  const ASSET_ITEMS = [
    { key: 'home', label: '首页', iconAsset: 'home' as const },
    { key: 'category', label: '分类', iconAsset: 'category' as const },
    { key: 'cart', label: '购物车', iconAsset: 'cart' as const },
    { key: 'mine', label: '我的', iconAsset: 'mine' as const },
  ]
  async function renderTabBar(theme: 'light' | 'dark') {
    const screen = await render(<div data-theme={theme}><TabBar items={ASSET_ITEMS} defaultValue="category" onChange={() => {}} /></div>)
    const tabs = [...screen.container.querySelectorAll<HTMLElement>('[role="tab"]')]
    return { screen, tabs, bar: screen.container.querySelector<HTMLElement>('[data-ddmc-component="TabBar"]')! }
  }

  // 上边线：设计负责人 2026-10-14 决定分割线取 #515151（主会话裁定：包括底部导航上边线）；夜间稿 2102:33437 画的是 #2D2D2D，组件值 tab-bar.top-border 记反向证据
  it('2102:33437 底板：夜间是卡片底 #1F1F1F（浅色仍是页面底 #F5F5F5）；上边线是分割线，夜间 #515151（夜间稿是 #2D2D2D，按设计负责人 2026-10-14 的决定不照它取），浅色仍是 #E6E6E6', async () => {
    const dark = await renderTabBar('dark')
    expect(getComputedStyle(dark.bar).backgroundColor).toBe(rgb('#1F1F1F'))
    expect(getComputedStyle(dark.bar).borderTopColor).toBe(rgb('#515151'))
    await dark.screen.unmount()
    const light = await renderTabBar('light')
    expect(getComputedStyle(light.bar).backgroundColor).toBe(rgb('#F5F5F5'))
    expect(getComputedStyle(light.bar).borderTopColor).toBe(rgb('#E6E6E6'))
  })

  it('2102:33440、2102:33450、2102:33451 未选中的切图图标：夜间换成 #F9F9F9 的单色图层（切图隐藏）；浅色仍画原切图', async () => {
    const dark = await renderTabBar('dark')
    for (const tab of [dark.tabs[0]!, dark.tabs[2]!, dark.tabs[3]!]) {
      const layer = visibleIconLayer(tab)
      const tints = [...layer.querySelectorAll<HTMLElement>('[data-part="tinted-img"]')]
      expect(tints.length, tab.textContent!).toBe(1)
      expect(getComputedStyle(tints[0]!).display).toBe('block')
      expect(getComputedStyle(tints[0]!).backgroundColor).toBe(rgb('#F9F9F9'))
      for (const img of layer.querySelectorAll('img')) expect(getComputedStyle(img).display, tab.textContent!).toBe('none')
    }
    await dark.screen.unmount()
    const light = await renderTabBar('light')
    for (const tab of light.tabs) {
      const layer = visibleIconLayer(tab)
      for (const t of layer.querySelectorAll('[data-part="tinted-img"]')) expect(getComputedStyle(t).display).toBe('none')
      for (const img of layer.querySelectorAll('img')) expect(getComputedStyle(img).display).toBe('block')
    }
  })

  it('2102:33444 选中的分类：绿色渐变块不变（仍是原切图），线条换成 #F9F9F9；文字未选中 #999999（2102:33441）、选中 #00B740（2102:33445）', async () => {
    const dark = await renderTabBar('dark')
    const selected = dark.tabs[1]!
    const layer = visibleIconLayer(selected)
    const imgs = [...layer.querySelectorAll('img')]
    const shown = imgs.filter((i) => getComputedStyle(i).display !== 'none')
    expect(shown, '渐变块').toHaveLength(1)
    const tints = [...layer.querySelectorAll<HTMLElement>('[data-part="tinted-img"]')]
    expect(tints).toHaveLength(1)
    expect(getComputedStyle(tints[0]!).backgroundColor).toBe(rgb('#F9F9F9'))
    const label = (tab: HTMLElement) => getComputedStyle(tab.querySelector('span.type-standard-11')!).color
    expect(label(selected)).toBe(rgb('#00B740'))
    expect(label(dark.tabs[0]!)).toBe(rgb('#999999'))
  })
})

describe('键盘 Keyboard（Figma J8ggVhfJYKHceGctw21hOo 895:38585 提单页夜间屏里的数字键盘：整套浅色系统键盘）', () => {
  it('夜间：字母键底是白色 #FFFFFF（不再跟着卡片底变深），按键字仍是黑色 #000000，键盘底不变', async () => {
    const screen = await render(<div data-theme="dark"><Keyboard mode="lower" /></div>)
    const keyboard = screen.container.querySelector<HTMLElement>('[data-ddmc-component="Keyboard"]')!
    // 第一行第一个键是字母键 q
    const key = keyboard.querySelector<HTMLElement>(':scope > div[aria-hidden] > div > span')!
    expect(key.textContent).toBe('q')
    expect(getComputedStyle(key).backgroundColor).toBe(rgb('#FFFFFF'))
    expect(getComputedStyle(key.querySelector('span')!).color).toBe(rgb('#000000'))
    expect(getComputedStyle(keyboard).backgroundColor).toBe('rgba(209, 213, 219, 0.9)')
  })
})

describe('单选按钮 SelectButton 绿卡类型（夜间稿没有，推不出：先取色板对比里最接近的一行）', () => {
  it('未选中的浅金底夜间取 #8A650F 40%（色板对比「yellow-opacity02」的夜间值），不再是浅色块', async () => {
    const screen = await render(
      <div data-theme="dark">
        <SelectButton type="green-card" aria-label="会员专享配送时段" options={[{ value: 'a', label: '选项一' }, { value: 'b', label: '选项二' }]} value="a" onChange={() => {}} />
      </div>,
    )
    const unselected = screen.container.querySelector<HTMLElement>('[role="radio"][aria-checked="false"] span.rounded-full')!
    expect(getComputedStyle(unselected).backgroundColor).toBe('rgba(138, 101, 15, 0.4)')
  })
})

describe('勾选按钮 checkbox（Figma J8ggVhfJYKHceGctw21hOo「我的-收藏」配色说明：7256:27830 未选中、7256:28062 未选中带填充、7256:27949 不可选的夜间实例）', () => {
  const OPTIONS = [
    { value: 'a', label: '选中' },
    { value: 'b', label: '未选中' },
    { value: 'c', label: '不可选', disabled: true },
  ]
  async function circles(theme: 'light' | 'dark') {
    const screen = await render(<div data-theme={theme}><SelectButton aria-label="勾选" options={OPTIONS} value="a" onChange={() => {}} /></div>)
    const radios = [...screen.container.querySelectorAll<HTMLElement>('[role="radio"]')]
    const circle = (i: number) => getComputedStyle(radios[i]!.querySelector('span.rounded-full')!)
    return { screen, selectedRadio: radios[0]!, unselected: circle(1), disabled: circle(2) }
  }

  it('7256:27926、7256:28098 规则「checkbox-描边色替换为3号色#999999」「checkbox-填充色反色」：未选中描边 #999999、填充 #1F1F1F（7256:28062 夜间实例同值）', async () => {
    const { unselected } = await circles('dark')
    expect(unselected.borderTopColor).toBe(rgb('#999999'))
    expect(unselected.backgroundColor).toBe(rgb('#1F1F1F'))
  })

  it('7256:28007 规则「checkbox-填充色替换为6号色#2D2D2D、描边色替换为4号色#5C5C5C」：不可选填充 #2D2D2D、描边 #5C5C5C（7256:27949 夜间实例同值）', async () => {
    const { disabled } = await circles('dark')
    expect(disabled.backgroundColor).toBe(rgb('#2D2D2D'))
    expect(disabled.borderTopColor).toBe(rgb('#5C5C5C'))
  })

  it('7256:27825 选中：品牌绿 #00B740 不变；浅色三种状态的取值不变（#CCCCCC 描边、#F4F4F5/#EAEAEB 不可选）', async () => {
    const dark = await circles('dark')
    const selectedSpan = dark.selectedRadio.querySelector('span.rounded-full')
    if (selectedSpan) {
      expect(getComputedStyle(selectedSpan).backgroundColor).toBe(rgb('#00B740'))
    } else {
      const img = dark.selectedRadio.querySelector<HTMLImageElement>('img')!
      await expect.poll(() => img.complete && img.naturalWidth > 0).toBe(true)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 24
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      expect(`rgb(${ctx.getImageData(6, 12, 1, 1).data.slice(0, 3).join(', ')})`).toBe(rgb('#00B740'))
    }
    await dark.screen.unmount()
    const light = await circles('light')
    expect(light.unselected.borderTopColor).toBe(rgb('#CCCCCC'))
    expect(light.disabled.backgroundColor).toBe(rgb('#F4F4F5'))
    expect(light.disabled.borderTopColor).toBe(rgb('#EAEAEB'))
  })
})

// 设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151（依据业务页走查标注 Figma J8ggVhfJYKHceGctw21hOo 5834:23918「这5个弹窗分割线统一改为5号色（即515151）」、
// 5834:21145「分割线统一改为5号色（即515151）」）。弹窗按钮行的分割线用语义 描边·浅，气泡菜单的分隔线是组件值 menu.divider（夜间引用 描边·浅）。
// 主会话裁定：「分割线」是全部分割线——原来用描边·默认（#E6E6E6）画的单元格、页签、分段筛选的下沿线改用 描边·分割线 color.border.divider（浅色同值，夜间 #515151），
// 底部导航上边线见上面底部导航的用例；描边·默认只管外框描边，夜间仍按对照表取 #2D2D2D
describe('分割线（设计负责人 2026-10-14 决定取 5 号色 #515151，依据 Figma J8ggVhfJYKHceGctw21hOo 5834:23918、5834:21145 走查标注）', () => {
  it('弹窗按钮行的分割线夜间 #515151，浅色仍是 #F5F5F5', async () => {
    const confirm = demos.Dialog!.find((d) => d.name === 'confirm')!
    for (const [theme, color] of [['dark', '#515151'], ['light', '#F5F5F5']] as const) {
      const screen = await render(<div data-theme={theme}>{confirm.render()}</div>)
      const lines = [...screen.container.querySelectorAll<HTMLElement>('.border-subtle')]
      expect(lines.length, theme).toBeGreaterThan(0)
      for (const l of lines) expect(getComputedStyle(l).borderTopColor, theme).toBe(rgb(color))
      await screen.unmount()
    }
  })

  it('单元格的行分割线、页签的下沿线、分段筛选的下沿线（原来用描边·默认）夜间 #515151，浅色仍是 #E6E6E6', async () => {
    const cases: [contract: string, name: string, pick: (root: HTMLElement) => HTMLElement, side: 'borderBottomColor'][] = [
      ['Cell', 'default', (root) => root.querySelector<HTMLElement>('.border-b')!, 'borderBottomColor'],
      ['Tabs', 'two-column', (root) => root.querySelector<HTMLElement>('[role="tablist"]')!, 'borderBottomColor'],
      ['SegmentedFilter', 'default', (root) => root.querySelector<HTMLElement>('[data-ddmc-component="SegmentedFilter"]')!, 'borderBottomColor'],
    ]
    for (const [contract, name, pick, side] of cases) {
      const d = demos[contract]!.find((x) => x.name === name)!
      for (const [theme, color] of [['dark', '#515151'], ['light', '#E6E6E6']] as const) {
        const screen = await render(<div data-theme={theme}>{d.render()}</div>)
        expect(getComputedStyle(pick(screen.container))[side], `${contract} ${theme}`).toBe(rgb(color))
        await screen.unmount()
      }
    }
  })

  it('气泡菜单的分隔线夜间 #515151，浅色仍是 20% 白', async () => {
    const menu = demos.Menu![0]!
    for (const [theme, color] of [['dark', rgb('#515151')], ['light', 'rgba(255, 255, 255, 0.2)']] as const) {
      const screen = await render(<div data-theme={theme}>{menu.render()}</div>)
      const lines = [...document.querySelectorAll<HTMLElement>('.border-t')].filter((el) => el.closest(`[data-theme="${theme}"]`))
      expect(lines.length, theme).toBeGreaterThan(0)
      for (const l of lines) expect(getComputedStyle(l).borderTopColor, theme).toBe(color)
      await screen.unmount()
    }
  })
})

describe('标签 Tag（Figma J8ggVhfJYKHceGctw21hOo「我的-收藏」夜间帧：7256:27743 商卡营销标签、7256:27740 筛选标签；规则 7256:27809「标签-填充色替换为6号色#2D2D2D」）', () => {
  async function tags(theme: 'light' | 'dark') {
    const screen = await render(
      <div data-theme={theme}>
        <Tag color="green">自营</Tag>
        <Tag color="red">缺货</Tag>
        <Tag color="neutral">产地</Tag>
      </div>,
    )
    const [green, red, neutral] = [...screen.container.querySelectorAll<HTMLElement>('[data-ddmc-component="Tag"]')].map((t) => getComputedStyle(t))
    return { screen, green: green!, red: red!, neutral: neutral! }
  }

  it('7256:27743 绿色、红色营销标签：底按对照表 #16301F、#352020，字是彩色不变 #00B740、#FF3133', async () => {
    const { green, red } = await tags('dark')
    expect(green.backgroundColor).toBe(rgb('#16301F'))
    expect(green.color).toBe(rgb('#00B740'))
    expect(red.backgroundColor).toBe(rgb('#352020'))
    expect(red.color).toBe(rgb('#FF3133'))
  })

  it('7256:27809 灰色标签的填充夜间换 6 号色 #2D2D2D（夜间筛选标签 7256:27740 同值，白天 #F5F5F5），字 #F9F9F9；浅色仍是 #F5F5F5', async () => {
    const dark = await tags('dark')
    expect(dark.neutral.backgroundColor).toBe(rgb('#2D2D2D'))
    expect(dark.neutral.color).toBe(rgb('#F9F9F9'))
    await dark.screen.unmount()
    const light = await tags('light')
    expect(light.neutral.backgroundColor).toBe(rgb('#F5F5F5'))
  })
})

describe('按钮 Button（规则「按钮填充色不变」；购物车夜间帧 505:29216 的去结算按钮仍是白天的渐变）', () => {
  async function pair(name: string) {
    const d = demos.Button!.find((x) => x.name === name)!
    const dark = await render(<div data-theme="dark">{d.render()}</div>)
    const darkStyle = getComputedStyle(dark.container.querySelector('button')!)
    const darkLabel = getComputedStyle(dark.container.querySelector('button span')!).color
    const darkImage = darkStyle.backgroundImage
    const darkShadow = darkStyle.boxShadow
    await dark.unmount()
    const light = await render(<div data-theme="light">{d.render()}</div>)
    const lightStyle = getComputedStyle(light.container.querySelector('button')!)
    const result = { darkImage, darkShadow, darkLabel, lightImage: lightStyle.backgroundImage, lightShadow: lightStyle.boxShadow }
    await light.unmount()
    return result
  }

  it('主按钮：绿色渐变底夜间与白天相同，字 #FFFFFF', async () => {
    const p = await pair('primary-large')
    expect(p.darkImage).toBe(p.lightImage)
    expect(p.darkImage).toContain('linear-gradient')
    expect(p.darkLabel).toBe(rgb('#FFFFFF'))
  })

  it('次按钮：品牌绿描边与字夜间不变（#00B740）', async () => {
    const p = await pair('secondary-large')
    expect(p.darkShadow).toBe(p.lightShadow)
    expect(p.darkShadow).toContain(rgb('#00B740'))
    expect(p.darkLabel).toBe(rgb('#00B740'))
  })
})

describe('标题栏 NavBar（Figma J8ggVhfJYKHceGctw21hOo 4755:14943 我的优惠券夜间帧的 Top Navigation）', () => {
  it('4755:14943 底 #1F1F1F（白天 #FFFFFF）、标题 #F9F9F9、返回箭头 #F9F9F9', async () => {
    const screen = await render(<div data-theme="dark"><NavBar title="我的优惠券" onBack={() => {}} /></div>)
    const bar = screen.container.querySelector<HTMLElement>('[data-ddmc-component="NavBar"]')!
    const surface = [bar, ...bar.querySelectorAll<HTMLElement>('*')].find((el) => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)')!
    expect(getComputedStyle(surface).backgroundColor).toBe(rgb('#1F1F1F'))
    expect(getComputedStyle(screen.getByText('我的优惠券').element()).color).toBe(rgb('#F9F9F9'))
    const back = screen.getByRole('button', { name: '返回' }).element()
    expect(getComputedStyle(back.querySelector('svg [stroke], svg [fill]:not([fill="none"])')!).getPropertyValue(back.querySelector('svg [stroke]') ? 'stroke' : 'fill')).toBe(rgb('#F9F9F9'))
  })
})

describe('半屏面板 Sheet（Figma J8ggVhfJYKHceGctw21hOo 2102:33254 分类页打开底部弹框的夜间帧）', () => {
  it('2102:33463 标题 #F9F9F9、次要文字 #999999；面板底 #1F1F1F；遮罩按设计负责人 2026-10-16 确认统一黑色 60%（夜间稿 2102:33453 面板底 #2D2D2D）', async () => {
    const screen = await render(
      <div data-theme="dark">
        <DeviceProvider>
          <Sheet visible title="购买数量" onClose={() => {}}>
            <span className="type-standard-12 text-secondary">次要文字</span>
          </Sheet>
        </DeviceProvider>
      </div>,
    )
    const body = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>('.ddmc-sheet-body')
      if (!el) throw new Error('面板还没渲染出来')
      return el
    })
    expect(getComputedStyle(screen.getByText('购买数量').element()).color).toBe(rgb('#F9F9F9'))
    expect(getComputedStyle(screen.getByText('次要文字').element()).color).toBe(rgb('#999999'))
    expect(getComputedStyle(body).backgroundColor).toBe(rgb('#1F1F1F'))
    expect(getComputedStyle(document.querySelector('.ddmc-sheet .adm-mask')!).backgroundColor).toBe('rgba(0, 0, 0, 0.6)')
  })
})

// D4 评审修复轮（.superpowers/sdd/dark-mode/review-D4.md）
const luminance = (rgbText: string) => {
  const [r, g, b] = rgbText.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

/** 精确复刻图标（iconAsset）现在是「选中/未选中两套图层同时挂载」（切换动画用，见 tab-bar-icon-swap.css）：
 * 视觉上只显示 data-state 对应的那一套，另一套只是 opacity 0。暗色断言只看当前显示的那一层，避免把
 * 隐藏层里的 img / 单色图层也算进来（隐藏层的 img 在 Light-only 开关下 display 是 block）。 */
const visibleIconLayer = (tab: HTMLElement): HTMLElement => {
  const swap = tab.querySelector<HTMLElement>('.tab-bar-icon-swap')
  if (!swap) throw new Error('tab 里没有精确复刻图标容器 .tab-bar-icon-swap')
  const state = swap.dataset.state ?? 'default'
  return tab.querySelector<HTMLElement>(`.tab-bar-icon-swap__layer[data-layer="${state}"]`)!
}

describe('底部导航每个切图图标夜间都看得见（评审 I1：6-tab 示例里的「榜单」）', () => {
  it('Figma J8ggVhfJYKHceGctw21hOo 2102:33436；6-tab 示例夜间，每个未选中 tab 的切图都换成单色图层（原切图不显示），与底部导航底的对比不低于 3:1', async () => {
    const d = demos.TabBar!.find((x) => x.name === 'six-tab')!
    const screen = await render(<div data-theme="dark">{d.render()}</div>)
    const bar = screen.container.querySelector<HTMLElement>('[data-ddmc-component="TabBar"]')!
    const barBg = getComputedStyle(bar).backgroundColor
    const unselected = [...bar.querySelectorAll<HTMLElement>('[role="tab"][aria-selected="false"]')]
    expect(unselected.map((t) => t.textContent)).toEqual(['首页', '分类', '榜单', '购物车', '我的'])
    for (const tab of unselected) {
      const layer = visibleIconLayer(tab)
      const shown = [...layer.querySelectorAll('img')].filter((i) => getComputedStyle(i).display !== 'none')
      expect(shown, `${tab.textContent} 夜间还显示原切图`).toHaveLength(0)
      const tints = [...layer.querySelectorAll<HTMLElement>('[data-part="tinted-img"]')].filter((t) => getComputedStyle(t).display !== 'none')
      expect(tints.length, `${tab.textContent} 没有单色图层`).toBeGreaterThan(0)
      for (const t of tints) expect(contrast(getComputedStyle(t).backgroundColor, barBg), tab.textContent!).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('TintedImg 有意义的 alt 夜间不丢（评审 Minor 5）', () => {
  it('传了 alt：浅色由 <img> 朗读；夜间 <img> 隐藏，单色图层带 role="img" 与同样的 aria-label；alt 为空时单色图层仍是 aria-hidden', async () => {
    const screen = await render(
      <>
        <div data-theme="dark" data-testid="dark"><TintedImg src={PNG_1X1} tint="var(--color-icon-primary)" alt="设置" className="block" style={{ width: '16px', height: '16px' }} /></div>
        <div data-theme="dark" data-testid="decor"><TintedImg src={PNG_1X1} tint="var(--color-icon-primary)" alt="" className="block" style={{ width: '16px', height: '16px' }} /></div>
      </>,
    )
    const dark = screen.container.querySelector('[data-testid="dark"] [data-part="tinted-img"]')!
    expect(dark.getAttribute('role')).toBe('img')
    expect(dark.getAttribute('aria-label')).toBe('设置')
    expect(dark.hasAttribute('aria-hidden')).toBe(false)
    expect(screen.container.querySelector('[data-testid="dark"] img')!.getAttribute('alt')).toBe('设置')
    const decor = screen.container.querySelector('[data-testid="decor"] [data-part="tinted-img"]')!
    expect(decor.getAttribute('aria-hidden')).toBe('true')
    expect(decor.hasAttribute('role')).toBe(false)
  })
})

describe('示例的衬底（评审 Minor 4）', () => {
  it('HomeIndicator 的 light 两个示例表示「浅色页面上的黑横条」：夜间衬底仍是浅色 #F5F5F5、横条仍是黑色', async () => {
    for (const name of ['light', 'light-on-light-bg']) {
      const d = demos.HomeIndicator!.find((x) => x.name === name)!
      const screen = await render(<div data-theme="dark">{d.render()}</div>)
      const backdrop = screen.container.querySelector<HTMLElement>('[data-theme="dark"] > div')!
      expect(getComputedStyle(backdrop).backgroundColor, name).toBe(rgb('#F5F5F5'))
      expect(getComputedStyle(screen.container.querySelector('[data-ddmc-component="HomeIndicator"] > div')!).backgroundColor, name).toBe(rgb('#000000'))
      await screen.unmount()
    }
  })

  // 组件暗黑模式整体评审 Minor 8：rules.md 把「不传 mode、跟随页面主题」列为普通页面的默认用法，原来 4 个示例都显式传了 mode，
  // 文档站组件页与截图基准都展示不到推荐用法。补一个不传 mode 的示例（放在数组末尾，不改变已有示例的下标）
  it('HomeIndicator 有一个不传 mode 的示例（推荐的默认用法）：衬底是页面底，浅色黑条、暗黑模式白条', async () => {
    const d = demos.HomeIndicator!.find((x) => x.name === 'follow-theme')
    expect(d, '缺 follow-theme 示例').toBeDefined()
    expect(demos.HomeIndicator!.at(-1)!.name, '放在数组末尾').toBe('follow-theme')
    for (const [theme, page, bar] of [['light', '#F5F5F5', '#000000'], ['dark', '#0C0C0C', '#FFFFFF']] as const) {
      const screen = await render(<div data-theme={theme}>{d!.render()}</div>)
      const backdrop = screen.container.querySelector<HTMLElement>(`[data-theme="${theme}"] > div`)!
      expect(backdrop.hasAttribute('data-theme'), '衬底不写 data-theme，跟着外层的主题').toBe(false)
      expect(getComputedStyle(backdrop).backgroundColor, theme).toBe(rgb(page))
      expect(getComputedStyle(screen.container.querySelector('[data-ddmc-component="HomeIndicator"] > div')!).backgroundColor, theme).toBe(rgb(bar))
      await screen.unmount()
    }
  })

  it('Squircle 的 with-content 示例：占位块与它外面的底两种模式都分得开（夜间不与页面底同色消失）', async () => {
    const d = demos.Squircle!.find((x) => x.name === 'with-content')!
    for (const theme of ['dark', 'light'] as const) {
      const screen = await render(<div data-theme={theme} className="bg-page">{d.render()}</div>)
      const block = screen.container.querySelector<HTMLElement>('[data-ddmc-component="Squircle"]')!
      let parent = block.parentElement!
      while (getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement!
      expect(getComputedStyle(block).backgroundColor, theme).not.toBe(getComputedStyle(parent).backgroundColor)
      await screen.unmount()
    }
  })
})

