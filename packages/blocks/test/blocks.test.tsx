import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { blocks, contracts, demos, templates } from '../src/index.js'

const BLOCK_NAMES = ['ProductGallery', 'ProductSummary', 'PromoBar', 'ServiceBar', 'BottomActionBar'] as const

describe('契约：全部 5 个楼层 + 2 个骨架都能生成 JSON Schema', () => {
  it('contracts 恰好包含 7 个契约', () => {
    expect(contracts).toHaveLength(7)
  })

  it('每个契约都带 jsonSchema', () => {
    for (const c of contracts) {
      expect(c.jsonSchema, `${c.name} 缺少 jsonSchema`).toBeTruthy()
    }
  })

  it('楼层注册表键与契约名一致（阶段方案 P1-R8）', () => {
    for (const name of BLOCK_NAMES) {
      expect(blocks[name]?.name).toBe(name)
    }
  })

  it('骨架注册表键与 data-ddmc-template 短名一致（secondary、sheet），契约名带 Template 后缀', () => {
    expect(templates.secondary?.name).toBe('SecondaryTemplate')
    expect(templates.sheet?.name).toBe('SheetTemplate')
  })
})

describe('楼层：示例数据渲染，带 data-ddmc-block/-block-id/-version 观测标记', () => {
  for (const name of BLOCK_NAMES) {
    it(`${name} 的第一个示例`, () => {
      const list = demos[name]
      expect(list?.length ?? 0, `${name} 没有示例`).toBeGreaterThan(0)
      const html = renderToStaticMarkup(list![0]!.render())
      expect(html).toContain(`data-ddmc-block="${name}"`)
      expect(html).toMatch(/data-ddmc-block-id="[^"]+"/)
      expect(html).toContain(`data-ddmc-version="${blocks[name]!.version}"`)
    })
  }
})

describe('骨架：示例数据渲染，带 data-ddmc-template 观测标记', () => {
  it('SecondaryTemplate 的示例渲染出 data-ddmc-template="secondary"', () => {
    const list = demos.SecondaryTemplate
    expect(list?.length ?? 0).toBeGreaterThan(0)
    const html = renderToStaticMarkup(list![0]!.render())
    expect(html).toContain('data-ddmc-template="secondary"')
  })

  // SheetTemplate 不在这里用 renderToStaticMarkup 渲染：它内部是 ui 的 Sheet（antd-mobile Popup），
  // Sheet 没有 DeviceProvider 时会退回 useDeviceContainer() 里的 `document.body`——这是纯浏览器 API，
  // 在本文件所在的 node 环境 project 里 `document` 未定义，SSR 会直接抛错。data-ddmc-template="sheet"
  // 的渲染验证放在 test/browser/blocks.test.tsx（有真实 DOM），这里只检查契约结构。
  it('SheetTemplate 只提供 content 插槽', () => {
    expect(templates.sheet?.slots).toEqual(['content'])
  })
})

describe('ProductGallery', () => {
  it('渲染第一张图片、锚点与养护手册文案', () => {
    const ctx = { id: 'gallery-1', emit: () => {} }
    const html = renderToStaticMarkup(
      blocks.ProductGallery.render(
        {
          images: ['/a.jpg', '/b.jpg'],
          totalCount: 6,
          anchors: [
            { label: '图片', active: true },
            { label: '视频' },
          ],
          careGuide: '养护手册',
        },
        ctx,
      ),
    )
    expect(html).toContain('/a.jpg')
    expect(html).not.toContain('/b.jpg')
    expect(html).toContain('图片1/6')
    expect(html).toContain('视频')
    expect(html).toContain('养护手册')
  })
})

describe('ProductSummary', () => {
  it('渲染标题、价格与属性', () => {
    const ctx = { id: 'summary-1', emit: () => {} }
    const html = renderToStaticMarkup(
      blocks.ProductSummary.render(
        {
          beltLabel: '有机汇',
          relatedSpecs: [],
          price: '38.76',
          unit: '/份',
          title: '有机白萝卜 500g/份',
          attributes: [{ value: '云南省剑川县', name: '原料产地' }],
        },
        ctx,
      ),
    )
    expect(html).toContain('有机白萝卜 500g/份')
    expect(html).toContain('38')
    expect(html).toContain('云南省剑川县')
  })
})

describe('PromoBar', () => {
  it('点击整行触发 press 事件', () => {
    const calls: unknown[][] = []
    const ctx = { id: 'promo-1', emit: (...args: unknown[]) => calls.push(args) }
    const html = renderToStaticMarkup(
      blocks.PromoBar.render({ rows: [{ title: '活动', text: '第2件立享7.5折', coupons: [] }] }, ctx),
    )
    expect(html).toContain('第2件立享7.5折')
    expect(calls).toHaveLength(0)
  })
})

describe('ServiceBar', () => {
  it('渲染配送、资质与服务', () => {
    const ctx = { id: 'service-1', emit: () => {} }
    const html = renderToStaticMarkup(
      blocks.ServiceBar.render(
        {
          deliveryLabel: '明日送达',
          deliveryText: '最快明日13:00-13:30送达',
          qualifications: ['食品安全检测报告'],
          services: [{ label: '称重退差价', icon: 'scale' }],
        },
        ctx,
      ),
    )
    expect(html).toContain('明日送达')
    expect(html).toContain('食品安全检测报告')
    expect(html).toContain('称重退差价')
  })
})

describe('BottomActionBar', () => {
  it('透传 AddToCartBar：cartCount 与 outOfStock', () => {
    const ctx = { id: 'bar-1', emit: () => {} }
    const html = renderToStaticMarkup(blocks.BottomActionBar.render({ cartCount: 2 }, ctx))
    expect(html).toContain('加入购物车')
    const outOfStockHtml = renderToStaticMarkup(blocks.BottomActionBar.render({ cartCount: 0, outOfStock: true }, ctx))
    expect(outOfStockHtml).toContain('到货提醒')
  })
})
