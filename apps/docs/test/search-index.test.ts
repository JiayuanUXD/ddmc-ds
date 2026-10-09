// 搜索索引（方案 §6）：组件、楼层与骨架、设计变量（不含 app 级；2026-10-09 起也不含组件值，组件值在各组件页上）、页面、指南都在里面。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { buildSearchDocs } from '../scripts/search-index-plugin.js'
import type { TokenEntry } from '../src/data/tokens.js'
import { GUIDE_ORDER } from '../src/data/guides-order.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('buildSearchDocs', () => {
  it('包含组件、骨架、设计变量与页面，设计变量链接到类别页锚点，不含 docs.* 这类应用级变量', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    expect(docs.find((d) => d.href === '/components/Button')?.group).toBe('component')
    expect(docs.find((d) => d.href === '/components/SecondaryTemplate')?.group).toBe('block')
    const token = docs.find((d) => d.subtitle === 'color.text.primary')!
    expect(token.href).toBe('/tokens/color#token-color.text.primary')
    expect(token.keywords.some((k) => k.toLowerCase().includes('#1a1a1a'))).toBe(true)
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

  // 方案 §6：指南按标题和各小节标题搜（不搜正文）；每篇指南都在，顺序与栏目一致
  it('指南：每篇一条，与 GUIDE_ORDER 同序；小节标题作为关键词', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    const guides = docs.filter((d) => d.group === 'guide')
    expect(guides.map((d) => d.href)).toEqual(GUIDE_ORDER.map((slug) => `/guides/${slug}`))
    expect(guides.every((d) => d.subtitle === '指南')).toBe(true)
    expect(guides.find((d) => d.href === '/guides/page-config')?.keywords).toContain('四种引用')
  })
})
