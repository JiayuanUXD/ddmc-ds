import { describe, expect, it } from 'vitest'
import { contracts } from '../src/contracts.js'

describe('contracts（不依赖 antd-mobile/CSS 的 node 安全入口，@ddmc-ds/ui/contracts）', () => {
  it('包含全部组件的契约，包括 Sheet 与 Toast', () => {
    const names = contracts.map((c) => c.name).sort()
    expect(names).toEqual(
      [
        'Badge',
        'Button',
        'CartButton',
        'Cell',
        'Dialog',
        'FrenzyPriceTag',
        'HomeIndicator',
        'Icon',
        'ImageViewer',
        'InfiniteScroll',
        'Input',
        'Keyboard',
        'LocationBar',
        'Menu',
        'NavBar',
        'Notification',
        'NoticeBar',
        'Pressable',
        'PriceTextTag',
        'ProductImageTag',
        'QuantityControl',
        'SegmentedFilter',
        'SelectButton',
        'Sheet',
        'Squircle',
        'StatusBar',
        'Stepper',
        'Swiper',
        'Switch',
        'Tag',
        'TabBar',
        'Tabs',
        'TextArea',
        'TitleTag',
        'Toast',
      ].sort(),
    )
  })

  it('每个契约都有 jsonSchema（defineContract 已经跑过）', () => {
    for (const c of contracts) expect(c.jsonSchema).toBeTruthy()
  })
})
