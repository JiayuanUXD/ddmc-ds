// 接手 T2：在文档站的生产构建（pnpm docs:build 之后 vite preview 起的静态服务）上核对「预览按参考机型 390×844 渲染」。
// 文档站的预览尺寸一律来自 layout.screen（文档站分支 F1），本任务不改文档站代码，这里只量真实产物：
//   1. 组件页 /components/ProductGallery：示例预览 iframe 宽 = 390，iframe 里的楼层宽 = 390；设备框外宽 = 390 + 两侧 1px 边框
//   2. 组件页 /components/SecondaryTemplate：骨架预览 iframe = 390×844，iframe 里骨架根节点 = 390×844
//   3. 页面预览 /pages/product-detail：iframe = 390×844，iframe 里 [data-ddmc-device] = 390×844
//   4. 页面总览 /pages：第一张缩略图 iframe 缩放前（offsetWidth/offsetHeight）= 390×844
//   5. 根节点上 --layout-screen-width / --layout-screen-height 的计算值
// 每一项打印实测值与期望值，全部相符时退出码 0。
//
// 用法（playwright 装在 apps/export 里；先在另一个进程里 `pnpm --filter @ddmc-ds/docs exec vite preview --port <端口> --strictPort`）：
//   pnpm --filter @ddmc-ds/export exec node <本脚本的绝对路径> http://localhost:<端口>
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(join(process.cwd(), 'package.json'))
const { chromium } = require('playwright')
const base = process.argv[2]
if (!base) {
  console.error('用法：node t02-docs-prod-check.mjs <文档站 vite preview 地址>')
  process.exit(2)
}
const EXPECT = { width: 390, height: 844 }
const results = []
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}：实测 ${JSON.stringify(actual)}，期望 ${JSON.stringify(expected)}`)
}
const round = (n) => Math.round(n * 100) / 100

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
try {
  // 5. 设计变量
  await page.goto(`${base}/components/ProductGallery`)
  const vars = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement)
    return [cs.getPropertyValue('--layout-screen-width').trim(), cs.getPropertyValue('--layout-screen-height').trim()]
  })
  check('文档站外壳根节点 --layout-screen-width / --layout-screen-height', vars, ['390px', '844px'])

  // 1. 楼层示例预览
  const galleryFrame = page.getByTitle('组件预览')
  await galleryFrame.waitFor({ state: 'visible', timeout: 30000 })
  const galleryHandle = await galleryFrame.elementHandle()
  const galleryDoc = await galleryHandle.contentFrame()
  await galleryDoc.waitForSelector('[data-ddmc-block="ProductGallery"]', { timeout: 30000 })
  const galleryOuter = await galleryHandle.evaluate((el) => ({
    iframe: el.getBoundingClientRect().width,
    device: el.closest('.docs-preview-device').getBoundingClientRect().width,
  }))
  check('ProductGallery 示例预览 iframe 宽', round(galleryOuter.iframe), EXPECT.width)
  check('ProductGallery 设备框外宽（含两侧 1px 边框）', round(galleryOuter.device), EXPECT.width + 2)
  const blockWidth = await galleryDoc.evaluate(() => document.querySelector('[data-ddmc-block="ProductGallery"]').getBoundingClientRect().width)
  check('iframe 里 ProductGallery 楼层宽', round(blockWidth), EXPECT.width)

  // 2. 骨架示例预览
  await page.goto(`${base}/components/SecondaryTemplate`)
  const tplFrame = page.getByTitle('组件预览')
  await tplFrame.waitFor({ state: 'visible', timeout: 30000 })
  const tplHandle = await tplFrame.elementHandle()
  const tplDoc = await tplHandle.contentFrame()
  await tplDoc.waitForSelector('[data-ddmc-template="secondary"]', { timeout: 30000 })
  const tplOuter = await tplHandle.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return [r.width, r.height]
  })
  check('SecondaryTemplate 骨架预览 iframe 宽×高', tplOuter.map(round), [EXPECT.width, EXPECT.height])
  const tplInner = await tplDoc.evaluate(() => {
    const r = document.querySelector('[data-ddmc-template="secondary"]').getBoundingClientRect()
    return [r.width, r.height]
  })
  check('iframe 里 secondary 骨架根节点宽×高', tplInner.map(round), [EXPECT.width, EXPECT.height])

  // 3. 页面预览
  await page.goto(`${base}/pages/product-detail`)
  const pageFrame = page.getByTitle('页面预览')
  await pageFrame.waitFor({ state: 'visible', timeout: 30000 })
  const pageHandle = await pageFrame.elementHandle()
  const pageDoc = await pageHandle.contentFrame()
  await pageDoc.waitForSelector('[data-ddmc-device]', { timeout: 30000 })
  const pageOuter = await pageHandle.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return [r.width, r.height]
  })
  check('页面预览 product-detail 的 iframe 宽×高', pageOuter.map(round), [EXPECT.width, EXPECT.height])
  const deviceRect = await pageDoc.evaluate(() => {
    const r = document.querySelector('[data-ddmc-device]').getBoundingClientRect()
    return [r.width, r.height]
  })
  check('iframe 里 [data-ddmc-device] 手机框宽×高', deviceRect.map(round), [EXPECT.width, EXPECT.height])

  // 4. 页面总览缩略图
  await page.goto(`${base}/pages`)
  const thumb = page.locator('[data-docs-article] a.docs-overview-card iframe').first()
  await thumb.waitFor({ state: 'attached', timeout: 30000 })
  const thumbSize = await thumb.evaluate((el) => [el.offsetWidth, el.offsetHeight])
  check('页面总览第一张缩略图 iframe 缩放前 offsetWidth×offsetHeight', thumbSize, [EXPECT.width, EXPECT.height])
} finally {
  await browser.close()
}
const failed = results.filter((ok) => !ok).length
console.log(`# ${results.length} 项，失败 ${failed} 项`)
process.exit(failed === 0 ? 0 : 1)
