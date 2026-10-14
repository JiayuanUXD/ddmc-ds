// 改前改后截图（设计负责人 2026-10-14：去掉组件页面内的搜索、去掉「页面」的白色背景、下拉框的样式修复一下）。
// 用法（在仓库根目录，开发服务器已在 DOCS_URL 上跑）：
//   node docs/superpowers/reports/2026-10-14-docs-polish-evidence/scripts/shot.mjs <标签 before|after> <输出目录>
// 「改前」是基线提交 014d2115 的工作区跑的开发服务器，「改后」是实现之后的工作区；Playwright 的 Chromium，1 倍像素。
// 截这些：设计变量·颜色页顶部（浅色）；页面详情 /pages/cart（浅、深，整页）；页面总览 /pages（浅、深，视口）；
// 三处下拉框（页面详情「状态」、动效页「时长」「缓动」）的特写，平时与键盘焦点各一张（浅、深）；窄视口（390）页面详情（浅色，整页）；
// 全站搜索 #515151 与 515151 的结果（评审修复时加的，搜索弹窗）。评审修复的「改前」是提交 7450b4fe 的实现，「改后」是评审修复之后。
// 仓库根目录按本文件的位置推出来，Playwright 从 apps/docs 的依赖里解析。
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { chromium } = createRequire(join(ROOT, 'apps/docs/package.json'))('playwright')
const DOCS = process.env.DOCS_URL ?? 'http://localhost:5293'
const [LABEL, OUT] = process.argv.slice(2)
if (!LABEL || !OUT) throw new Error('用法：shot.mjs <标签> <输出目录>')
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()

async function open(path, { theme = 'light', width = 1280, height = 900 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme })
  await context.addInitScript((mode) => localStorage.setItem('ddmc-docs:theme', mode), theme)
  const page = await context.newPage()
  await page.goto(`${DOCS}${path}`, { waitUntil: 'load' })
  await page.locator('[data-docs-article] h1').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  return { page, close: () => context.close() }
}

/** 等某个 iframe 里的页面画出来（有组件根节点） */
async function waitFrame(page, selector) {
  const handle = await page.locator(selector).first().elementHandle()
  const frame = await handle.contentFrame()
  await frame.waitForSelector('[data-ddmc-component]', { timeout: 60_000 })
  await frame.evaluate(() => document.fonts.ready)
}

/** 元素四周各放宽 pad 像素的截图区域（不超出页面） */
async function padded(page, locator, pad = 12) {
  const box = await locator.boundingBox()
  return { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 }
}

/** 用键盘把焦点放到这个控件上（先程序聚焦再 Shift+Tab、Tab，让 :focus-visible 按键盘焦点算） */
async function keyboardFocus(page, locator) {
  await locator.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
}

const shots = []
const save = (name) => {
  const file = join(OUT, `${LABEL}-${name}.png`)
  shots.push(file)
  return file
}

// 1. 设计变量·颜色页顶部（浅色）
{
  const { page, close } = await open('/tokens/color', { height: 600 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: save('tokens-color-top'), clip: { x: 0, y: 0, width: 1280, height: 420 } })
  await close()
}

// 2. 页面详情（浅、深，整页）与 3. 页面总览（浅、深，视口）
for (const theme of ['light', 'dark']) {
  {
    const { page, close } = await open('/pages/cart', { theme, height: 1000 })
    await waitFrame(page, 'iframe[title="页面预览"]')
    await page.waitForTimeout(800)
    await page.screenshot({ path: save(`page-detail-${theme}`), fullPage: true })
    await close()
  }
  {
    const { page, close } = await open('/pages', { theme, height: 1000 })
    await page.waitForFunction(() => document.querySelectorAll('.docs-page-thumb-frame').length >= 3, null, { timeout: 60_000 })
    for (let i = 0; i < 3; i++) await waitFrame(page, `.docs-overview-card:nth-child(${i + 1}) .docs-page-thumb-frame`)
    await page.waitForTimeout(1000)
    await page.screenshot({ path: save(`pages-overview-${theme}`) })
    await close()
  }
}

// 4. 三处下拉框特写：平时、键盘焦点（浅、深）
for (const theme of ['light', 'dark']) {
  {
    const { page, close } = await open('/pages/cart', { theme })
    const select = page.locator('[data-docs-article] select').first()
    const label = page.locator('[data-docs-article] label:has(select)').first()
    await select.waitFor()
    await page.screenshot({ path: save(`select-page-state-${theme}`), clip: await padded(page, label) })
    await keyboardFocus(page, select)
    await page.screenshot({ path: save(`select-page-state-${theme}-focus`), clip: await padded(page, label) })
    await close()
  }
  {
    const { page, close } = await open('/tokens/motion', { theme })
    const selects = page.locator('[data-docs-article] select')
    await selects.first().waitFor()
    // 时长、缓动两个下拉与「播放」按钮所在的那一行
    const row = selects.first().locator('xpath=ancestor::div[1]')
    await page.screenshot({ path: save(`select-motion-${theme}`), clip: await padded(page, row) })
    await keyboardFocus(page, selects.nth(0))
    await page.screenshot({ path: save(`select-motion-${theme}-focus-duration`), clip: await padded(page, row) })
    await keyboardFocus(page, selects.nth(1))
    await page.screenshot({ path: save(`select-motion-${theme}-focus-easing`), clip: await padded(page, row) })
    await close()
  }
}

// 5. 窄视口（390 宽）页面详情（浅色，整页）：顺带记下整页与舞台的横向滚动事实
{
  const { page, close } = await open('/pages/cart', { width: 390, height: 844 })
  await waitFrame(page, 'iframe[title="页面预览"]')
  await page.waitForTimeout(800)
  const facts = await page.evaluate(() => {
    const frame = document.querySelector('.docs-page-frame')
    const box = frame.getBoundingClientRect()
    return {
      pageScrollWidth: document.documentElement.scrollWidth,
      pageClientWidth: document.documentElement.clientWidth,
      frameLeft: box.left,
      frameWidth: box.width,
      frameScrollWidth: frame.scrollWidth,
      frameClientWidth: frame.clientWidth,
    }
  })
  console.log(LABEL, '窄视口', JSON.stringify(facts))
  await page.screenshot({ path: save('page-detail-narrow'), fullPage: true })
  await close()
}

// 6. 全站搜索按取值找设计变量（评审修复起加的）：#515151 与不带 # 的 515151，截搜索弹窗（浅色）
for (const [name, query] of [
  ['search-hex', '#515151'],
  ['search-hex-bare', '515151'],
]) {
  const { page, close } = await open('/tokens/color', { height: 900 })
  await page.keyboard.press('Meta+k')
  const input = page.getByRole('combobox', { name: '搜索文档' })
  await input.fill(query)
  await page.waitForTimeout(500)
  await page.locator('.docs-search-panel').screenshot({ path: save(name) })
  await close()
}

await browser.close()
console.log(shots.map((f) => f.replace(ROOT, '')).join('\n'))
