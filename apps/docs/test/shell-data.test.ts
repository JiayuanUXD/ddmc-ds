// 外壳构建期数据（方案 §8）：页面索引、缩略图映射、楼层用法都由 Node 端算好。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectBlockUsage } from '../scripts/block-usage-plugin.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { collectPageNav, readDsVersion } from '../scripts/nav-index-plugin.js'
import { resolveThumbnailPaths } from '../scripts/thumbnails-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface EntryLike {
  type?: string
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  title?: string
  states?: Record<string, unknown>
  overlays?: Record<string, SurfaceLike>
}

function readPage(id: string): PageLike {
  return JSON.parse(readFileSync(join(REPO_ROOT, 'content/pages', id, 'page.json'), 'utf8')) as PageLike
}

describe('页面索引', () => {
  it('覆盖 content/pages 下每个有 page.json 的目录，标题、状态数、骨架类型与 page.json 一致', () => {
    const ids = readdirSync(join(REPO_ROOT, 'content/pages')).filter((id) => existsSync(join(REPO_ROOT, 'content/pages', id, 'page.json')))
    const nav = collectPageNav(REPO_ROOT)
    expect(nav.map((p) => p.id)).toEqual([...ids].sort())
    for (const entry of nav) {
      const page = readPage(entry.id)
      expect(entry.title).toBe(page.title)
      expect(entry.stateCount).toBe(Object.keys(page.states ?? {}).length)
      expect(entry.templateType).toBe(page.template?.type)
    }
    expect(nav.find((p) => p.id === 'product-detail')).toMatchObject({ title: '商品详情', templateType: 'secondary' })
  })

  it('版本号取自 packages/ui/package.json', () => {
    const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/ui/package.json'), 'utf8')) as { version: string }
    expect(readDsVersion(REPO_ROOT)).toBe(pkg.version)
  })
})

describe('缩略图映射', () => {
  it('每个契约都解析到一张存在的、属于它第一个示例的截图基准图', async () => {
    const map = await resolveThumbnailPaths(REPO_ROOT)
    const { all } = await loadNodeContracts()
    expect(Object.keys(map).sort()).toEqual(all.map((c) => c.name).sort())
    for (const rel of Object.values(map)) expect(existsSync(join(REPO_ROOT, rel)), rel).toBe(true)
    expect(map.Button).toMatch(/^packages\/ui\/test\/browser\/__screenshots__\/components\.test\.tsx\/button-.+-chromium-darwin\.png$/)
    expect(map.SecondaryTemplate).toMatch(/^packages\/blocks\/test\/browser\/__screenshots__\/blocks\.test\.tsx\/template-secondary-.+-chromium-darwin\.png$/)
  })
})

describe('楼层用法', () => {
  it('每条片段都能在出处 page.json 里找到内容完全相同的条目', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    expect(Object.keys(usage).length).toBeGreaterThan(20)
    for (const [name, { file, snippet }] of Object.entries(usage)) {
      const page = JSON.parse(readFileSync(join(REPO_ROOT, file), 'utf8')) as PageLike
      const surfaces: SurfaceLike[] = [page, ...Object.values(page.overlays ?? {})]
      const candidates = surfaces.flatMap((s) => [s.template, ...Object.values(s.slots ?? {}).flat()]).filter(Boolean)
      expect(
        candidates.some((c) => JSON.stringify(c, null, 2) === snippet),
        `${name} 的片段不在 ${file} 里`,
      ).toBe(true)
    }
  })

  it('骨架按注册表键匹配；ProductGallery 出自商详页', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    expect((JSON.parse(usage.SecondaryTemplate!.snippet) as EntryLike).type).toBe('secondary')
    expect(usage.ProductGallery!.file).toBe('content/pages/product-detail/page.json')
  })
})
