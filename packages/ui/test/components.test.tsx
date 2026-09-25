import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { componentMarkers } from '../src/contract/index.js'
import { Button } from '../src/button/Button.js'
import { buttonContract } from '../src/button/button.contract.js'
import { Cell } from '../src/cell/Cell.js'
import { cellContract } from '../src/cell/cell.contract.js'
import { HomeIndicator } from '../src/home-indicator/HomeIndicator.js'
import { homeIndicatorContract } from '../src/home-indicator/home-indicator.contract.js'
import { NavBar } from '../src/nav-bar/NavBar.js'
import { navBarContract } from '../src/nav-bar/nav-bar.contract.js'
import { Pressable } from '../src/pressable/Pressable.js'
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
  it('渲染默认变体：原生 button、文案、观测标记', () => {
    const html = renderToStaticMarkup(<Button>去结算</Button>)
    expect(html).toContain('<button')
    expect(html).toContain('去结算')
    expectMarkers(html, buttonContract)
  })

  it('disabled 时原生 disabled 属性存在', () => {
    const html = renderToStaticMarkup(<Button disabled>去结算</Button>)
    expect(html).toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
  })

  it('不传 disabled 时不带 disabled 属性', () => {
    const html = renderToStaticMarkup(<Button>去结算</Button>)
    expect(html).not.toMatch(/\sdisabled(=""|\s|>)/)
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

  it('showCart 且 cartBadge > 0 时显示角标数字', () => {
    const html = renderToStaticMarkup(<NavBar title="商详" showCart cartBadge={5} />)
    expect(html).toContain('5')
  })
})

describe('StatusBar', () => {
  it('渲染默认变体：时间文案、观测标记', () => {
    const html = renderToStaticMarkup(<StatusBar />)
    expect(html).toContain('9:41')
    expectMarkers(html, statusBarContract)
  })
})

describe('HomeIndicator', () => {
  it('渲染默认变体：观测标记', () => {
    const html = renderToStaticMarkup(<HomeIndicator />)
    expectMarkers(html, homeIndicatorContract)
  })
})
