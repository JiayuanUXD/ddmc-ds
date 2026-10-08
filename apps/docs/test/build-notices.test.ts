// 生产构建自动生成第三方许可声明（F2 评审：产物里没有任何第三方包的许可声明，含 React、react-dom、react-router、marked、zod、antd-mobile 与两个图标包；
// F2 修复轮 1 加上）：真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build` 一致），产物根目录下有 third-party-notices.txt，
// 覆盖产物里实际带着的第三方包，每个包写名称、版本、许可证与许可证全文（读 node_modules 里包自带的 LICENSE 文件）。
// 生成逻辑的边界见 third-party-notices.test.ts；这里验证「真实构建确实产出了、内容对」。
//
// F2 遗留 1（复审 Minor 1）：文件里有中文（标题行、个别包的版权人）与弯引号、©，`vite preview` 这类静态服务器按扩展名给 `text/plain`、不带 charset，
// Chromium 就按 windows-1252 解码，全乱。文件开头加 UTF-8 BOM 之后浏览器按 UTF-8 解码——这里真用 vite preview 托管、真用 Chromium 打开来验证。
// 整个文件只构建一次（beforeAll），各条用例共用同一份产物。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'
import type { DocsBuild } from './helpers/docs-build.js'
import { NOTICES_FILE_NAME } from '../scripts/third-party-notices.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const UTF8_BOM_BYTES = [0xef, 0xbb, 0xbf]

let docsBuild: DocsBuild
beforeAll(async () => {
  docsBuild = await buildDocs(APP_ROOT)
}, 120000)
afterAll(() => {
  docsBuild?.dispose()
})

/** 声明文件按「====」分隔线切成每个包一段：{ heading: 'lucide-react 0.533.0', body } */
function sectionsOf(text: string): { heading: string; body: string }[] {
  return text
    .split(/^={20,}$/m)
    .slice(1)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => ({ heading: chunk.split('\n')[0]!, body: chunk }))
}

describe('构建产物里的第三方许可声明', () => {
  it(
    'third-party-notices.txt 在产物根目录；图标包与框架依赖都在，许可证全文原样带上；第一方的包与只在 Node 里跑的工具不在',
    () => {
      const file = join(docsBuild.outDir, NOTICES_FILE_NAME)
      expect(existsSync(file), `产物根目录下应该有 ${NOTICES_FILE_NAME}`).toBe(true)
      expect(readdirSync(docsBuild.assetsDir).filter((f) => f.includes('third-party')), '不在 assets/ 下重复放一份').toEqual([])
      const text = readFileSync(file, 'utf8')
      const sections = sectionsOf(text)
      const byName = new Map(sections.map((s) => [s.heading.replace(/ \d[^ ]*$/, ''), s]))

      // 评审点名的两个图标包：名称、版本、许可证、许可证全文
      for (const [name, license] of [
        ['lucide-react', 'ISC'],
        ['@gravity-ui/icons', 'MIT'],
      ] as const) {
        const section = byName.get(name)
        expect(section, `${name} 应该有一段`).toBeDefined()
        const version = (JSON.parse(readFileSync(join(APP_ROOT, 'node_modules', name, 'package.json'), 'utf8')) as { version: string }).version
        expect(section!.heading, `${name} 的标题带版本`).toBe(`${name} ${version}`)
        expect(section!.body).toContain(`License: ${license}`)
        const licenseText = readFileSync(join(APP_ROOT, 'node_modules', name, 'LICENSE'), 'utf8').trim()
        expect(text, `${name} 的许可证全文（LICENSE 文件原文）要完整出现`).toContain(licenseText)
      }

      // 产物里确实带着的其它第三方代码：框架、路由、解析器、校验库、组件库（预览入口）、Tailwind 的预设样式（产物 CSS 顶上的横幅）
      for (const name of ['react', 'react-dom', 'react-router', 'marked', 'zod', 'antd-mobile', 'tailwindcss']) {
        expect(byName.has(name), `${name} 应该在声明里`).toBe(true)
      }
      // 每一段都写了许可证，并且有许可证文件原文（[LICENSE] 这样的文件名标题），或者如实写了包里没有许可证文件（今天只有 ahooks 是这样）
      for (const section of sections) {
        expect(/License: \S+/.test(section.body), `${section.heading} 要写许可证`).toBe(true)
        const hasLicenseText = /^\[[^\]]+\]$/m.test(section.body)
        const saysNoFile = section.body.includes('ships no license file')
        expect(hasLicenseText || saysNoFile, `${section.heading} 要有许可证文件原文，或者写明包里没有许可证文件`).toBe(true)
      }
      // 第一方的包不是第三方；只在 Node 里跑的工具没有进站点，列进去等于说站点带着它们
      for (const name of ['@ddmc-ds/ui', '@ddmc-ds/tokens', 'typescript', 'prettier', 'style-dictionary', 'memfs']) {
        expect(byName.has(name), `${name} 不该在声明里`).toBe(false)
      }
      // 按名称（再按版本）排序，同一个版本不重复；开头写的包数与实际一致
      const headings = sections.map((s) => s.heading)
      expect(headings).toEqual([...headings].sort())
      expect(new Set(headings).size).toBe(headings.length)
      expect(text).toContain(`${sections.length} packages`)
    },
  )

  it('文件以 UTF-8 BOM（EF BB BF）开头，BOM 之后是按 UTF-8 写的标题行（带中文站名）（F2 遗留 1）', () => {
    const bytes = readFileSync(join(docsBuild.outDir, NOTICES_FILE_NAME))
    expect([...bytes.subarray(0, 3)], '开头三个字节是 UTF-8 BOM').toEqual(UTF8_BOM_BYTES)
    const firstLine = bytes.subarray(3).toString('utf8').split('\n')[0]!
    expect(firstLine.startsWith('Third-party notices'), firstLine).toBe(true)
    expect(firstLine).toContain('叮咚设计系统文档站')
  })

  it(
    '用 vite preview 托管（不带 charset 的 text/plain）、在 Chromium 里打开：按 UTF-8 解码，整份文字与文件逐字相同，标题行的中文不乱码（F2 遗留 1）',
    async () => {
      const server = await preview({
        root: APP_ROOT,
        configFile: false,
        logLevel: 'silent',
        build: { outDir: docsBuild.outDir },
        preview: { port: 0, open: false },
      })
      const browser = await chromium.launch({ headless: true })
      try {
        const port = (server.httpServer.address() as AddressInfo).port
        const page = await browser.newPage()
        const response = await page.goto(`http://localhost:${port}/${NOTICES_FILE_NAME}`)
        expect(response?.status()).toBe(200)
        const contentType = response?.headers()['content-type'] ?? '（没有 Content-Type）'
        expect(await page.evaluate(() => document.characterSet), `服务器给的 Content-Type：${contentType}`).toBe('UTF-8')
        const shown = await page.evaluate(() => document.querySelector('pre')?.textContent ?? document.body.textContent ?? '')
        expect(shown.split('\n')[0], `服务器给的 Content-Type：${contentType}`).toContain('叮咚设计系统文档站')
        // 整份文字逐字相同：许可证原文里的弯引号、©、中文版权人等非 ASCII 字符也都没有乱。
        // 只统一换行：有的包的 LICENSE 是 CRLF（resize-observer-polyfill），浏览器解析纯文本时把 CRLF、CR 都规范成 LF
        const expected = readFileSync(join(docsBuild.outDir, NOTICES_FILE_NAME), 'utf8')
          .replace(/^\uFEFF/, '')
          .replace(/\r\n?/g, '\n')
        expect(shown.trimEnd()).toBe(expected.trimEnd())
      } finally {
        await browser.close()
        await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
      }
    },
    60000,
  )
})
