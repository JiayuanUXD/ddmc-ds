// 在真实的文档站外壳里量组件页的每一个示例预览 iframe（设计负责人 2026-10-14「组件画布内去掉设备外壳，否则会产生滚动条」）。
// survey-demos.mjs 是在与 iframe 等价的环境（视口高 = iframe 高）里量每个示例；这里补上最后一环：真实的组件页、真实的 iframe、
// 真实的 postMessage 高度上报，iframe 的高度是 `${示例上报的高度}px`（带小数的高度也在内，如 293.53125px、313.5px）。
// 每个 iframe 量：iframe 高度、里面文档的 scrollingElement.scrollHeight / clientHeight，把 scrollTop 设成 100 再读回来。
// 用法（在仓库根目录，开发服务器已在 DOCS_URL 上跑）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/survey-shell.mjs <输出 JSON 路径> [只测的组件名,...]
// 环境变量：DOCS_URL（默认 http://localhost:5291）、CONCURRENCY（并发页数，默认 3）。
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = process.env.DOCS_URL ?? 'http://localhost:5291'
const OUT = process.argv[2]
if (!OUT) throw new Error('用法：survey-shell.mjs <输出 JSON 路径> [组件名,组件名]')
const ONLY = process.argv[3] ? new Set(process.argv[3].split(',')) : null
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 3)

const browser = await chromium.launch()

// 组件名：从预览入口的导航索引里取（与组件页用的是同一份）
const names = await (async () => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${DOCS}/preview.html?kind=component&name=Button&demo=default`, { waitUntil: 'load' })
  const list = await page.evaluate(async () => {
    const { allContracts } = await import('/src/data/contracts.ts')
    return allContracts.map((c) => c.name)
  })
  await context.close()
  return list
})()
const targets = ONLY ? names.filter((n) => ONLY.has(n)) : names
console.log(`组件页共 ${names.length} 个，本次测 ${targets.length} 个`)

async function measure(context, name) {
  const page = await context.newPage()
  await page.goto(`${DOCS}/components/${name}`, { waitUntil: 'load' })
  // 预览槽：每个示例一个 .docs-preview-device。视口开得够高，全部预览都进「进入视口附近」的范围，再按队列一个个加载
  await page.waitForSelector('.docs-preview-device', { timeout: 60_000 })
  const slots = await page.locator('.docs-preview-device').count()
  await page.waitForFunction(
    (count) => {
      const frames = [...document.querySelectorAll('.docs-preview-device iframe')]
      if (frames.length < count) return false
      // 非骨架：iframe 高度换成示例上报的 px；骨架：高度是设计变量（整屏），等里面的骨架画出来
      return frames.every((f) => {
        const ready = f.contentDocument?.querySelector('[data-ddmc-device]')
        return ready && (/^[\d.]+px$/.test(f.style.height) || f.style.height.startsWith('var('))
      })
    },
    slots,
    { timeout: 90_000, polling: 200 },
  )
  await page.waitForTimeout(800)
  const frames = await page.evaluate(() =>
    [...document.querySelectorAll('.docs-preview-device iframe')].map((frame) => {
      const doc = frame.contentDocument
      const scroller = doc.scrollingElement
      const before = { scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight }
      scroller.scrollTop = 100
      const scrollTop = scroller.scrollTop
      scroller.scrollTop = 0
      const rect = frame.getBoundingClientRect()
      const device = doc.querySelector('[data-ddmc-device]').getBoundingClientRect()
      return {
        title: frame.title,
        src: decodeURIComponent(frame.getAttribute('src') ?? ''),
        styleHeight: frame.style.height,
        frameHeight: rect.height,
        frameClientHeight: frame.clientHeight,
        ...before,
        scrollTopAfterSet: scrollTop,
        deviceHeight: device.height,
      }
    }),
  )
  await page.close()
  return { name, slots, frames }
}

const results = new Array(targets.length)
let next = 0
async function worker() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 6000 }, colorScheme: 'light', reducedMotion: 'reduce' })
  while (next < targets.length) {
    const index = next++
    try {
      results[index] = await measure(context, targets[index])
    } catch (error) {
      results[index] = { name: targets[index], failed: String(error).split('\n')[0] }
      console.log(`失败 ${targets[index]}：${results[index].failed}`)
    }
  }
  await context.close()
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
await browser.close()

writeFileSync(OUT, `${JSON.stringify(results, null, 2)}\n`)
const frames = results.flatMap((r) => (r.frames ?? []).map((f) => ({ name: r.name, ...f })))
const scrollable = frames.filter((f) => f.scrollHeight > f.frameClientHeight)
const moved = frames.filter((f) => f.scrollTopAfterSet !== 0)
console.log(`组件页 ${results.length} 个（失败 ${results.filter((r) => r.failed).length}），示例预览 iframe 共 ${frames.length} 个；文档比 iframe 高：${scrollable.length} 个；scrollTop 设 100 读回非 0：${moved.length} 个`)
