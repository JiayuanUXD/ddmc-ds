// 导出查看器工具条现在的样子（这次不改，供以后决定）：打开 pnpm export 产出的 dist-html/cart.html，截工具条（「状态」「主题」两个原生下拉框、屏宽与楼层轮廓按钮），
// 系统浅色、深色各一张（查看器的主题默认跟随系统），并读出两个下拉框的计算样式。1 倍像素。
// 用法（在仓库根目录，pnpm export 之后）：node docs/superpowers/reports/2026-10-14-docs-polish-evidence/scripts/viewer-shot.mjs <输出目录>
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const [OUT] = process.argv.slice(2)
if (!OUT) throw new Error('用法：viewer-shot.mjs <输出目录>')
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
for (const theme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: theme })
  const page = await context.newPage()
  await page.goto(pathToFileURL(join(ROOT, 'dist-html/cart.html')).href, { waitUntil: 'load' })
  const toolbar = page.locator('[data-viewer-toolbar]')
  await toolbar.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const styles = await page.evaluate(() =>
    [...document.querySelectorAll('[data-viewer-toolbar] select')].map((select) => {
      const s = getComputedStyle(select)
      return { appearance: s.appearance, height: select.getBoundingClientRect().height, borderRadius: s.borderTopLeftRadius, fontSize: s.fontSize, padding: s.padding, background: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopColor}` }
    }),
  )
  console.log(theme, JSON.stringify(styles))
  await toolbar.screenshot({ path: join(OUT, `export-viewer-toolbar-${theme}.png`) })
  await context.close()
}
await browser.close()
