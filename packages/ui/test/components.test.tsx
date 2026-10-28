import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { componentMarkers } from '../src/contract/index.js'
import { Button } from '../src/button/Button.js'
import { buttonContract } from '../src/button/button.contract.js'
import { Cell } from '../src/cell/Cell.js'
import { cellContract } from '../src/cell/cell.contract.js'
import { HomeIndicator } from '../src/home-indicator/HomeIndicator.js'
import { homeIndicatorContract } from '../src/home-indicator/home-indicator.contract.js'
import { Icon } from '../src/icon/Icon.js'
import { NavBar } from '../src/nav-bar/NavBar.js'
import { navBarContract } from '../src/nav-bar/nav-bar.contract.js'
import { OptionalPressable, Pressable } from '../src/pressable/Pressable.js'
import { pressableContract } from '../src/pressable/pressable.contract.js'
import { StatusBar } from '../src/status-bar/StatusBar.js'
import { statusBarContract } from '../src/status-bar/status-bar.contract.js'
import { Tag } from '../src/tag/Tag.js'
import { tagContract } from '../src/tag/tag.contract.js'
import { TitleTag } from '../src/title-tag/TitleTag.js'
import { titleTagContract } from '../src/title-tag/title-tag.contract.js'
import type { TitleTagType } from '../src/title-tag/TitleTag.js'

function expectMarkers(html: string, contract: { name: string; version: string }): void {
  expect(html).toContain(`data-ddmc-component="${contract.name}"`)
  expect(html).toContain(`data-ddmc-version="${contract.version}"`)
}

describe('Button', () => {
  it('提供 onPress 时渲染原生 button、文案、观测标记', () => {
    const html = renderToStaticMarkup(<Button onPress={() => {}}>去结算</Button>)
    expect(html).toContain('<button')
    expect(html).toContain('去结算')
    expectMarkers(html, buttonContract)
  })

  it('disabled 时原生 disabled 属性存在（即使没有 onPress，disabled 也始终渲染原生 button，不降级成不可交互元素）', () => {
    const html = renderToStaticMarkup(<Button disabled>去结算</Button>)
    expect(html).toContain('<button')
    expect(html).toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
  })

  it('提供 onPress 且不 disabled 时不带 disabled 属性', () => {
    const html = renderToStaticMarkup(<Button onPress={() => {}}>去结算</Button>)
    expect(html).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('纯图标按钮（无文案子节点）传 aria-label 时渲染该属性，供屏幕阅读器朗读', () => {
    const html = renderToStaticMarkup(<Button aria-label="分享" onPress={() => {}} iconLeft={<Icon name="Share" />} />)
    expect(html).toContain('aria-label="分享"')
  })

  describe('P1-R11(a)：没有 onPress 且非 disabled 时不是一个"看起来能点、其实是空操作"的按钮', () => {
    it('渲染不可交互的元素：没有 button 标签、没有 role="button"，内容（含观测标记）照常渲染，布局不塌陷', () => {
      const html = renderToStaticMarkup(<Button>去结算</Button>)
      expect(html).not.toContain('<button')
      expect(html).not.toContain('role="button"')
      expect(html).toContain('去结算')
      expectMarkers(html, buttonContract)
    })

    it('视觉类名与样式和提供 onPress 时完全一致（这是截图基准保持不变的原因：外壳标签换了，class/style 没变）', () => {
      const withPress = renderToStaticMarkup(
        <Button variant="secondary" size="medium" onPress={() => {}}>
          取消
        </Button>,
      )
      const withoutPress = renderToStaticMarkup(
        <Button variant="secondary" size="medium">
          取消
        </Button>,
      )
      const classOf = (html: string) => /\sclass="([^"]*)"/.exec(html)?.[1]
      const styleOf = (html: string) => /\sstyle="([^"]*)"/.exec(html)?.[1]
      expect(classOf(withoutPress)).toBe(classOf(withPress))
      expect(classOf(withoutPress)).toBeTruthy()
      expect(styleOf(withoutPress)).toBe(styleOf(withPress))
    })

    it('纯图标按钮没有 onPress 时，aria-label 不会渲染到不可交互元素上（span 没有控件语义，不需要无障碍名称，与 OptionalPressable 的约定一致）', () => {
      const html = renderToStaticMarkup(<Button aria-label="分享" iconLeft={<Icon name="Share" />} />)
      expect(html).not.toContain('<button')
      expect(html).not.toContain('aria-label')
    })
  })
})

describe('Pressable', () => {
  it('渲染原生 button、观测标记、aria-label', () => {
    const html = renderToStaticMarkup(
      <Pressable aria-label="购物车">
        <span>icon</span>
      </Pressable>,
    )
    expect(html).toContain('<button')
    expect(html).toContain('type="button"')
    expect(html).toContain('aria-label="购物车"')
    expectMarkers(html, pressableContract)
  })

  it('disabled 时原生 disabled 属性存在', () => {
    const html = renderToStaticMarkup(<Pressable disabled>文字</Pressable>)
    expect(html).toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
  })

  it('不传 aria-label 时不渲染该属性（纯文字内容场景）', () => {
    const html = renderToStaticMarkup(<Pressable>去看看</Pressable>)
    expect(html).not.toContain('aria-label')
  })

  it('调用方通过 componentMarkers 传入自己的观测标记时覆盖 Pressable 自己的默认值（其他组件把 Pressable 当根元素用时靠这个保留自己的标记，见 Cell）', () => {
    const callerMarkers = componentMarkers({ name: 'Cell', version: '2.0.0' })
    const html = renderToStaticMarkup(<Pressable {...callerMarkers}>去看看</Pressable>)
    expect(html).toContain('data-ddmc-component="Cell"')
    expect(html).toContain('data-ddmc-version="2.0.0"')
    expect(html).not.toContain('data-ddmc-component="Pressable"')
  })
})

describe('OptionalPressable（P1-R11：不允许出现看起来能点、其实是空操作的可聚焦控件）', () => {
  it('onPress 存在时渲染真正的 Pressable（原生 button）', () => {
    const html = renderToStaticMarkup(
      <OptionalPressable aria-label="购物车" onPress={() => {}} className="flex">
        <span>icon</span>
      </OptionalPressable>,
    )
    expect(html).toContain('<button')
    expect(html).toContain('aria-label="购物车"')
    expect(html).toContain('class="flex"')
  })

  it('onPress 缺席时渲染不可交互的 span：没有 button、没有 role="button"、没有 aria-label', () => {
    const html = renderToStaticMarkup(
      <OptionalPressable aria-label="购物车" className="flex">
        <span>icon</span>
      </OptionalPressable>,
    )
    expect(html).not.toContain('<button')
    expect(html).not.toContain('role="button"')
    expect(html).not.toContain('aria-label')
    expect(html).toContain('class="flex"')
    expect(html).toContain('icon')
  })

  it('onPress 缺席时去掉 cursor-pointer（接手 T16 逐页点击发现：购物车「去凑单」不可交互却显示手形光标，看起来可点）；其余类名原样保留', () => {
    const inert = renderToStaticMarkup(
      <OptionalPressable className="hit-area-min-y flex cursor-pointer items-center">
        <span>去凑单</span>
      </OptionalPressable>,
    )
    expect(inert).toContain('class="hit-area-min-y flex items-center"')
    expect(inert).not.toContain('cursor-pointer')
    const live = renderToStaticMarkup(
      <OptionalPressable onPress={() => {}} className="hit-area-min-y flex cursor-pointer items-center">
        <span>去凑单</span>
      </OptionalPressable>,
    )
    expect(live).toContain('class="hit-area-min-y flex cursor-pointer items-center"')
  })
})

describe('Tag', () => {
  it('渲染默认变体：文案、观测标记', () => {
    const html = renderToStaticMarkup(<Tag>自营</Tag>)
    expect(html).toContain('自营')
    expectMarkers(html, tagContract)
  })
})

describe('TitleTag', () => {
  it('渲染默认变体：业务锁定文案、观测标记', () => {
    const html = renderToStaticMarkup(<TitleTag type="frenzy" />)
    expect(html).toContain('疯抢')
    expectMarkers(html, titleTagContract)
  })

  it('类型与文案锁定，7 种类型各自渲染对应中文', () => {
    const cases: Array<[string, string]> = [
      ['frenzy', '疯抢'],
      ['presale', '预售'],
      ['new', '新品'],
      ['trend', '趋势'],
      ['momSelect', '宝妈严选'],
      ['dingdongPick', '叮咚心选'],
      ['meiQiLin', '美麒麟'],
    ]
    for (const [type, label] of cases) {
      const html = renderToStaticMarkup(<TitleTag type={type as never} />)
      expect(html).toContain(label)
    }
  })

  it('业务色全部来自设计变量：渲染结果不出现十六进制颜色字面量', () => {
    const types: Array<TitleTagType> = ['frenzy', 'presale', 'new', 'trend', 'momSelect', 'dingdongPick', 'meiQiLin']
    for (const type of types) {
      const html = renderToStaticMarkup(<TitleTag type={type} />)
      expect(html).not.toMatch(/#[0-9A-Fa-f]{3,8}/)
    }
  })
})

describe('Cell', () => {
  it('渲染默认变体：主标题、观测标记', () => {
    const html = renderToStaticMarkup(<Cell title="家" subtitle="上海市浦东新区" />)
    expect(html).toContain('家')
    expect(html).toContain('上海市浦东新区')
    expectMarkers(html, cellContract)
  })

  it('trailing="button" 渲染按钮文案', () => {
    const html = renderToStaticMarkup(<Cell title="满减活动" trailing="button" buttonText="去凑单" />)
    expect(html).toContain('去凑单')
  })

  it('onPress 存在时整行可点击（渲染成 Pressable），但观测标记仍是 Cell 自己的，不是 Pressable 的', () => {
    const html = renderToStaticMarkup(<Cell title="家" onPress={() => {}} />)
    expect(html).toContain('<button')
    expectMarkers(html, cellContract)
    expect(html).not.toContain('data-ddmc-component="Pressable"')
  })

  it('P1-R11 sweep 确认：没有 onPress 时整行不是 Pressable（Cell 已经这样做了，非回归用例）', () => {
    const html = renderToStaticMarkup(<Cell title="家" />)
    expect(html).not.toContain('<button')
  })
})

describe('NavBar', () => {
  it('渲染默认变体：标题、观测标记', () => {
    const html = renderToStaticMarkup(<NavBar title="商品详情" />)
    expect(html).toContain('商品详情')
    expectMarkers(html, navBarContract)
  })

  it('appearance="immersive" 与 "standard" 都能渲染', () => {
    expect(() => renderToStaticMarkup(<NavBar title="x" appearance="immersive" />)).not.toThrow()
    expect(() => renderToStaticMarkup(<NavBar title="x" appearance="standard" />)).not.toThrow()
  })

  it('showCart 且 badge.count > 0 时显示角标数字', () => {
    const html = renderToStaticMarkup(<NavBar title="商详" showCart badge={{ count: 5 }} />)
    expect(html).toContain('5')
  })

  it('P1-R11：没有 onBack 时不渲染可聚焦的返回按钮，图标仍然显示（视觉不变，只是不可交互）', () => {
    const html = renderToStaticMarkup(<NavBar title="商详" />)
    expect(html).not.toContain('<button')
    // 图标本身（Icon 组件的观测标记）仍然渲染，视觉不变——只是外壳从 button 换成了 span
    expect(html).toContain('data-ddmc-component="Icon"')
  })

  it('P1-R11：提供 onBack 时渲染真正的按钮', () => {
    const html = renderToStaticMarkup(<NavBar title="商详" onBack={() => {}} />)
    expect(html).toContain('<button')
    expect(html).toContain('aria-label="返回"')
  })

  it('P1-R11：showShare/showCart 为真但没有对应回调时，不渲染可聚焦按钮', () => {
    const html = renderToStaticMarkup(<NavBar title="商详" leftAction="none" showCart badge={{ count: 5 }} showShare />)
    expect(html).not.toContain('<button')
    expect(html).toContain('5') // 角标文字仍然渲染
  })

  it('P1-R11：rightText 存在但没有 onRightTextPress 时不渲染可聚焦按钮', () => {
    const html = renderToStaticMarkup(<NavBar leftAction="none" rightText="重置" />)
    expect(html).not.toContain('<button')
    expect(html).toContain('重置')
  })

  it('leftAction 参数的中文名使用 Figma 属性名「左操作」，而不是「左侧操作」（naming.md §4：参数中文名与 Figma 组件属性名一致）', () => {
    const meta = navBarContract.props.shape.leftAction.meta()
    expect(meta?.label).toBe('左操作')
  })
})

describe('StatusBar', () => {
  it('渲染默认变体：时间文案、观测标记', () => {
    const html = renderToStaticMarkup(<StatusBar />)
    expect(html).toContain('9:41')
    expectMarkers(html, statusBarContract)
  })

  it('时间文字：读取字间距变量（letterSpacing -0.41px，P3-PARK-3）', () => {
    const html = renderToStaticMarkup(<StatusBar />)
    expect(html).toContain('letter-spacing:var(--status-bar-time-text-letter-spacing)')
  })

  // 2026-10-28：按设计稿固定宽度 390、高 59；不再画灵动岛黑色胶囊（只保留 125px 占位间距）。
  it('根节点固定为参考机型宽度 390（layout.screen.width）与状态栏高度；不再有灵动岛胶囊', () => {
    const html = renderToStaticMarkup(<StatusBar />)
    expect(html).toContain('width:var(--layout-screen-width)')
    expect(html).toContain('height:var(--status-bar-height)')
    expect(html).not.toContain('dynamic-island')
    expect(html).toContain('width:var(--status-bar-island-gap)')
  })
})

describe('HomeIndicator', () => {
  it('渲染默认变体：观测标记', () => {
    const html = renderToStaticMarkup(<HomeIndicator />)
    expectMarkers(html, homeIndicatorContract)
  })
})
