// 外壳构建期数据（方案 §8）：页面索引、缩略图映射、楼层用法都由 Node 端算好。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectBlockUsage } from '../scripts/block-usage-plugin.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { collectPageNav, readDsVersion } from '../scripts/nav-index-plugin.js'
import { resolveThumbnailSources } from '../scripts/thumbnails.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
/** 楼层用法的夹具「仓库根」：下面只有 content/pages（见 F6 用例） */
const BLOCK_USAGE_FIXTURE_ROOT = fileURLToPath(new URL('./fixtures/block-usage/', import.meta.url))

interface EntryLike {
  type?: string
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  defaultState?: string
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
      expect(entry.stateCount).toBe(Object.keys(page.states ?? {}).filter(name => name !== page.defaultState).length)
      expect(entry.templateType).toBe(page.template?.type)
    }
    expect(nav.find((p) => p.id === 'product-detail')).toMatchObject({ title: '商品详情', templateType: 'secondary' })
    expect(nav.find((p) => p.id === 'payment-result')).toMatchObject({ title: '支付结果', stateCount: 1, templateType: 'secondary' })
  })

  it('版本号取自 packages/ui/package.json', () => {
    const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/ui/package.json'), 'utf8')) as { version: string }
    expect(readDsVersion(REPO_ROOT)).toBe(pkg.version)
  })
})

// 缩略图的来源（设计负责人 2026-10-09 第二次调整起，缩略图由 pnpm docs:thumbnails 按第一个示例重新渲染，见 test/thumbnails.test.ts）：
// 每个契约的第一个示例，以及它那张截图基准图（缩略图是否过期就看它的哈希）
describe('缩略图映射', () => {
  it('每个契约都解析到它的第一个示例与一张存在的、属于这个示例的截图基准图', async () => {
    const map = await resolveThumbnailSources(REPO_ROOT)
    const { all } = await loadNodeContracts()
    expect(Object.keys(map).sort()).toEqual(all.map((c) => c.name).sort())
    for (const { baseline } of Object.values(map)) expect(existsSync(join(REPO_ROOT, baseline)), baseline).toBe(true)
    for (const [name, { demo, baseline }] of Object.entries(map)) expect(baseline, `${name} 的截图基准图属于第一个示例 ${demo}`).toContain(`-${demo}-chromium-darwin.png`)
    expect(map.Button!.baseline).toMatch(/^packages\/ui\/test\/browser\/__screenshots__\/components\.test\.tsx\/button-.+-chromium-darwin\.png$/)
    expect(map.SecondaryTemplate!.baseline).toMatch(/^packages\/blocks\/test\/browser\/__screenshots__\/blocks\.test\.tsx\/template-secondary-.+-chromium-darwin\.png$/)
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

  // 复制为 Markdown 与用法一节要说「这一段写在页面配置的哪里」（评审 N1）：页面顶层的 template 与浮层自己的
  // overlays.<名>.template 不是一回事，把浮层骨架写进顶层 template，整页就成了浮层
  it('每条用法记下它写在哪，记的位置上就是那一段：骨架是页面顶层 template 或浮层的 overlays.<名>.template，楼层是插槽里的一项', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    for (const [name, { file, snippet, where }] of Object.entries(usage)) {
      expect(where, `${name} 没有记出现位置`).toBeDefined()
      const page = JSON.parse(readFileSync(join(REPO_ROOT, file), 'utf8')) as PageLike
      const surfaces: SurfaceLike[] = [page, ...Object.values(page.overlays ?? {})]
      const atRecordedPlace: (EntryLike | undefined)[] =
        where.kind === 'page-template'
          ? [page.template]
          : where.kind === 'overlay-template'
            ? [page.overlays?.[where.overlay]?.template]
            : surfaces.flatMap((s) => Object.values(s.slots ?? {}).flat())
      expect(
        atRecordedPlace.some((entry) => JSON.stringify(entry, null, 2) === snippet),
        `${name} 记的位置 ${JSON.stringify(where)} 上没有它的片段（${file}）`,
      ).toBe(true)
    }
  })

  // SheetTemplate 只在浮层里用到。main 的修复波（§4.5）给分类、提单、订单详情、「我的」4 页也加了半屏浮层，页面按 id 排序后
  // 第一处是分类页的「全部分类」浮层（原来是商详页的优惠浮层 coupons）
  it('SheetTemplate 只在浮层里用到：记的是第一处（分类页）的 overlays.allCategories.template，不是页面顶层；页面自己的骨架与楼层各记各的', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    expect(usage.SheetTemplate!.file).toBe('content/pages/category/page.json')
    expect(usage.SheetTemplate!.where).toEqual({ kind: 'overlay-template', overlay: 'allCategories' })
    expect(usage.PrimaryTemplate!.where).toEqual({ kind: 'page-template' })
    expect(usage.SecondaryTemplate!.where).toEqual({ kind: 'page-template' })
    expect(usage.ProductGallery!.where).toEqual({ kind: 'block' })
  })

  // 设计负责人 2026-09-30 决定 D10（跟进计划 F6）：同一个楼层（骨架）既在页面正文里、又在浮层里用到时，用法例子取页面正文里的；
  // 同一级里保持原来的顺序（页面按 id 排序后的第一处）。夹具 test/fixtures/block-usage：a 页只在浮层里用 Faq 与 sheet 骨架，
  // b、c 页在正文里用 Faq，c 页的顶层骨架是 sheet；CouponList 只在 a 页的浮层里。
  it('同一楼层有多处用法时，页面正文里的优先于浮层里的，同一级保持页面顺序；只在浮层里用到的照样记下（夹具）', async () => {
    const usage = await collectBlockUsage(BLOCK_USAGE_FIXTURE_ROOT)
    expect(usage.Faq!.file).toBe('content/pages/b-body/page.json')
    expect(JSON.parse(usage.Faq!.snippet)).toEqual({ type: 'Faq', title: '正文里的 Faq（b）' })
    expect(usage.Faq!.where).toEqual({ kind: 'block' })
    expect(usage.SheetTemplate!.file).toBe('content/pages/c-body/page.json')
    expect(usage.SheetTemplate!.where).toEqual({ kind: 'page-template' })
    expect(usage.PrimaryTemplate!.file).toBe('content/pages/a-overlay-first/page.json')
    expect(usage.CouponList!.file).toBe('content/pages/a-overlay-first/page.json')
    expect(JSON.parse(usage.CouponList!.snippet)).toEqual({ type: 'CouponList', title: '只在浮层里用到' })
  })

  it('Faq 的用法来自页面正文（真实数据）：片段是出处页面顶层插槽里的一项，不是浮层里的', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    const { file, snippet, where } = usage.Faq!
    expect(where).toEqual({ kind: 'block' })
    const page = JSON.parse(readFileSync(join(REPO_ROOT, file), 'utf8')) as PageLike
    const bodyEntries = Object.values(page.slots ?? {}).flat()
    expect(bodyEntries.some((entry) => JSON.stringify(entry, null, 2) === snippet), `Faq 的片段不在 ${file} 的页面正文里`).toBe(true)
  })
})
