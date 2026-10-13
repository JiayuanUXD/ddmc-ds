// 组件暗黑模式整体评审 I1 的复测：文档站生产构建里依次进 10 个组件页（单页应用内点左侧目录，不整页刷新），再进一个没有预览 iframe 的指南页，
// 每一步等预览都加载完、强制垃圾回收两次之后，用 CDP 读文档数、DOM 节点数、JS 堆。预览 iframe 移除后如果还被外壳引用着，文档数与堆只涨不降。
// 用法（仓库根，先 pnpm docs:build，再在另一个进程里 vite preview 起服务）：node <本文件> <服务地址> > 结果.txt
// playwright 从 apps/docs 解析（与 pnpm docs:thumbnails 用的同一份）。
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(resolve('apps/docs/package.json'))
const { chromium } = require('playwright')

const base = process.argv[2]
if (!base) throw new Error('用法：node preview-memory.mjs <服务地址>')
const COMPONENTS = ['Button', 'Badge', 'CartButton', 'Cell', 'Dialog', 'Input', 'Menu', 'NavBar', 'Switch', 'Tag']

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
const cdp = await page.context().newCDPSession(page)

/** 等页面上的预览 iframe 都加载完（每个 iframe 里都有设备容器），最多 30 秒 */
async function settle() {
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(
    () => {
      const frames = [...document.querySelectorAll('iframe')]
      return frames.every((f) => f.contentDocument?.readyState === 'complete' && f.contentDocument.querySelector('[data-ddmc-device]'))
    },
    undefined,
    { timeout: 30_000 },
  )
  await page.waitForTimeout(300)
}

async function measure(label) {
  for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage')
  const dom = await cdp.send('Memory.getDOMCounters')
  const heap = await cdp.send('Runtime.getHeapUsage')
  const iframes = await page.evaluate(() => document.querySelectorAll('iframe').length)
  console.log(`${label}\tiframe ${iframes}\t文档 ${dom.documents}\t节点 ${dom.nodes}\t监听 ${dom.jsEventListeners}\tJS 堆 ${(heap.usedSize / 1024 / 1024).toFixed(1)} MB`)
}

await page.goto(`${base}/components/${COMPONENTS[0]}`)
await settle()
await measure(`1 ${COMPONENTS[0]}`)
for (const [i, name] of COMPONENTS.slice(1).entries()) {
  await page.locator(`a[href="/components/${name}"]`).first().click()
  await page.waitForURL(`**/components/${name}`)
  await settle()
  await measure(`${i + 2} ${name}`)
}
await page.locator('a[href="/guides/getting-started"]').first().click()
await page.waitForURL('**/guides/getting-started')
await settle()
await measure('指南 getting-started（没有预览 iframe）')
await browser.close()
