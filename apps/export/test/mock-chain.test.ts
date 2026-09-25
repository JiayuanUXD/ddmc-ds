// final-fix D2 需求 2：导出打包要跟随跨文件的 $mock 链。`page-plugin.ts` 的 `planPage` 此前只扫
// page.json 直接出现的 $mock（收集 mock 文件名），再多下钻一层查有没有 $asset——一条 page.json →
// $mock 到 fileA、fileA 的值又 $mock 到 fileB 的链，会漏收 fileB 与它内部嵌套的资源：产物在浏览器
// 里解析到 fileB 时找不到，报 E_MOCK_MISSING，但 `check:pages`/现有测试用的是完整的 content/ 目录，
// 校验阶段能拿到全部文件、看不出这个问题。
//
// 用 `buildPage`（真实 Vite 构建，见 apps/export/test/export.test.ts 的 chromium 用法与
// apps/export/test/tree-shaking.test.ts 的临时 content 根目录用法）验证：链条第二跳的数据与它
// 内部嵌套的资源都要进产物，页面也要真的用解析出来的资源 URL 渲染出来，不是只停留在"打包清单里
// 有没有列出"这一层；另外验证 $mock 循环引用不会让导出挂死。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, type Browser } from 'playwright'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildPage } from '../scripts/export.js'
import { PageValidationError } from '../scripts/page-plugin.js'

const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const CHAIN_PAGE_ID = 'fixture-mock-chain'
const CYCLE_PAGE_ID = 'fixture-mock-cycle'

function chainPageConfig() {
  return {
    id: CHAIN_PAGE_ID,
    title: '夹具：跨文件 $mock 链',
    dsVersion: '0.1.0',
    template: { type: 'secondary' },
    slots: {
      content: [{ id: 'gallery', type: 'ProductGallery', props: { images: { $mock: 'fixtureA.images' } } }],
    },
  }
}

function cyclePageConfig() {
  return {
    id: CYCLE_PAGE_ID,
    title: '夹具：$mock 循环引用',
    dsVersion: '0.1.0',
    template: { type: 'secondary' },
    slots: {
      content: [{ id: 'gallery', type: 'ProductGallery', props: { images: { $mock: 'cycleA.images' } } }],
    },
  }
}

function writePageJson(root: string, pageId: string, config: unknown): void {
  mkdirSync(join(root, 'content', 'pages', pageId), { recursive: true })
  writeFileSync(join(root, 'content', 'pages', pageId, 'page.json'), JSON.stringify(config))
}

describe('导出打包跟随跨文件 $mock 链（final-fix D2 需求 2）', () => {
  let fixtureRoot: string
  let outDir: string
  let browser: Browser
  let html: string
  let fileUrl: string

  beforeAll(async () => {
    fixtureRoot = mkdtempSync(join(tmpdir(), 'ddmc-export-mock-chain-'))
    writePageJson(fixtureRoot, CHAIN_PAGE_ID, chainPageConfig())

    const mocksDir = join(fixtureRoot, 'content', 'mocks')
    const assetsDir = join(fixtureRoot, 'content', 'assets')
    mkdirSync(mocksDir, { recursive: true })
    mkdirSync(assetsDir, { recursive: true })
    // page.json 只直接引用 fixtureA；fixtureA 自己的值又是一个 $mock，指向 fixtureB——
    // 这是"直接引用的文件的下一跳"，不是 page.json 自己写的引用，也不是"直接引用文件"本身。
    writeFileSync(join(mocksDir, 'fixtureA.json'), JSON.stringify({ images: { $mock: 'fixtureB.imageList' } }))
    // fixtureB 内部嵌套一个 $asset：资源要能跟着这条链一起被收进产物
    writeFileSync(join(mocksDir, 'fixtureB.json'), JSON.stringify({ imageList: [{ $asset: 'fixture-marker.jpg' }], note: 'fixture-mock-b-note' }))
    await sharp({ create: { width: 4, height: 4, channels: 3, background: { r: 10, g: 200, b: 30 } } })
      .jpeg()
      .toFile(join(assetsDir, 'fixture-marker.jpg'))

    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-mock-chain-out-'))
    const result = await buildPage(fixtureRoot, APP_ROOT, CHAIN_PAGE_ID, outDir)
    html = readFileSync(result.file, 'utf8')
    fileUrl = pathToFileURL(result.file).href
    browser = await chromium.launch({ headless: true })
  }, 60000)

  afterAll(async () => {
    await browser?.close()
    if (fixtureRoot) rmSync(fixtureRoot, { recursive: true, force: true })
    if (outDir) rmSync(outDir, { recursive: true, force: true })
  })

  it('产物里包含链条第二跳（fixtureB）的数据与它内部嵌套的资源', () => {
    expect(html.includes('fixture-mock-b-note')).toBe(true)
    expect(html.includes('fixture-marker.jpg')).toBe(true)
  })

  it('页面真的渲染出解析后的资源 URL（商品主图 <img src> 是压缩后的 data URI，不是卡在未解析引用报错、什么都没渲染）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const img = page.locator('[data-ddmc-block="ProductGallery"] img')
      await img.waitFor({ state: 'visible', timeout: 8000 })
      const src = await img.getAttribute('src')
      expect(src?.startsWith('data:image/')).toBe(true)
    } finally {
      await page.close()
    }
  }, 20000)
})

describe('$mock 循环引用（A→B→A）不会让导出挂死（final-fix D2）', () => {
  let fixtureRoot: string
  let outDir: string

  beforeAll(() => {
    fixtureRoot = mkdtempSync(join(tmpdir(), 'ddmc-export-mock-cycle-'))
    writePageJson(fixtureRoot, CYCLE_PAGE_ID, cyclePageConfig())
    const mocksDir = join(fixtureRoot, 'content', 'mocks')
    mkdirSync(mocksDir, { recursive: true })
    writeFileSync(join(mocksDir, 'cycleA.json'), JSON.stringify({ images: { $mock: 'cycleB.images' } }))
    writeFileSync(join(mocksDir, 'cycleB.json'), JSON.stringify({ images: { $mock: 'cycleA.images' } }))
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-mock-cycle-out-'))
  })

  afterAll(() => {
    if (fixtureRoot) rmSync(fixtureRoot, { recursive: true, force: true })
    if (outDir) rmSync(outDir, { recursive: true, force: true })
  })

  it('buildPage 很快拒绝（不挂死），错误信息里报出 E_MOCK_CYCLE', async () => {
    try {
      await buildPage(fixtureRoot, APP_ROOT, CYCLE_PAGE_ID, outDir)
      expect.unreachable('应该抛出')
    } catch (e) {
      expect(e).toBeInstanceOf(PageValidationError)
      expect((e as Error).message).toContain('E_MOCK_CYCLE')
    }
  }, 15000)
})
