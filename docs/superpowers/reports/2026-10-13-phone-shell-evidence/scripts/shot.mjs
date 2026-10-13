// 手机外壳证据截图（设计负责人 2026-10-13）。用法（在仓库根目录）：
//   1. pnpm docs:build，然后在 apps/docs 下 vite preview --port 5193 --host 127.0.0.1；
//   2. pnpm export（产物在 dist-html/）；
//   3. node docs/superpowers/reports/2026-10-13-phone-shell-evidence/scripts/shot.mjs [输出目录]
// 仓库根目录按本文件的位置推出来（评审 M7：原来写死了本机工作树的绝对路径），Playwright 从 apps/docs 的依赖里解析；输出目录默认是证据目录本身。
// Playwright Chromium，1280 宽、2 倍像素，无损 PNG。文档站页面详情与页面总览各截浅色、深色一张（外壳的深浅色切换写 <html data-theme>），
// 导出查看器截首页（查看器主题跟随系统，浏览器上下文是浅色），另截一张手机宽度（390）的（评审 I1：窄视口不画外壳）。每张都等页面预览真的画出来（iframe 里有页面骨架）再截。
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const OUT = process.argv[2] ?? fileURLToPath(new URL('../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = 'http://127.0.0.1:5193'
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

for (const theme of ['light', 'dark']) {
  // 页面详情：舞台里的手机外壳（首页）
  {
    const { context, page } = await docsPage('/pages/home', theme, 1200)
    await waitForPages(page, 'iframe[title="页面预览"]', 1)
    const info = await page.evaluate(() => {
      const shell = document.querySelector('[data-ddmc-device-shell]')
      const frame = document.querySelector('iframe[title="页面预览"]')
      const style = (el) => getComputedStyle(el)
      return {
        theme: document.documentElement.dataset.theme,
        stage: style(document.querySelector('.docs-page-frame')).backgroundColor,
        body: style(shell.querySelector('[data-part="body"]')).backgroundColor,
        edge: style(shell.querySelector('[data-part="body"]')).borderTopColor,
        button: style(shell.querySelector('[data-part="button"]')).backgroundColor,
        shell: [shell.offsetWidth, shell.offsetHeight],
        iframe: [frame.clientWidth, frame.clientHeight],
      }
    })
    console.log(`page-detail ${theme}`, JSON.stringify(info))
    await page.locator('.docs-page-frame').screenshot({ path: `${OUT}/docs-page-detail-${theme}.png` })
    await context.close()
  }
  // 页面总览：整个卡片网格（视口放得下整个网格，不滚动——滚动的话吸顶的顶部栏会盖在第一行卡片上）
  {
    const { context, page } = await docsPage('/pages', theme, 2300)
    await waitForPages(page, '.docs-page-thumb iframe', 7)
    const info = await page.evaluate(() => {
      const thumbs = [...document.querySelectorAll('.docs-page-thumb')]
      const shell = thumbs[0].querySelector('[data-ddmc-device-shell]')
      return {
        theme: document.documentElement.dataset.theme,
        thumbHeights: [...new Set(thumbs.map((t) => Math.round(t.getBoundingClientRect().height)))],
        scale: shell.getBoundingClientRect().width / shell.offsetWidth,
      }
    })
    console.log(`pages-overview ${theme}`, JSON.stringify(info))
    await page.locator('.docs-overview-grid').screenshot({ path: `${OUT}/docs-pages-overview-${theme}.png` })
    await context.close()
  }
}

// 导出查看器：首页（整个视口，含工具条）
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light' })
  const page = await context.newPage()
  await page.goto(`file://${join(ROOT, 'dist-html/home.html')}`, { waitUntil: 'load' })
  await page.locator('[data-ddmc-template]').first().waitFor({ state: 'visible' })
  await page.waitForTimeout(1500)
  const info = await page.evaluate(() => {
    const shell = document.querySelector('[data-ddmc-device-shell]')
    return { shell: [shell.offsetWidth, shell.offsetHeight], screen: shell.querySelector('[data-part="screen"]').getBoundingClientRect().width }
  })
  console.log('export-viewer', JSON.stringify(info))
  await page.screenshot({ path: `${OUT}/export-viewer-home.png`, fullPage: true })
  await context.close()
}

// 评审 I1：手机宽度（参考机型 390）打开导出页，不画外壳、没有横向滚动
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' })
  const page = await context.newPage()
  await page.goto(`file://${join(ROOT, 'dist-html/home.html')}`, { waitUntil: 'load' })
  await page.locator('[data-ddmc-template]').first().waitFor({ state: 'visible' })
  await page.waitForTimeout(1500)
  const info = await page.evaluate(() => ({
    shells: document.querySelectorAll('[data-ddmc-device-shell]').length,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  console.log('export-viewer 390', JSON.stringify(info))
  await page.screenshot({ path: `${OUT}/export-viewer-home-390.png` })
  await context.close()
}

await browser.close()
