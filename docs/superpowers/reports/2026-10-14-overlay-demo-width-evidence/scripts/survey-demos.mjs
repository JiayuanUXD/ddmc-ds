// 逐个示例的预览测量（设计负责人 2026-10-14「组件画布内去掉设备外壳，否则会产生滚动条」）。
// 对文档站里每一个组件示例（ui / biz / blocks 全部，含骨架），在与示例卡片里的预览 iframe 等价的环境里量：
//   - 示例上报的内容高度（PreviewComponent 里 measureRef 的高度，postMessage 发给外壳的那个数）；
//   - 把视口高设成这个高度（= ExampleCard 给 iframe 的高度；骨架是整屏 844）之后，文档能不能滚：
//     scrollingElement.scrollHeight / clientHeight，以及把 scrollTop 设成 100 再读回来；
//   - 设备容器（[data-ddmc-device]）的实际尺寸、有没有横向溢出；
//   - 以最外层设备容器为定位基准的绝对定位元素（改前它们的 bottom/top 相对 844 高的容器算，改后相对内容高度的容器算）；
//   - 示例里每个元素的几何（相对设备容器左上角的 x、y、宽、高，量到 1/100 像素）逐个记下来，算一个摘要，改前改后逐个示例比——
//     骨架量设备容器里的全部元素，其余示例量预览入口量高度的那个盒子（measureRef）里的全部后代（盒子本身不算：改后它把楼层的外边距收进了自己里面）；
//   - 里面再包一层整屏设备容器的示例（弹窗类，devices 有两个）：里面那一层相对视口的位置与尺寸（innerDevice：x、y、宽、高），看遮罩四周有没有留白；
//   - 视口大小的截图（无损 PNG，逐像素对比改前改后用）。
// （本文件拷自 component-preview-height-evidence/scripts/survey-demos.mjs，只加了 innerDevice 这一项测量与默认端口，其余原样。）
// 环境变量：DOCS_URL（默认 http://localhost:5293）、CONCURRENCY（并发页数，默认 4）、PAD_TO_SCREEN=1（对照实验，见下面截图前的注释）。
// 用法（在仓库根目录，开发服务器已在 DOCS_URL 上跑）：
//   node docs/superpowers/reports/2026-10-14-overlay-demo-width-evidence/scripts/survey-demos.mjs <输出目录> [只测的组件名,...]
// 输出目录里写 survey.json、geometry.json（每个示例每个元素的几何，对不上时用来定位）和 shots/<组件>__<示例>.png。改前、改后各跑一次（同一个脚本、同一个开发服务器地址），再用 compare-surveys.mjs 对比。
// 仓库根目录按本文件的位置推出来，Playwright 从 apps/docs 的依赖里解析。
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = process.env.DOCS_URL ?? 'http://localhost:5293'
const OUT = process.argv[2]
if (!OUT) throw new Error('用法：survey-demos.mjs <输出目录> [组件名,组件名]')
const ONLY = process.argv[3] ? new Set(process.argv[3].split(',')) : null
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 4)
mkdirSync(join(OUT, 'shots'), { recursive: true })

const browser = await chromium.launch()

// 参考机型尺寸从设计变量的构建产物里读（packages/tokens/dist/tokens.json 的 layout.screen.*），不在脚本里写数字
const tokenList = JSON.parse(readFileSync(join(ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')).tokens
const screenToken = (path) => Number.parseFloat(tokenList.find((t) => t.path === path).value)
const SCREEN = { width: screenToken('layout.screen.width'), height: screenToken('layout.screen.height') }

// 1. 枚举全部示例
const list = await (async () => {
  const context = await browser.newContext({ viewport: { width: SCREEN.width, height: SCREEN.height } })
  const page = await context.newPage()
  await page.goto(`${DOCS}/preview.html?kind=component&name=Button&demo=default`, { waitUntil: 'load' })
  const items = await page.evaluate(async () => {
    const { allDemos } = await import('/src/data/demos.ts')
    const { allContracts, isTemplateContract } = await import('/src/data/contracts.ts')
    const layers = new Map(allContracts.map((c) => [c.name, c.layer]))
    return Object.entries(allDemos).flatMap(([name, demos]) =>
      demos.map((d) => ({ name, demo: d.name, label: d.label, layer: layers.get(name) ?? null, isTemplate: isTemplateContract(name) })),
    )
  })
  await context.close()
  return items
})()
const targets = ONLY ? list.filter((i) => ONLY.has(i.name)) : list
console.log(`示例共 ${list.length} 个，本次测 ${targets.length} 个，参考机型 ${SCREEN.width}×${SCREEN.height}`)

// 2. 逐个测量
async function measure(context, item) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => {
    window.__heights = []
    window.addEventListener('message', (event) => {
      if (event.data?.type === 'ddmc-preview-height') window.__heights.push(event.data.height)
    })
  })
  await page.setViewportSize({ width: SCREEN.width, height: SCREEN.height })
  const url = `${DOCS}/preview.html?${new URLSearchParams({ kind: 'component', name: item.name, demo: item.demo })}`
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForSelector('[data-ddmc-device]', { timeout: 30_000 })
  // 字体、图片都加载完再量（图片没解码完时截图会有几个像素的差别，改前改后对比就分不出是噪声还是真的变了）
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((img) => (img.complete ? undefined : new Promise((resolve) => (img.onload = img.onerror = resolve)))))
  })
  await page.waitForTimeout(1200)

  const at844 = await page.evaluate(() => {
    const se = document.scrollingElement
    return { scrollHeight: se.scrollHeight, clientHeight: se.clientHeight, heights: [...window.__heights] }
  })
  // 示例卡片给 iframe 的高度：骨架整屏，其余取示例上报的内容高度（没上报过就用最小高度，这里记 null）
  const reported = at844.heights.at(-1) ?? null
  const frameHeight = item.isTemplate ? SCREEN.height : reported === null ? SCREEN.height : Math.round(reported)
  await page.setViewportSize({ width: SCREEN.width, height: frameHeight })
  await page.waitForTimeout(300)

  const info = await page.evaluate((isTemplate) => {
    const se = document.scrollingElement
    const devices = [...document.querySelectorAll('[data-ddmc-device]')]
    const outer = devices[0]
    const outerRect = outer.getBoundingClientRect()
    const positioned = [...outer.querySelectorAll('*')]
      .filter((el) => getComputedStyle(el).position === 'absolute' && el.offsetParent === outer)
      .map((el) => {
        const r = el.getBoundingClientRect()
        const cs = getComputedStyle(el)
        return {
          tag: el.tagName.toLowerCase(),
          marker: el.getAttribute('data-ddmc-component') ?? el.getAttribute('data-ddmc-block') ?? el.getAttribute('data-ddmc-template') ?? '',
          cls: String(el.className).slice(0, 80),
          top: Math.round(r.top - outerRect.top),
          bottom: Math.round(outerRect.bottom - r.bottom),
          height: Math.round(r.height),
          cssTop: cs.top,
          cssBottom: cs.bottom,
        }
      })
    const innerRect = devices[1]?.getBoundingClientRect()
    const innerDevice = innerRect ? [innerRect.left, innerRect.top, innerRect.width, innerRect.height].map((n) => Math.round(n * 100) / 100) : null
    const fixed = [...outer.querySelectorAll('*')].filter((el) => getComputedStyle(el).position === 'fixed').length
    const geometryRoot = isTemplate ? outer : outer.firstElementChild
    const round = (n) => Math.round(n * 100) / 100
    const geometry = [...geometryRoot.querySelectorAll('*')].map((el, index) => {
      const r = el.getBoundingClientRect()
      return [index, el.tagName, round(r.left - outerRect.left), round(r.top - outerRect.top), round(r.width), round(r.height)]
    })
    se.scrollTop = 100
    const scrollTopAfterSet = se.scrollTop
    se.scrollTop = 0
    return {
      scrollHeight: se.scrollHeight,
      clientHeight: se.clientHeight,
      scrollWidth: se.scrollWidth,
      clientWidth: se.clientWidth,
      scrollTopAfterSet,
      deviceCount: devices.length,
      innerDevice,
      outerDevice: [Math.round(outerRect.width * 100) / 100, Math.round(outerRect.height * 100) / 100],
      positionedToOuterDevice: positioned,
      fixedInDevice: fixed,
      geometry,
      heightsAfter: [...window.__heights],
    }
  }, item.isTemplate)
  // 对照实验：给改后的文档在设备容器下面补一块空白，让文档重新和改前一样「比 iframe 高、能滚」（补到整屏高），再截图。
  // 改前改后的截图有几个像素的差别时，用它判断差别是来自版面，还是来自「根文档能不能滚」这件事本身带来的栅格化差异（滚动层的抗锯齿、图块边界）
  if (process.env.PAD_TO_SCREEN === '1' && frameHeight < SCREEN.height) {
    await page.evaluate((pad) => {
      const filler = document.createElement('div')
      filler.style.height = `${pad}px`
      document.body.appendChild(filler)
    }, SCREEN.height - frameHeight)
    await page.waitForTimeout(300)
  }
  const file = `${item.name}__${item.demo}.png`
  await page.screenshot({ path: join(OUT, 'shots', file), animations: 'disabled' })
  await page.close()
  const { geometry, ...rest } = info
  geometries[`${item.name}/${item.demo}`] = geometry
  return { ...item, reported, frameHeight, at844, ...rest, geometryCount: geometry.length, geometryDigest: createHash('sha1').update(JSON.stringify(geometry)).digest('hex'), errors, shot: file }
}

const results = new Array(targets.length)
const geometries = {}
let next = 0
async function worker() {
  const context = await browser.newContext({ viewport: { width: SCREEN.width, height: SCREEN.height }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' })
  while (next < targets.length) {
    const index = next++
    try {
      results[index] = await measure(context, targets[index])
    } catch (error) {
      results[index] = { ...targets[index], failed: String(error) }
      console.log(`失败 ${targets[index].name}/${targets[index].demo}：${error}`)
    }
  }
  await context.close()
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
await browser.close()

writeFileSync(join(OUT, 'survey.json'), `${JSON.stringify({ screen: SCREEN, results }, null, 2)}\n`)
writeFileSync(join(OUT, 'geometry.json'), JSON.stringify(geometries))
const scrollable = results.filter((r) => !r.failed && r.scrollHeight > r.clientHeight)
const scrolled = results.filter((r) => !r.failed && r.scrollTopAfterSet !== 0)
console.log(`完成 ${results.length} 个；失败 ${results.filter((r) => r.failed).length}；文档比 iframe 高（能滚）${scrollable.length}；scrollTop 设 100 读回非 0：${scrolled.length}`)
