// 搜索索引（方案 §6）：组件、楼层与骨架、设计变量（不含 app 级）、页面都在里面。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildSearchDocs } from '../scripts/search-index-plugin.js'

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
  })
})
