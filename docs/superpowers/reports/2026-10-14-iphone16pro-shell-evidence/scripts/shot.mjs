// 手机外壳换成 iPhone 16 Pro 外观、去掉灵动岛（设计负责人 2026-10-14）的改前改后截图。用法（在仓库根目录）：
//   1. pnpm docs:build，然后在 apps/docs 下 vite preview --port 5197 --host 127.0.0.1；
//   2. pnpm export（产物在 dist-html/）；
//   3. node docs/superpowers/reports/2026-10-14-iphone16pro-shell-evidence/scripts/shot.mjs <before|after> [输出目录]
// 仓库根目录按本文件的位置推出来，Playwright 从 apps/docs 的依赖里解析；输出目录默认是证据目录的 screenshots/，文件名带 -before / -after。
// 写法沿用上一轮（2026-10-13-phone-shell-evidence/scripts/shot.mjs）：Playwright Chromium，1280 宽、2 倍像素，无损 PNG；
// 文档站页面详情与页面总览各截浅色、深色一张（外壳的深浅色切换写 <html data-theme>），导出查看器截宽视口（1280，画外壳）与窄视口（390，不画外壳）首页；
// 另截页面详情外壳顶部的局部（状态栏一带），看刘海、灵动岛的变化。每张都等页面预览真的画出来（iframe 里有页面骨架）再截，并打印量到的尺寸、颜色与胶囊的可见性。
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const TAG = process.argv[2]
if (TAG !== 'before' && TAG !== 'after') throw new Error('第一个参数是 before 或 after')
const OUT = process.argv[3] ?? fileURLToPath(new URL('../screenshots/', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = 'http://127.0.0.1:5197'
const browser = await chromium.launch()

async function docsPage(path, theme, height) {
  const context = await browser.newContext({ viewport: { width: 1280, height }, deviceScaleFactor: 2, colorScheme: 'light' })
  const page = await context.newPage()
  await page.goto(`${DOCS}${path}`, { waitUntil: 'networkidle' })
  await page.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
  return { context, page }
}

/** 等这些 iframe 里的页面骨架都画出来 */
async function waitForPages(page, selector, count) {
  await page.waitForFunction(
    ([sel, n]) => {
      const frames = [...document.querySelectorAll(sel)].slice(0, n)
      return frames.length === n && frames.every((f) => f.contentDocument?.querySelector('[data-ddmc-template]'))
    },
    [selector, count],
    { timeout: 60_000 },
  )
  await page.waitForTimeout(1500)
}

/** 状态栏的灵动岛胶囊：改前没有 data-part 标记，按结构取（状态栏第二个子节点里的那一块） */
const PILL_PROBE = `(doc) => {
  const bar = doc.querySelector('[data-ddmc-component="StatusBar"]')
  if (!bar) return null
  const pill = bar.querySelector('[data-part="dynamic-island"]') ?? bar.children[1]?.firstElementChild
  const r = pill.getBoundingClientRect()
  const time = bar.querySelector('span').getBoundingClientRect()
  return { visibility: getComputedStyle(pill).visibility, pill: [r.left, r.top, r.width, r.height], timeLeft: time.left, iconsLeft: bar.children[2].getBoundingClientRect().left }
}`

for (const theme of ['light', 'dark']) {
  // 页面详情：舞台里的手机外壳（首页）
  {
    const { context, page } = await docsPage('/pages/home', theme, 1200)
    await waitForPages(page, 'iframe[title="页面预览"]', 1)
    const info = await page.evaluate((probe) => {
      const shell = document.querySelector('[data-ddmc-device-shell]')
      const frame = document.querySelector('iframe[title="页面预览"]')
      const style = (el) => getComputedStyle(el)
      const body = shell.querySelector('[data-part="body"]')
      return {
        theme: document.documentElement.dataset.theme,
        src: frame.getAttribute('src'),
        stage: style(document.querySelector('.docs-page-frame')).backgroundColor,
        body: style(body).backgroundColor,
        edge: style(body).borderTopColor,
        bezel: style(body).paddingTop,
        edgeWidth: style(body).borderTopWidth,
        bodyRadius: style(body).borderTopLeftRadius,
        screenRadius: style(shell.querySelector('[data-part="screen"]')).borderTopLeftRadius,
        notch: shell.querySelectorAll('[data-part="notch"]').length,
        buttons: [...shell.querySelectorAll('[data-part="button"]')].map((b) => `${b.dataset.button}/${b.dataset.side}`),
        shell: [shell.offsetWidth, shell.offsetHeight],
        iframe: [frame.clientWidth, frame.clientHeight],
        statusBar: new Function(`return ${probe}`)()(frame.contentDocument),
      }
    }, PILL_PROBE)
    console.log(`page-detail ${theme}`, JSON.stringify(info))
    await page.locator('.docs-page-frame').screenshot({ path: `${OUT}/docs-page-detail-${theme}-${TAG}.png` })
    if (theme === 'light') {
      // 外壳顶部局部：机身上沿到状态栏下面一点（外壳左上角起，宽度是整个外壳、高 120）
      const box = await page.locator('[data-ddmc-device-shell]').boundingBox()
      await page.screenshot({ path: `${OUT}/docs-page-detail-top-${TAG}.png`, clip: { x: box.x, y: box.y, width: box.width, height: 120 } })
    }
    await context.close()
  }
  // 页面总览：整个卡片网格（视口放得下整个网格，不滚动——滚动的话吸顶的顶部栏会盖在第一行卡片上）
  {
    const { context, page } = await docsPage('/pages', theme, 2300)
    await waitForPages(page, '.docs-page-thumb iframe', 7)
    const info = await page.evaluate((probe) => {
      const thumbs = [...document.querySelectorAll('.docs-page-thumb')]
      const shell = thumbs[0].querySelector('[data-ddmc-device-shell]')
      const frame = thumbs[0].querySelector('iframe')
      return {
        theme: document.documentElement.dataset.theme,
        src: frame.getAttribute('src') ?? frame.dataset.previewSrc,
        thumbHeights: [...new Set(thumbs.map((t) => Math.round(t.getBoundingClientRect().height)))],
        scale: shell.getBoundingClientRect().width / shell.offsetWidth,
        shell: [shell.offsetWidth, shell.offsetHeight],
        statusBar: new Function(`return ${probe}`)()(frame.contentDocument),
      }
    }, PILL_PROBE)
    console.log(`pages-overview ${theme}`, JSON.stringify(info))
    await page.locator('.docs-overview-grid').screenshot({ path: `${OUT}/docs-pages-overview-${theme}-${TAG}.png` })
    await context.close()
  }
}

// 导出查看器：宽视口（画外壳）与窄视口（参考机型 390，不画外壳）的首页
for (const { name, viewport, fullPage } of [
  { name: 'export-viewer-home', viewport: { width: 1280, height: 1000 }, fullPage: true },
  { name: 'export-viewer-home-390', viewport: { width: 390, height: 844 }, fullPage: false },
]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: 'light' })
  const page = await context.newPage()
  await page.goto(`file://${join(ROOT, 'dist-html/home.html')}`, { waitUntil: 'load' })
  await page.locator('[data-ddmc-template]').first().waitFor({ state: 'visible' })
  await page.waitForTimeout(1500)
  const info = await page.evaluate((probe) => {
    const shell = document.querySelector('[data-ddmc-device-shell]')
    return {
      shells: document.querySelectorAll('[data-ddmc-device-shell]').length,
      shell: shell ? [shell.offsetWidth, shell.offsetHeight] : null,
      screen: shell ? shell.querySelector('[data-part="screen"]').getBoundingClientRect().width : null,
      notch: document.querySelectorAll('[data-part="notch"]').length,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      statusBar: new Function(`return ${probe}`)()(document),
    }
  }, PILL_PROBE)
  console.log(`${name}`, JSON.stringify(info))
  await page.screenshot({ path: `${OUT}/${name}-${TAG}.png`, fullPage })
  await context.close()
}

await browser.close()
