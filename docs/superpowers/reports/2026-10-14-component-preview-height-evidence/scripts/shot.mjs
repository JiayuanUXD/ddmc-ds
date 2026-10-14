// 改前改后对比截图（设计负责人 2026-10-14「组件画布内去掉设备外壳，否则会产生滚动条」）。用法（在仓库根目录，开发服务器已在 DOCS_URL 上跑）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/shot.mjs <标签 before|after> <输出目录>
// 按钮组件页「用法」预览（Button 的 default 示例）：先截一张初始状态，再把鼠标放到预览上滚一下滚轮，等一会儿再截一张，并读出预览 iframe 里文档的滚动事实。
// 「改前」不是旧提交的构建：把 apps/docs/src/preview/PreviewComponent.tsx 临时换回改前（提交 b57cbeb9）的版本跑同一个开发服务器，截完换回来；
// 「改后」是当前的工作区。Playwright 的 Chromium，1280×900、2 倍像素；去掉默认的 --hide-scrollbars，滚动条画不画由浏览器自己决定。
// 仓库根目录按本文件的位置推出来，Playwright 从 apps/docs 的依赖里解析。
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = process.env.DOCS_URL ?? 'http://localhost:5291'
const [LABEL, OUT] = process.argv.slice(2)
if (!LABEL || !OUT) throw new Error('用法：shot.mjs <标签> <输出目录>')
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' })
const page = await context.newPage()
await page.goto(`${DOCS}/components/Button`, { waitUntil: 'load' })
const iframeLocator = page.locator('iframe[title="组件预览"]').first()
await iframeLocator.waitFor()
const frame = await (await iframeLocator.elementHandle()).contentFrame()
await frame.waitForSelector('[data-ddmc-component="Button"]')
await frame.evaluate(() => document.fonts.ready)
// 等 iframe 的高度换成示例上报的内容高度
await page.waitForFunction(() => /^[\d.]+px$/.test(document.querySelector('iframe[title="组件预览"]').style.height))
await page.waitForTimeout(800)

const read = () =>
  frame.evaluate(() => {
    const scroller = document.scrollingElement
    const button = document.querySelector('[data-ddmc-component="Button"]').getBoundingClientRect()
    return { scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight, scrollTop: scroller.scrollTop, buttonTop: Math.round(button.top), buttonBottom: Math.round(button.bottom) }
  })

const card = page.locator('.docs-example-preview').first()
await card.scrollIntoViewIfNeeded()
const initial = await read()
console.log(LABEL, '初始', JSON.stringify(initial))
await card.screenshot({ path: join(OUT, `${LABEL}-button-usage-initial.png`) })

// 把鼠标放在预览中间，滚一下滚轮（向下 100）
const box = await iframeLocator.boundingBox()
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
await page.mouse.wheel(0, 100)
await page.waitForTimeout(500)
const scrolled = await read()
console.log(LABEL, '滚轮之后', JSON.stringify(scrolled))
await card.screenshot({ path: join(OUT, `${LABEL}-button-usage-wheel.png`) })
await browser.close()
