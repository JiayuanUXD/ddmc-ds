// 导出集成测试（node 环境）：真实跑一次 `product-detail` 的构建（写到临时目录，不落进仓库），
// 再用 `playwright` 包的 `chromium`（不是 Vitest 浏览器模式）直接打开导出的 `file://` 文件，
// 覆盖任务简报 §4 的四个场景。用的是 playwright 原生 API（`locator.isVisible()`/`waitFor()` 等），
// 不是 `@playwright/test` 的 `expect(locator).toBeVisible()`——本包只装了 `playwright`。
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, type Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildPage } from '../scripts/export.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const MAX_BYTES = 2 * 1024 * 1024

describe('导出 product-detail（单文件 HTML）', () => {
  let outDir: string
  let fileUrl: string
  let fileSize: number
  let browser: Browser

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-test-'))
    const result = await buildPage(REPO_ROOT, APP_ROOT, 'product-detail', outDir)
    fileSize = statSync(result.file).size
    fileUrl = pathToFileURL(result.file).href
    browser = await chromium.launch({ headless: true })
  })

  afterAll(async () => {
    await browser?.close()
    rmSync(outDir, { recursive: true, force: true })
  })

  it('产物是单个文件且小于 2 MB', () => {
    expect(fileSize).toBeGreaterThan(0)
    expect(fileSize).toBeLessThan(MAX_BYTES)
  })

  it('能找到商品图区块 [data-ddmc-block="ProductGallery"]', async () => {
    const page = await browser.newPage()
    try {
      await page.goto(fileUrl)
      const gallery = page.locator('[data-ddmc-block="ProductGallery"]')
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
})
