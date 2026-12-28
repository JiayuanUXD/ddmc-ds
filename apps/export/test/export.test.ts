// 导出集成测试（node 环境）：真实跑一次 `product-detail` 的构建（写到临时目录，不落进仓库），
// 再用 `playwright` 包的 `chromium`（不是 Vitest 浏览器模式）直接打开导出的 `file://` 文件，
// 覆盖任务简报 §4 的四个场景。用的是 playwright 原生 API（`locator.isVisible()`/`waitFor()` 等），
// 不是 `@playwright/test` 的 `expect(locator).toBeVisible()`——本包只装了 `playwright`。
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, type Browser, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { values } from '@ddmc-ds/tokens'
import { cssVarFromPathSegments } from '@ddmc-ds/tokens/path-utils'
import sharp from 'sharp'
import { customPropertyDeclarations, pruneHtmlCustomProperties, tokenPathVariables } from '../scripts/css-variables.js'
import { buildPage, noticesFileName, type PageBuildResult } from '../scripts/export.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
// 与 apps/export/scripts/export.ts 的预算保持一致：单文件 2.2 MB，设计负责人 2026-09-30 决定（复验收报告 §1.1 D-5；
// 原为 2 MB，修复波首页迁到 PrimaryTemplate 后实测 2125 KB 超出旧预算）。
const MAX_BYTES = 2.2 * 1024 * 1024

/** 参考机型（layout.screen）与手机外壳屏幕边缘到机身外沿的宽度（黑边 + 机身边缘），都取自设计变量，不写死数字 */
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const shellFrame = () => Number.parseFloat(values.deviceShell.bezelWidth) + Number.parseFloat(values.deviceShell.edgeWidth)
/** 桌面窗口（不是参考机型，只用来确认宽视口下画外壳） */
const DESKTOP = { width: 1440, height: 900 }

/** 整页截图（含视口以外的部分，1 倍像素），按文档坐标取色 */
async function fullPagePixels(page: Page): Promise<(x: number, y: number) => string> {
  const { data, info } = await sharp(await page.screenshot({ fullPage: true })).raw().toBuffer({ resolveWithObject: true })
  return (x, y) => {
    const offset = (Math.round(y) * info.width + Math.round(x)) * info.channels
    return `rgb(${data[offset]}, ${data[offset + 1]}, ${data[offset + 2]})`
  }
}

/**
 * 第三方许可声明（接手整修 B 第 3 项）：导出的单文件 HTML 带着 React、react-dom、antd-mobile 等第三方代码，许可证要求随代码附上声明。
 * 每个导出页面旁边放一份 `<id>.third-party-notices.txt`，由构建的模块图生成（复用 apps/docs/scripts/third-party-notices.ts）。
 * 按「====」分隔线切成每个包一段：{ heading: 'react 19.x.y', name: 'react', body }
 */
function noticeSections(text: string): { heading: string; name: string; body: string }[] {
  return text
    .split(/^={20,}$/m)
    .slice(1)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const heading = chunk.split('\n')[0]!
      return { heading, name: heading.replace(/ \d[^ ]*$/, ''), body: chunk }
    })
}

/** 导出页的声明：真实打包进去的包都在、带许可证全文；第一方的包与只在 Node 里跑的构建工具不在 */
function expectExportNotices(result: PageBuildResult, pageId: string): void {
  expect(result.noticesFile, '构建结果要给出声明文件的路径').toBe(join(result.file, '..', noticesFileName(pageId)))
  expect(existsSync(result.noticesFile), `${noticesFileName(pageId)} 要和 ${pageId}.html 放在同一个目录`).toBe(true)
  const text = readFileSync(result.noticesFile, 'utf8')
  const header = text.slice(0, text.search(/^={20,}$/m))
  expect(header, '开头写明这是哪一页的声明').toContain(`${pageId}.html`)
  expect(header, '不能沿用文档站的标题').not.toContain('docs site')
  const sections = noticeSections(text)
  const names = new Set(sections.map((s) => s.name))
  // tailwindcss：开发依赖，但 @ddmc-ds/ui/styles.css 的 @import 'tailwindcss' 让它的预设样式与工具类进了产物 CSS（导出页的 CSS 经压缩后
  // 横幅不在文件开头、被压掉了，只看最终产物会漏掉它）
  for (const name of ['react', 'react-dom', 'antd-mobile', 'tailwindcss']) expect(names.has(name), `${name} 打包进了 ${pageId}.html，应该在声明里`).toBe(true)
  for (const name of ['react', 'react-dom']) {
    const version = (JSON.parse(readFileSync(join(APP_ROOT, 'node_modules', name, 'package.json'), 'utf8')) as { version: string }).version
    expect(names.has(name) && sections.find((s) => s.name === name)!.heading, `${name} 的标题带安装的版本`).toBe(`${name} ${version}`)
    expect(text, `${name} 的许可证全文（LICENSE 原文）要完整出现`).toContain(readFileSync(join(APP_ROOT, 'node_modules', name, 'LICENSE'), 'utf8').trim())
  }
  for (const section of sections) {
    expect(/License: \S+/.test(section.body), `${section.heading} 要写许可证`).toBe(true)
    expect(/^\[[^\]]+\]$/m.test(section.body) || section.body.includes('ships no license file'), `${section.heading} 要有许可证原文或写明没有许可证文件`).toBe(true)
  }
  for (const name of [...names]) expect(name.startsWith('@ddmc-ds/'), `第一方的包 ${name} 不是第三方`).toBe(false)
  for (const name of ['vite', 'sharp', 'playwright', 'typescript', 'tsx', 'vite-plugin-singlefile', '@vitejs/plugin-react']) {
    expect(names.has(name), `${name} 只在构建时用，没有进 ${pageId}.html`).toBe(false)
  }
  expect(text).toContain(`${sections.length} package`)
}

/**
 * 只内联用到的 CSS 变量（组件暗黑模式 D5，主会话补充说明 D5-notes.md 裁定 3）：buildPage 把产物里没用到的自定义属性声明删掉了（scripts/css-variables.ts）。
 * 在真实产物上核对：确实删掉了一些；删完没有新增悬空引用（var(--x) 引用了却没有声明的，只能是删之前就悬空的）；JS 里出现的变量（vars 映射、读写行内样式）
 * 只要原来声明过就还声明着；删掉的名字不再有声明。
 */
function expectPrunedVariables(result: PageBuildResult): void {
  const html = readFileSync(result.file, 'utf8')
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  const js = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')
  const declared = new Set(customPropertyDeclarations(css).map((d) => d.name))
  const referenced = new Set([...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]!))
  const { removed, removedBytes, declaredBefore, danglingBefore } = result.cssVariables
  expect(removed.length, '删掉了没用到的变量声明').toBeGreaterThan(0)
  expect(removedBytes, '删掉的字节数').toBeGreaterThan(0)
  expect([...referenced].filter((name) => !declared.has(name) && !danglingBefore.includes(name)), '删完没有新增悬空引用').toEqual([])
  const inJs = new Set(js.match(/--[\w-]+/g) ?? [])
  expect([...inJs].filter((name) => declaredBefore.includes(name) && !declared.has(name)), 'JS 里出现的变量都还声明着').toEqual([])
  expect(removed.filter((name) => declared.has(name)), '删掉的名字不再有声明').toEqual([])
  // D5 评审 I1：按设计变量路径解析的变量（Tag 的 tone、gradient 经 resolveTokenVar 拼变量名），JS 里只有路径字符串
  expect(tokenPathVariables(js).filter((name) => declaredBefore.includes(name) && !declared.has(name)), 'JS 里以设计变量路径出现的变量都还声明着').toEqual([])
}

/** 一个楼层源码里 Tag 的 tone 写的设计变量路径（源码里的字面量），按 resolveTokenVar 同一个换算得到变量名；默认是提单页的订单商品（order-item-corridor） */
function tagToneVariables(block = 'order-item-corridor'): string[] {
  const source = readFileSync(join(REPO_ROOT, `packages/blocks/src/${block}/index.tsx`), 'utf8')
  const tones = [...source.matchAll(/tone=\{\{([^}]*)\}\}/g)].map((m) => m[1]!)
  const paths = tones.flatMap((tone) => [...tone.matchAll(/'([a-z0-9.-]+)'/g)].map((m) => m[1]!))
  return [...new Set(paths.map((path) => cssVarFromPathSegments(path.split('.'))))]
}

async function countMissingIcons(page: Page): Promise<number> {
  return page.locator('[data-ddmc-icon-missing]').count()
}

async function assertAllImagesLoaded(page: Page, fileUrl: string): Promise<void> {
  await page.route(/^https?:\/\//, (route) => route.abort('failed'))
  await page.goto(fileUrl, { waitUntil: 'load' })
  const images = page.locator('img')
  const count = await images.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    const img = images.nth(i)
    const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth)
    expect(naturalWidth).toBeGreaterThan(0)
  }
}

describe('导出 product-detail（单文件 HTML）', () => {
  let outDir: string
  let fileUrl: string
  let fileSize: number
  let result: PageBuildResult
  let browser: Browser

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-test-'))
    result = await buildPage(REPO_ROOT, APP_ROOT, 'product-detail', outDir)
    fileSize = statSync(result.file).size
    fileUrl = pathToFileURL(result.file).href
    browser = await chromium.launch({ headless: true })
  })

  afterAll(async () => {
    await browser?.close()
    rmSync(outDir, { recursive: true, force: true })
  })

  it('产物是单个文件且小于 2.2 MB 预算（D-5）', () => {
    expect(fileSize).toBeGreaterThan(0)
    expect(fileSize).toBeLessThan(MAX_BYTES)
  })

  it('第三方许可声明：product-detail.third-party-notices.txt 与 HTML 同目录，React 等真实打包进去的包都在（接手整修 B）', () => {
    expectExportNotices(result, 'product-detail')
  })

  it('构建日志里没有 "externalized for browser compatibility" 警告（fix round 1 #1：loadContent 已经不在浏览器端模块图里了）', () => {
    const externalized = result.buildLogs.filter((line) => line.includes('externalized'))
    expect(externalized).toEqual([])
  })

  it('打印了本页图标子集的数量，且远小于全量 199 个（fix round 1 #2）', () => {
    expect(result.iconCount).toBeGreaterThan(0)
    expect(result.iconCount).toBeLessThan(60)
  })

  it('能找到品质之爱默认详情区块 [data-ddmc-block="ProductQualityDetail"]', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const gallery = page.locator('[data-ddmc-block="ProductQualityDetail"]')
      await gallery.waitFor({ state: 'visible' })
      expect(await gallery.count()).toBeGreaterThan(0)
    } finally {
      await page.close()
    }
  })

  it('点击「加入购物车」后出现「已加入购物车」', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.getByRole('button', { name: '加入购物车' }).click()
      const toast = page.getByText('已加入购物车')
      await toast.waitFor({ state: 'visible', timeout: 5000 })
      expect(await toast.isVisible()).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('#state=outOfStock：加购按钮为禁用态', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(`${fileUrl}#state=outOfStock`)
      const button = page.getByRole('button', { name: '到货提醒' })
      await button.waitFor({ state: 'visible' })
      expect(await button.isDisabled()).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('#state=viewCoupons：优惠面板可见', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(`${fileUrl}#state=viewCoupons`)
      const memberCoupons = page.getByText('会员专享品牌券')
      await memberCoupons.waitFor({ state: 'visible' })
      expect(await memberCoupons.isVisible()).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('只内联用到的 CSS 变量：删掉了没用到的声明，没有新增悬空引用，JS 里出现的变量都还在（组件暗黑模式 D5）', () => {
    expectPrunedVariables(result)
  })

  // 组件暗黑模式 D5（计划 D5「查看器加一个深浅色切换（写 data-theme），默认跟随系统」；主会话补充说明 D5-notes.md 裁定 3）：
  // 工具条「主题」三态——跟随系统（<html> 不写 data-theme，tokens.css 的跟随系统块与组件的显示开关按系统）、浅色、深色（写 <html data-theme>）。
  it('深浅色：「主题」默认是跟随系统，<html> 不写 data-theme——系统浅色时页面底 #F5F5F5、蒙层不显示；系统深色时页面底 #0C0C0C、蒙层显示，工具条与查看器的底也变深', async () => {
    const cases = [
      { colorScheme: 'light', pageBg: 'rgb(245, 245, 245)', dim: 'none', toolbar: 'rgb(255, 255, 255)' },
      { colorScheme: 'dark', pageBg: 'rgb(12, 12, 12)', dim: 'block', toolbar: 'rgb(31, 31, 31)' },
    ] as const
    for (const { colorScheme, pageBg, dim, toolbar } of cases) {
      const context = await browser.newContext({ colorScheme })
      const page = await context.newPage()
      try {
        await page.goto(fileUrl)
        const device = page.locator('[data-ddmc-device]').first()
        await device.waitFor({ state: 'visible' })
        expect(await page.getByLabel('主题').inputValue(), `系统${colorScheme}：默认跟随系统`).toBe('system')
        expect(await page.evaluate(() => document.documentElement.hasAttribute('data-theme')), '跟随系统时不写 data-theme').toBe(false)
        expect(await device.locator('[data-ddmc-template]').first().evaluate((el) => getComputedStyle(el).backgroundColor), `系统${colorScheme}：页面底`).toBe(pageBg)
        await expect.poll(() => device.locator('[data-part="night-dim"]').evaluate((el) => getComputedStyle(el).display)).toBe(dim)
        expect(await page.locator('[data-viewer-toolbar]').evaluate((el) => getComputedStyle(el).backgroundColor), `系统${colorScheme}：工具条底`).toBe(toolbar)
        expect(await page.locator('[data-viewer-root]').evaluate((el) => getComputedStyle(el).backgroundColor), `系统${colorScheme}：查看器的底`).toBe(pageBg)
      } finally {
        await context.close()
      }
    }
  })

  it('深浅色：选「浅色」写 data-theme="light"（系统深色也压得住）；选「深色」写 dark；选回「跟随系统」去掉 data-theme', async () => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    try {
      await page.goto(fileUrl)
      const device = page.locator('[data-ddmc-device]').first()
      await device.waitFor({ state: 'visible' })
      const theme = () => page.evaluate(() => document.documentElement.getAttribute('data-theme'))
      const pageBg = () => device.locator('[data-ddmc-template]').first().evaluate((el) => getComputedStyle(el).backgroundColor)
      const dim = () => device.locator('[data-part="night-dim"]').evaluate((el) => getComputedStyle(el).display)
      await page.getByLabel('主题').selectOption('light')
      await expect.poll(theme).toBe('light')
      expect(await pageBg(), '系统深色，显式浅色压得住').toBe('rgb(245, 245, 245)')
      await expect.poll(dim).toBe('none')
      await page.getByLabel('主题').selectOption('dark')
      await expect.poll(theme).toBe('dark')
      expect(await pageBg()).toBe('rgb(12, 12, 12)')
      await expect.poll(dim).toBe('block')
      await page.getByLabel('主题').selectOption('system')
      await expect.poll(theme).toBeNull()
      expect(await pageBg(), '回到跟随系统（系统深色）').toBe('rgb(12, 12, 12)')
    } finally {
      await context.close()
    }
  })

  // 只在蒙层显示时加：加在浅色上实测会改变提单页「立即支付」按钮一带的抗锯齿，浅色外观要逐像素不变（D5 报告）
  it('暗黑模式下设备容器自成层叠上下文（isolation: isolate，D3 评审 Minor 6），整屏蒙层的层级关在手机框里；浅色下不加（浅色渲染不变）', async () => {
    const cases = [
      { colorScheme: 'light', choice: 'system', isolation: 'auto' },
      { colorScheme: 'dark', choice: 'system', isolation: 'isolate' },
      { colorScheme: 'dark', choice: 'light', isolation: 'auto' },
      { colorScheme: 'light', choice: 'dark', isolation: 'isolate' },
    ] as const
    for (const { colorScheme, choice, isolation } of cases) {
      const context = await browser.newContext({ colorScheme })
      const page = await context.newPage()
      try {
        await page.goto(fileUrl)
        const device = page.locator('[data-ddmc-device]').first()
        await device.waitFor({ state: 'visible' })
        await page.getByLabel('主题').selectOption(choice)
        await expect.poll(() => device.evaluate((el) => getComputedStyle(el).isolation), { message: `系统${colorScheme}、主题 ${choice}` }).toBe(isolation)
      } finally {
        await context.close()
      }
    }
  })

  // 接手 T2（设计负责人 2026-09-30 决定 D-7）：查看器默认按参考机型（layout.screen，390 宽）显示；工具条另留一个「375」，
  // 作对照屏宽——点它手机框变 375 宽，再点「390」回到参考机型。
  it('屏宽切换：默认 390（layout.screen，D-7）；点「375」变 375；再点「390」回到 390', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const device = page.locator('[data-ddmc-device]').first()
      await device.waitFor({ state: 'visible' })
      const width = () => device.evaluate((el) => el.getBoundingClientRect().width)
      expect(await width()).toBe(390)
      await page.getByRole('button', { name: '375', exact: true }).click()
      await expect.poll(width).toBe(375)
      await page.getByRole('button', { name: '390', exact: true }).click()
      await expect.poll(width).toBe(390)
    } finally {
      await page.close()
    }
  })

  // 设计负责人 2026-10-13：App 页面预览加手机外壳（@ddmc-ds/ui/device-shell 的 DeviceShell），查看器的设备容器外面也包一层，与文档站页面详情、页面总览卡片是同一个外壳；
  // 2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛（外壳顶部不画东西；2026-10-28 起页面状态栏自己也不再画灵动岛，外壳内外视觉一致）。
  // 外壳加在屏幕外面：屏幕里仍是参考机型 390×844（layout.screen），屏幕圆角裁住页面；屏宽切换「375」时外壳跟着变窄；深浅两主题机身都是黑色。
  // 外壳本身的渲染细节在 packages/ui/test/browser/device-shell.test.tsx。
  it('手机外壳：设备容器外面包着外壳（机身，左侧操作按钮与两个音量键、右侧侧边按钮与相机控制，没有刘海），屏幕里是 390×844；屏幕圆角裁住页面（屏幕四角被裁掉，真实像素是机身的黑色）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const device = page.locator('[data-ddmc-device]').first()
      await device.waitFor({ state: 'visible' })
      const shell = page.locator('[data-ddmc-device-shell]')
      expect(await shell.count(), '查看器里有一个手机外壳').toBe(1)
      expect(await shell.locator('[data-ddmc-device]').count(), '设备容器在外壳里面').toBe(1)
      for (const name of ['body', 'screen']) expect(await shell.locator(`[data-part="${name}"]`).count(), name).toBe(1)
      expect(await shell.locator('[data-part="notch"]').count(), 'iPhone 16 Pro 没有刘海').toBe(0)
      expect(await shell.locator('[data-part="button"]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.button))).toEqual(['action', 'volume-up', 'volume-down', 'power', 'camera-control'])
      const screenBox = await shell.locator('[data-part="screen"]').evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height }
      })
      expect([screenBox.width, screenBox.height], '屏幕里是参考机型（layout.screen）').toEqual([DEVICE.width, DEVICE.height])
      expect(await device.evaluate((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height])).toEqual([DEVICE.width, DEVICE.height])
      expect(await shell.locator('[data-part="body"]').evaluate((el) => getComputedStyle(el).backgroundColor), '机身是黑色').toBe('rgb(0, 0, 0)')

      const pixel = await fullPagePixels(page)
      // 取样点：屏幕四角沿对角线往里 k 像素，在屏幕圆角以外、机身黑边以内（离圆角圆心「屏幕圆角 + 黑边一半」，与 ui 包的外壳测试同一算法）
      const radius = Number.parseFloat(values.deviceShell.screenRadius)
      const k = Math.round(radius - (radius + Number.parseFloat(values.deviceShell.bezelWidth) / 2) / Math.SQRT2)
      const corners = [
        [screenBox.x + k, screenBox.y + k],
        [screenBox.x + screenBox.width - 1 - k, screenBox.y + k],
        [screenBox.x + k, screenBox.y + screenBox.height - 1 - k],
        [screenBox.x + screenBox.width - 1 - k, screenBox.y + screenBox.height - 1 - k],
      ]
      for (const [x, y] of corners) expect(pixel(x!, y!), `屏幕角 (${x}, ${y}) 被裁掉，露出机身黑边`).toBe('rgb(0, 0, 0)')
      expect(pixel(screenBox.x + screenBox.width / 2, screenBox.y + screenBox.height / 2), '屏幕中间是页面').not.toBe('rgb(0, 0, 0)')
    } finally {
      await page.close()
    }
  })

  // 外壳直接包着 PageView：2026-10-28 起页面状态栏不再画灵动岛，宽视口（外壳里）与窄视口（不画外壳）都没有胶囊；
  // 状态栏固定 390 宽，时间与三个图标相对状态栏的位置与大小在两种视口里一样。
  it('手机外壳：页面状态栏没有灵动岛胶囊，宽视口（外壳里）与窄视口（不画外壳）布局一致', async () => {
    const measure = async (viewport: { width: number; height: number }) => {
      const context = await browser.newContext({ viewport })
      const page = await context.newPage()
      try {
        await page.goto(fileUrl)
        await page.locator('[data-ddmc-component="StatusBar"]').first().waitFor({ state: 'visible' })
        return await page.evaluate(() => {
          const bar = document.querySelector('[data-ddmc-component="StatusBar"]')!
          const base = bar.getBoundingClientRect()
          const box = (el: Element) => {
            const r = el.getBoundingClientRect()
            return [r.left - base.left, r.top - base.top, r.width, r.height]
          }
          return {
            shells: document.querySelectorAll('[data-ddmc-device-shell]').length,
            hasIsland: bar.querySelector('[data-part="dynamic-island"]') !== null,
            width: base.width,
            layout: { time: box(bar.querySelector('span')!), icons: [...bar.querySelectorAll('svg')].map(box) },
            timeText: bar.querySelector('span')!.textContent,
          }
        })
      } finally {
        await context.close()
      }
    }
    const wide = await measure(DESKTOP)
    const narrow = await measure({ width: DEVICE.width, height: DEVICE.height })
    expect([wide.shells, narrow.shells], '宽视口画外壳、窄视口不画').toEqual([1, 0])
    expect([wide.hasIsland, narrow.hasIsland], '两种视口都没有灵动岛胶囊').toEqual([false, false])
    expect([wide.width, narrow.width], '状态栏都固定为参考机型宽度').toEqual([DEVICE.width, DEVICE.width])
    expect(wide.timeText).toBe('9:41')
    expect(wide.layout.icons).toHaveLength(3)
    expect(wide.layout, '外壳内外布局一样').toEqual(narrow.layout)
  })

  it('手机外壳：屏宽切换「375」时外壳跟着变窄（屏幕 375、机身 = 375 + 两侧黑边与边缘），右侧侧键仍贴着机身右沿；切回「390」恢复', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.locator('[data-ddmc-device]').first().waitFor({ state: 'visible' })
      const measure = () =>
        page.locator('[data-ddmc-device-shell]').evaluate((shell) => {
          const rect = (name: string) => shell.querySelector(`[data-part="${name}"]`)!.getBoundingClientRect()
          const body = rect('body')
          const button = (name: string) => shell.querySelector(`[data-button="${name}"]`)!.getBoundingClientRect()
          return { screen: rect('screen').width, body: body.width, rightButtonsOnEdge: button('power').left === body.right && button('camera-control').right === body.right }
        })
      expect(await page.locator('[data-ddmc-device-shell]').count(), '查看器里有一个手机外壳').toBe(1)
      expect(await measure()).toEqual({ screen: DEVICE.width, body: DEVICE.width + 2 * shellFrame(), rightButtonsOnEdge: true })
      const narrow = Number.parseFloat(values.viewer.screenWidth375)
      await page.getByRole('button', { name: '375', exact: true }).click()
      await expect.poll(measure).toEqual({ screen: narrow, body: narrow + 2 * shellFrame(), rightButtonsOnEdge: true })
      await page.getByRole('button', { name: '390', exact: true }).click()
      await expect.poll(measure).toEqual({ screen: DEVICE.width, body: DEVICE.width + 2 * shellFrame(), rightButtonsOnEdge: true })
    } finally {
      await page.close()
    }
  })

  it('手机外壳：深浅两主题机身都是黑色，边缘、侧键与相机控制的颜色两主题相同（系统深色、选「深色」「浅色」都一样）', async () => {
    const colorsOf = async (colorScheme: 'light' | 'dark', choice: 'system' | 'light' | 'dark') => {
      const context = await browser.newContext({ colorScheme })
      const page = await context.newPage()
      try {
        await page.goto(fileUrl)
        await page.locator('[data-ddmc-device]').first().waitFor({ state: 'visible' })
        await page.getByLabel('主题').selectOption(choice)
        expect(await page.locator('[data-ddmc-device-shell]').count(), '查看器里有一个手机外壳').toBe(1)
        return await page.locator('[data-ddmc-device-shell]').evaluate((shell) => {
          const style = (name: string) => getComputedStyle(shell.querySelector(`[data-part="${name}"]`)!)
          const button = (name: string) => getComputedStyle(shell.querySelector(`[data-button="${name}"]`)!).backgroundColor
          return { body: style('body').backgroundColor, edge: style('body').borderTopColor, button: button('power'), camera: button('camera-control') }
        })
      } finally {
        await context.close()
      }
    }
    const light = await colorsOf('light', 'system')
    expect(light.body).toBe('rgb(0, 0, 0)')
    expect(light.camera, '相机控制与机身边缘颜色不同').not.toBe(light.edge)
    expect(await colorsOf('dark', 'system'), '系统深色').toEqual(light)
    expect(await colorsOf('light', 'dark'), '选「深色」').toEqual(light)
    expect(await colorsOf('dark', 'light'), '系统深色里选「浅色」').toEqual(light)
  })

  // 评审 I1（2026-10-13）：外壳连两侧侧键比参考机型的 390 宽（2026-10-14 改为 iPhone 16 Pro 外观后共 424 宽，原来 438）；在手机上打开导出页会出现页面级横向滚动，
  // 还会在真手机上再画一个假的圆角屏幕。视口窄于 viewer.breakpoint-device-shell（外壳总宽加两侧留白，现为 456，原来 470）时不画外壳，只剩设备容器，与加外壳之前一样；
  // 宽了才画。窗口宽度变了跟着切换（与文档站 useMinWidth 同样的做法：运行时读断点变量拼媒体查询）。下面的宽度都从断点变量算（断点 - 1、断点），不写死。
  it('手机外壳：视口窄于 viewer.breakpoint-device-shell 时不画外壳（手机宽度打开没有横向滚动、没有假的圆角屏幕），宽了才画；窗口宽度变了跟着切换', async () => {
    const breakpoint = Number.parseFloat(values.viewer.breakpointDeviceShell)
    expect(breakpoint, '前提：断点比参考机型宽').toBeGreaterThan(DEVICE.width)
    const shellWidth = DEVICE.width + 2 * (shellFrame() + Number.parseFloat(values.deviceShell.buttonWidth))
    expect(breakpoint, '断点 = 外壳总宽 + 两侧各 space.16（iPhone 16 Pro 外观：424 + 32 = 456）').toBe(shellWidth + 2 * Number.parseFloat(values.space['16']))
    const cases = [
      { width: DEVICE.width, shell: 0 },
      { width: breakpoint - 1, shell: 0 },
      { width: breakpoint, shell: 1 },
      { width: DESKTOP.width, shell: 1 },
    ]
    for (const { width, shell } of cases) {
      const context = await browser.newContext({ viewport: { width, height: DEVICE.height } })
      const page = await context.newPage()
      try {
        await page.goto(fileUrl)
        const device = page.locator('[data-ddmc-device]').first()
        await device.waitFor({ state: 'visible' })
        expect(await page.locator('[data-ddmc-device-shell]').count(), `视口 ${width}：外壳`).toBe(shell)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `视口 ${width}：没有横向滚动`).toBeLessThanOrEqual(0)
        expect(await device.evaluate((el) => el.getBoundingClientRect().width), `视口 ${width}：设备容器仍是参考机型宽`).toBe(DEVICE.width)
      } finally {
        await context.close()
      }
    }

    const context = await browser.newContext({ viewport: { width: DEVICE.width, height: DEVICE.height } })
    const page = await context.newPage()
    try {
      await page.goto(fileUrl)
      await page.locator('[data-ddmc-device]').first().waitFor({ state: 'visible' })
      expect(await page.locator('[data-ddmc-device-shell]').count(), '手机宽度：没有外壳').toBe(0)
      await page.setViewportSize(DESKTOP)
      await expect.poll(() => page.locator('[data-ddmc-device-shell]').count(), { message: '窗口变宽：画出外壳' }).toBe(1)
      await page.setViewportSize({ width: DEVICE.width, height: DEVICE.height })
      await expect.poll(() => page.locator('[data-ddmc-device-shell]').count(), { message: '窗口变窄：去掉外壳' }).toBe(0)
    } finally {
      await context.close()
    }
  })

  // Track C 给 @ddmc-ds/ui 加了 "sideEffects": ["**/*.css"]（而不是跟 biz/blocks/page 一样直接
  // false）：Sheet.tsx/Toast.tsx 的 `import './sheet.css'`/`import './toast.css'` 是纯副作用导入
  // （没有绑定任何具名导入），如果 ui 也整包标 `sideEffects: false`，Rollup 会认为“没人用这次 import
  // 的任何绑定，且这个模块无副作用”，可以连这条 import 一起摇掉——CSS 文件在生产构建里就会真的从
  // 单文件产物里消失（组件本身还在，只是没样式）。这类回归不会被 packages/ui 自己的浏览器模式测试
  // 抓到（那条流水线走的是 Vite 开发态转换，不经过 Rollup 生产构建的摇树），只有在这里对真实导出
  // 产物做计算样式断言才测得出来。
  it('Sheet 面板的样式来自 sheet.css，没有被摇树摇掉（antd-mobile 默认 position:fixed 被覆盖为 absolute）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(`${fileUrl}#state=viewCoupons`)
      const body = page.locator('[data-ddmc-template="sheet"] .adm-popup-body')
      await body.waitFor({ state: 'visible' })
      const position = await body.evaluate((el) => getComputedStyle(el).position)
      expect(position).toBe('absolute')
    } finally {
      await page.close()
    }
  })

  // 断言 borderRadius/backgroundColor 而不是 backdropFilter：调查过程中发现 Vite 生产构建默认开启的
  // CSS 压缩会把 toast.css 里 `backdrop-filter: blur(...)` 与 `-webkit-backdrop-filter: blur(...)`
  // 这一组同值双写压成只剩 `-webkit-` 前缀版本（cssMinify:false 时两条都在，默认 cssMinify:true 时
  // 标准属性消失）；这台机器的 Chromium 只认标准属性，`getComputedStyle().backdropFilter` 因此测得
  // 'none'——这是压缩器对"两条属性、相同 var() 取值"这种写法的既有缺陷，与本轮 sideEffects 改动无关
  // （已用 cssMinify:false 单独构建验证过两条属性都在），不在 final-fix-C 的范围内，已用 spawn_task
  // 另开任务跟进，这里不对着一个已知会失败、且不归这轮修的东西断言。
  // borderRadius/backgroundColor 不受这个压缩器问题影响，且与 antd-mobile 自己的默认值（分别是
  // 8px 与 rgba(0,0,0,0.7)，见 node_modules/antd-mobile/es/components/toast/toast.css）明显不同，
  // 同样能证明 toast.css 的覆盖规则确实生效、没有被摇树摇掉。
  it('Toast 气泡的样式来自 toast.css，没有被摇树摇掉（圆角/背景色与 antd-mobile 默认值不同）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.getByRole('button', { name: '加入购物车' }).click()
      const bubble = page.locator('.adm-toast-mask.ddmc-toast .adm-toast-main')
      await bubble.waitFor({ state: 'visible' })
      const style = await bubble.evaluate((el) => {
        const cs = getComputedStyle(el)
        return { borderRadius: cs.borderRadius, backgroundColor: cs.backgroundColor }
      })
      expect(style.borderRadius).toBe('12px')
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0.8)')
    } finally {
      await page.close()
    }
  })

  // fix round 1 #2 安全网：图标子集算漏了的话，Icon 组件会渲染 [data-ddmc-icon-missing] 占位；
  // 默认态、每一个声明的状态、以及打开浮层后（viewCoupons 本身就会打开优惠浮层）都不应该出现。
  it('默认态：零个 data-ddmc-icon-missing', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.locator('[data-ddmc-block="ProductQualityDetail"]').waitFor({ state: 'visible' })
      expect(await countMissingIcons(page)).toBe(0)
    } finally {
      await page.close()
    }
  })

  it('#state=outOfStock：零个 data-ddmc-icon-missing', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(`${fileUrl}#state=outOfStock`)
      await page.getByRole('button', { name: '到货提醒' }).waitFor({ state: 'visible' })
      expect(await countMissingIcons(page)).toBe(0)
    } finally {
      await page.close()
    }
  })

  it('#state=viewCoupons（浮层打开）：零个 data-ddmc-icon-missing', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(`${fileUrl}#state=viewCoupons`)
      await page.getByText('会员专享品牌券').waitFor({ state: 'visible' })
      expect(await countMissingIcons(page)).toBe(0)
    } finally {
      await page.close()
    }
  })

  it('断网状态下（拦截全部外部请求）打开页面，所有 <img> 元素 naturalWidth > 0', async () => {
    const page = await browser.newPage()
    try {
      await assertAllImagesLoaded(page, fileUrl)
    } finally {
      await page.close()
    }
  })
})

describe('导出 home（单文件 HTML）', () => {
  let outDir: string
  let fileUrl: string
  let fileSize: number
  let result: PageBuildResult
  let browser: Browser

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-home-test-'))
    result = await buildPage(REPO_ROOT, APP_ROOT, 'home', outDir)
    fileSize = statSync(result.file).size
    fileUrl = pathToFileURL(result.file).href
    browser = await chromium.launch({ headless: true })
  })

  afterAll(async () => {
    await browser?.close()
    rmSync(outDir, { recursive: true, force: true })
  })

  it('产物是单个文件且小于 2.2 MB 预算（D-5）', () => {
    expect(fileSize).toBeGreaterThan(0)
    expect(fileSize).toBeLessThan(MAX_BYTES)
  })

  it('第三方许可声明：home.third-party-notices.txt 与 HTML 同目录，React 等真实打包进去的包都在（接手整修 B）', () => {
    expectExportNotices(result, 'home')
  })

  it('只内联用到的 CSS 变量：删掉了没用到的声明，没有新增悬空引用，JS 里出现的变量都还在（组件暗黑模式 D5）', () => {
    expectPrunedVariables(result)
  })

  it('打印了本页图标子集的数量，且远小于全量 199 个', () => {
    expect(result.iconCount).toBeGreaterThan(0)
    expect(result.iconCount).toBeLessThan(60)
  })

  it('能找到首页各核心楼层 [data-ddmc-block="HomeHeader"] 与 [data-ddmc-block="HomeTodayFrenzy"]', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const header = page.locator('[data-ddmc-block="HomeHeader"]')
      await header.waitFor({ state: 'visible' })
      expect(await header.isVisible()).toBe(true)

      const frenzy = page.locator('[data-ddmc-block="HomeTodayFrenzy"]')
      await frenzy.waitFor({ state: 'visible' })
      expect(await frenzy.isVisible()).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('全页没有缺失图标标记（零个 data-ddmc-icon-missing）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.locator('[data-ddmc-block="HomeHeader"]').waitFor({ state: 'visible' })
      expect(await countMissingIcons(page)).toBe(0)
    } finally {
      await page.close()
    }
  })

  it('断网状态下（拦截全部外部请求）打开页面，所有 <img> 元素 naturalWidth > 0', async () => {
    const page = await browser.newPage()
    try {
      await assertAllImagesLoaded(page, fileUrl)
    } finally {
      await page.close()
    }
  })
})

describe.each([
  { id: 'category', block: 'CategoryView' },
  { id: 'cart', block: 'CartItemGroup' },
  { id: 'profile', block: 'ProfileHeader' },
  { id: 'checkout', block: 'CheckoutAddressDelivery' },
  { id: 'order-detail', block: 'OrderRiderPanel' }, // 接手 T13：OrderTimeline 按 Q8 A 删除，改查订单详情帧里的小哥面板
])('导出 $id（单文件 HTML）', ({ id, block }) => {
  let outDir: string
  let fileUrl: string
  let fileSize: number
  let result: PageBuildResult
  let browser: Browser

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), `ddmc-export-${id}-test-`))
    result = await buildPage(REPO_ROOT, APP_ROOT, id, outDir)
    fileSize = statSync(result.file).size
    fileUrl = pathToFileURL(result.file).href
    browser = await chromium.launch({ headless: true })
  })

  afterAll(async () => {
    await browser?.close()
    rmSync(outDir, { recursive: true, force: true })
  })

  it('产物是单个文件且小于 2.2 MB 预算（D-5）', () => {
    expect(fileSize).toBeGreaterThan(0)
    expect(fileSize).toBeLessThan(MAX_BYTES)
  })

  it('只内联用到的 CSS 变量：删掉了没用到的声明，没有新增悬空引用，JS 里出现的变量都还在（组件暗黑模式 D5）', () => {
    expectPrunedVariables(result)
  })

  it(`能找到核心楼层 [data-ddmc-block="${block}"]`, async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const el = page.locator(`[data-ddmc-block="${block}"]`).filter({visible:true}).first()
      await el.waitFor({ state: 'visible' })
      expect(await el.isVisible()).toBe(true)
    } finally {
      await page.close()
    }
  })

  // D5 评审 I1 的守卫：组件运行时按设计变量路径拼变量名（resolveTokenVar），提单页订单商品的标签（order-item-corridor 的 Tag tone）就是一例。
  // 这些变量必须留在导出页里——页面 JS 里还有本页用到的那部分 vars 映射，有些名字会以 var(--x) 字面出现、碰巧不被删；所以再模拟一次
  // 「JS 里的 var(--x) 字符串都不在了」重剪一遍，按路径解析的变量仍要全部留下（只靠路径换算才留得住的，提单页有价格明细标签的描边）
  it.runIf(id === 'checkout')('按设计变量路径解析的变量（订单商品标签的 tone）都在路径换算的结果里、导出页里有声明；JS 里的 var(--x) 都去掉再剪一遍也全部留下', () => {
    const html = readFileSync(result.file, 'utf8')
    const corridor = tagToneVariables()
    expect(corridor.length, '前提：订单商品的标签写了 tone').toBeGreaterThanOrEqual(5)
    expect(result.cssVariables.tokenPathVariables, '订单商品标签的路径换算出了变量名').toEqual(expect.arrayContaining(corridor))
    const declaredNow = new Set(customPropertyDeclarations([...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')).map((d) => d.name))
    expect(corridor.filter((name) => !declaredNow.has(name)), '导出页里没有声明的').toEqual([])
    // 模拟 vars 映射被摇树：JS 里的 var(--x) 字符串换成一个不存在的名字，再剪一遍
    const stripped = html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (_m, attrs: string, code: string) => `<script${attrs}>${code.replace(/var\(--[\w-]+\)/g, 'var(--stripped)')}</script>`)
    const repruned = pruneHtmlCustomProperties(stripped)
    const byPath = repruned.report.tokenPathVariables.filter((name) => declaredNow.has(name))
    expect(byPath, '前提：提单页 JS 里有按路径解析、在导出页里声明着的变量').toEqual(expect.arrayContaining(corridor))
    expect(byPath.filter((name) => repruned.report.removed.includes(name)), '按路径解析的变量被删掉了').toEqual([])
    // 不经过剪枝自己的路径换算、直接按源码核对：订单商品标签、价格明细标签（它的描边 checkout-price-detail.tag-border 在 CSS 里没有别的引用，
    // 摇树之后只靠路径换算才留得住）的 tone 用到的变量，重剪之后都还有声明
    const tagVariables = [...corridor, ...tagToneVariables('checkout-price-detail')]
    const declaredAfter = new Set(customPropertyDeclarations([...repruned.html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')).map((d) => d.name))
    expect(tagVariables.filter((name) => !declaredAfter.has(name)), '标签 tone 用到、重剪之后没有声明的').toEqual([])
    // repruned 的 removed 只数在导出页上又多删掉的：大于 0 说明去掉 var(--x) 字符串确实让一些声明没了依靠
    expect(repruned.report.removed.length, '前提：模拟摇树之后又删掉了一些（这条守卫不是空转）').toBeGreaterThan(0)
  })

  it('全页没有缺失图标标记（零个 data-ddmc-icon-missing）', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      await page.locator(`[data-ddmc-block="${block}"]`).filter({visible:true}).first().waitFor({ state: 'visible' })
      const missing = await page.locator('[data-ddmc-icon-missing]').evaluateAll((els) =>
        els.map((e) => e.getAttribute('data-ddmc-icon-missing')),
      )
      expect(missing).toEqual([])
    } finally {
      await page.close()
    }
  })

  it('断网状态下（拦截全部外部请求）打开页面，所有 <img> 元素 naturalWidth > 0', async () => {
    const page = await browser.newPage()
    try {
      await assertAllImagesLoaded(page, fileUrl)
    } finally {
      await page.close()
    }
  })
})

