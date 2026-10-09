// 外壳构建期数据（方案 §8）：页面索引、缩略图映射、楼层用法都由 Node 端算好。
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { collectBlockUsage } from '../scripts/block-usage-plugin.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { collectPageNav, readDsVersion } from '../scripts/nav-index-plugin.js'
import { measureContentBox, readCanvasColor, resolveThumbnailBoxes, resolveThumbnailPaths } from '../scripts/thumbnails-plugin.js'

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

// 设计负责人 2026-10-09：总览卡片里的组件居中，按每张截图里组件内容的包围盒裁出来（scripts/thumbnails-plugin.ts）。
// 「内容」是铺在浅色画布色（docs.color.stage）上之后与画布色不同的像素（截图的白底来自测试页面的默认背景，与它同值）。
describe('缩略图里组件内容的包围盒', () => {
  /** 在临时目录里画一张小图：画布色的底（可以带透明），上面几块别的颜色 */
  async function withImage(
    width: number,
    height: number,
    base: { r: number; g: number; b: number; alpha: number },
    blocks: { left: number; top: number; width: number; height: number; color: { r: number; g: number; b: number; alpha: number } }[],
    run: (file: string) => Promise<void>,
  ) {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-thumb-box-'))
    try {
      const file = join(dir, 'image.png')
      const composites = await Promise.all(
        blocks.map(async (b) => ({
          input: await sharp({ create: { width: b.width, height: b.height, channels: 4, background: b.color } }).png().toBuffer(),
          left: b.left,
          top: b.top,
        })),
      )
      await sharp({ create: { width, height, channels: 4, background: base } }).composite(composites).png().toFile(file)
      await run(file)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  it('画布色取自设计变量 docs.color.stage（构建产物 tokens.json）', () => {
    const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: { path: string; value: string }[] }
    const stage = manifest.tokens.find((t) => t.path === 'docs.color.stage')!.value
    const { r, g, b } = readCanvasColor(REPO_ROOT)
    expect(`#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()).toBe(stage.toUpperCase())
  })

  it('与画布色不同的像素围成的矩形；两块分开的内容合成一个包围盒', async () => {
    const canvas = { r: 255, g: 255, b: 255 }
    const red = { r: 255, g: 0, b: 0, alpha: 1 }
    await withImage(40, 30, { ...canvas, alpha: 1 }, [
      { left: 5, top: 4, width: 3, height: 2, color: red },
      { left: 20, top: 10, width: 6, height: 7, color: red },
    ], async (file) => {
      expect(await measureContentBox(file, canvas)).toEqual({ imageWidth: 40, imageHeight: 30, x: 5, y: 4, width: 21, height: 13 })
    })
  })

  it('透明的像素按铺在画布上看到的颜色算（是背景）；整张图都是画布色时退回整张图', async () => {
    const canvas = { r: 255, g: 255, b: 255 }
    await withImage(12, 8, { r: 0, g: 0, b: 0, alpha: 0 }, [{ left: 2, top: 3, width: 4, height: 1, color: { r: 0, g: 0, b: 255, alpha: 1 } }], async (file) => {
      expect(await measureContentBox(file, canvas)).toEqual({ imageWidth: 12, imageHeight: 8, x: 2, y: 3, width: 4, height: 1 })
    })
    await withImage(12, 8, { ...canvas, alpha: 1 }, [], async (file) => {
      expect(await measureContentBox(file, canvas)).toEqual({ imageWidth: 12, imageHeight: 8, x: 0, y: 0, width: 12, height: 8 })
    })
  })

  it('每个契约都有包围盒，落在原图里；小组件只占原图的一小块，整屏遮罩的浮层与骨架占满原图宽度', async () => {
    const paths = await resolveThumbnailPaths(REPO_ROOT)
    const boxes = await resolveThumbnailBoxes(REPO_ROOT, paths)
    expect(Object.keys(boxes).sort()).toEqual(Object.keys(paths).sort())
    for (const [name, box] of Object.entries(boxes)) {
      expect(box.width, `${name} 的包围盒宽度`).toBeGreaterThan(0)
      expect(box.height, `${name} 的包围盒高度`).toBeGreaterThan(0)
      expect(box.x + box.width, `${name} 的包围盒超出了原图`).toBeLessThanOrEqual(box.imageWidth)
      expect(box.y + box.height, `${name} 的包围盒超出了原图`).toBeLessThanOrEqual(box.imageHeight)
    }
    expect(boxes.Button!.width, 'Button 只占设备宽度的一小段').toBeLessThan(boxes.Button!.imageWidth / 2)
    for (const name of ['Sheet', 'Dialog', 'PrimaryTemplate']) expect(boxes[name]!.width, `${name} 的遮罩或页面底占满整个宽度`).toBe(boxes[name]!.imageWidth)
  })

  // 评审 Minor 5：内容占满设备框的（截图就是整个设备框 layout.screen，内容从顶上起铺满整个宽度）标成整屏，包围盒就是整张图——Sheet 面板最底下
  // 几行与画布同色，不能因此把整屏截掉一截；总览对整屏的不加画布留白
  it('整屏：截图就是整个设备框、内容从顶上起铺满宽度的，包围盒取整张图；别的不是整屏', async () => {
    const paths = await resolveThumbnailPaths(REPO_ROOT)
    const boxes = await resolveThumbnailBoxes(REPO_ROOT, paths)
    const fills = Object.entries(boxes).filter(([, box]) => box.fillsScreen).map(([name]) => name).sort()
    expect(fills).toEqual(['Dialog', 'ImageViewer', 'PrimaryTemplate', 'SecondaryTemplate', 'Sheet', 'SheetTemplate'])
    for (const name of fills) {
      const box = boxes[name]!
      expect({ x: box.x, y: box.y, width: box.width, height: box.height }, `${name} 的包围盒是整张图`).toEqual({ x: 0, y: 0, width: box.imageWidth, height: box.imageHeight })
    }
    for (const name of ['Toast', 'Menu', 'Button', 'HomeHeader', 'RichTextDetail']) expect(boxes[name]!.fillsScreen, `${name} 不是整屏`).toBe(false)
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
