// 搜索索引（方案 §6）：组件、楼层与骨架、设计变量（不含 app 级；2026-10-09 起也不含组件值，组件值在各组件页上）、页面、指南都在里面。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { buildSearchDocs } from '../scripts/search-index-plugin.js'
import { formatTokenValue, hasDarkValue } from '../src/data/tokens.js'
import type { TokenEntry } from '../src/data/tokens.js'
import { GUIDE_ORDER } from '../src/data/guides-order.js'
import { START_ORDER } from '../src/data/start-order.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('buildSearchDocs', () => {
  it('包含组件、骨架、设计变量与页面，设计变量链接到类别页锚点，不含 docs.* 这类应用级变量', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    expect(docs.find((d) => d.href === '/components/Button')?.group).toBe('component')
    expect(docs.find((d) => d.href === '/components/SecondaryTemplate')?.group).toBe('block')
    const token = docs.find((d) => d.subtitle === 'color.text.primary')!
    expect(token.href).toBe('/tokens/color#token-color.text.primary')
    // 评审修复（2026-10-14）：取值从 keywords 挪到 values（浅色在前，夜间不同的在后），搜索弹窗要知道命中的是哪个取值；原来断言 keywords 里有 #1a1a1a
    expect(token.values).toContain('#1A1A1A')
    expect(docs.some((d) => d.subtitle.startsWith('docs.'))).toBe(false)
    expect(docs.find((d) => d.href === '/pages/product-detail')?.keywords).toContain('viewCoupons')
    expect(docs.find((d) => d.href === '/guides/page-config')).toMatchObject({ group: 'guide', title: '写页面配置' })
  })

  // 2026-10-09 舍弃「设计变量 · 组件值」页：搜索索引里不再有指向它的条目；组件值（tier: component）只在各组件页上，不单独进索引
  it('没有指向已舍弃的 /tokens/component 的条目，也没有组件值条目（组件值在各组件页上）', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    expect(docs.filter((d) => d.href.startsWith('/tokens/component')).map((d) => d.href)).toEqual([])
    const componentTierPaths = new Set((tokensManifest.tokens as TokenEntry[]).filter((t) => t.tier === 'component').map((t) => t.path))
    expect(componentTierPaths.size, '前提：清单里有组件值').toBeGreaterThan(0)
    expect(docs.filter((d) => d.group === 'token' && componentTierPaths.has(d.subtitle)).map((d) => d.subtitle)).toEqual([])
    // 别的设计变量照旧在索引里
    expect(docs.some((d) => d.group === 'token' && d.subtitle === 'color.text.primary')).toBe(true)
  })

  // 设计负责人 2026-10-14 去掉设计变量页的页内搜索：页内搜索按浅色、深色两个取值都能找，全站搜索原来只收浅色取值。
  // 夜间取值与浅色不同的设计变量，夜间取值也进可搜索文字（只加取值：标题、副标题、链接、分组不变）；夜间取值相同或没有的，只有路径与浅色取值。
  // 评审修复（2026-10-14）：取值单独放在 values（浅色在前，夜间不同的在后），keywords 只剩路径——搜索弹窗按它写出命中的是哪个取值；
  // 原来断言 keywords 是 [路径, 浅色取值, 夜间取值]
  it('设计变量条目的可搜索文字：keywords 是路径，values 是浅色取值，夜间取值不同的再加夜间取值', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    const tokens = docs.filter((d) => d.group === 'token')
    const byPath = new Map((tokensManifest.tokens as TokenEntry[]).map((t) => [t.path, t]))
    const divider = docs.find((d) => d.subtitle === 'color.border.divider')!
    expect([divider.keywords, divider.values], '浅色 #E6E6E6、夜间 #515151').toEqual([['color.border.divider'], ['#E6E6E6', '#515151']])
    const neutral = docs.find((d) => d.subtitle === 'color.neutral.675')!
    expect([neutral.keywords, neutral.values], '原始色没有夜间取值').toEqual([['color.neutral.675'], ['#515151']])
    let withDark = 0
    for (const doc of tokens) {
      const token = byPath.get(doc.subtitle)!
      const values = [formatTokenValue(token, 'light')]
      if (hasDarkValue(token)) {
        values.push(formatTokenValue(token, 'dark'))
        withDark++
      }
      expect([doc.keywords, doc.values], doc.subtitle).toEqual([[token.path], values])
    }
    expect(withDark, '前提：清单里有夜间取值不同的设计变量').toBeGreaterThan(0)
    expect(docs.filter((d) => d.group !== 'token' && d.values !== undefined).map((d) => d.href), '只有设计变量有取值').toEqual([])
  })

  // 方案 §6：指南按标题和各小节标题搜（不搜正文）；每篇指南都在，顺序与栏目一致
  it('指南：每篇一条，与 GUIDE_ORDER 同序；小节标题作为关键词', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    const guides = docs.filter((d) => d.group === 'guide')
    expect(guides.map((d) => d.href)).toEqual(GUIDE_ORDER.map((slug) => `/guides/${slug}`))
    expect(guides.every((d) => d.subtitle === '指南')).toBe(true)
    expect(guides.find((d) => d.href === '/guides/page-config')?.keywords).toContain('四种引用')
  })

  // 快速入门（设计说明 2026-11-10）：同指南，按标题和小节标题搜；左侧目录里的外链「Figma」不是文章，不进搜索
  it('快速入门：每篇一条，与 START_ORDER 同序；小节标题作为关键词；外链不收', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    const start = docs.filter((d) => d.group === 'start')
    expect(start.map((d) => d.href)).toEqual(START_ORDER.map((slug) => `/start/${slug}`))
    expect(start.every((d) => d.subtitle === '快速入门')).toBe(true)
    expect(start.find((d) => d.href === '/start/quick-start')).toMatchObject({ title: '快速开始' })
    expect(start.find((d) => d.href === '/start/quick-start')?.keywords).toContain('做出第一个原型')
    expect(docs.some((d) => d.href.startsWith('http')), '外链不进搜索').toBe(false)
  })
})
