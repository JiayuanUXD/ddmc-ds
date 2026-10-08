// 生产构建自动生成第三方许可声明（F2 评审：产物里没有任何第三方包的许可声明，含 React、react-dom、react-router、marked、zod、antd-mobile 与两个图标包；
// F2 修复轮 1 加上）：真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build` 一致），产物根目录下有 third-party-notices.txt，
// 覆盖产物里实际带着的第三方包，每个包写名称、版本、许可证与许可证全文（读 node_modules 里包自带的 LICENSE 文件）。
// 生成逻辑的边界见 third-party-notices.test.ts；这里验证「真实构建确实产出了、内容对」。
//
// F2 遗留 1（复审 Minor 1）：文件里有中文（标题行、个别包的版权人）与弯引号、©，`vite preview` 这类静态服务器按扩展名给 `text/plain`、不带 charset，
// Chromium 就按 windows-1252 解码，全乱。文件开头加 UTF-8 BOM 之后浏览器按 UTF-8 解码——这里真用 vite preview 托管、真用 Chromium 打开来验证。
// 整个文件只构建一次（beforeAll），各条用例共用同一份产物。
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import type { Plugin } from 'vite'
import { preview } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'
import type { DocsBuild } from './helpers/docs-build.js'
import { NOTICES_FILE_NAME, thirdPartyNoticesPlugin } from '../scripts/third-party-notices.js'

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

/** 声明里列出的包名（每段标题去掉版本） */
function noticePackageNames(text: string): string[] {
  return sectionsOf(text).map((s) => s.heading.replace(/ \d[^ ]*$/, ''))
}

/** 一个目录下全部 .css 文件的内容，按文件名排序 */
function cssFilesIn(dir: string): { name: string; text: string }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }))
}

/** CSS 里全部「保留注释」（/*! … *\/：压缩器约定要原样保留的版权、许可横幅）。不只认「包名 v版本 |」这一种写法，任何一条保留注释都要对得上一个包 */
const PRESERVED_COMMENT = /\/\*![\s\S]*?\*\//g

/** 保留注释属于哪个包：去掉开头的 /*! 与空白，取第一个词（`tailwindcss v4.3.3 | MIT License | …` → tailwindcss）；第一个词不像 npm 包名就认不出 */
function bannerPackageName(comment: string): string | undefined {
  const first = comment.replace(/^\/\*!\s*/, '').split(/\s/)[0] ?? ''
  return /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i.test(first) ? first : undefined
}

/** F2 遗留 4：产物 CSS 与声明对得上吗。返回问题清单（空 = 对得上）：
 * - 每一条保留注释都要认得出是哪个包，并且这个包在声明里（横幅里的包解析不到时插件会悄悄跳过，这里兜住）；
 * - tailwindcss 必须在声明里：它是开发依赖，只贡献 CSS（预设样式），模块图里没有它，唯一的线索就是产物 CSS 顶上的横幅——
 *   哪天压缩器不再保留横幅，它会从声明里悄悄消失，这一条让测试失败。 */
function cssNoticeProblems(cssTexts: readonly string[], noticesText: string): string[] {
  const names = new Set(noticePackageNames(noticesText))
  const problems: string[] = []
  for (const css of cssTexts) {
    for (const match of css.matchAll(PRESERVED_COMMENT)) {
      const name = bannerPackageName(match[0])
      if (!name) problems.push(`认不出这条保留注释属于哪个包：${match[0].slice(0, 120)}`)
      else if (!names.has(name)) problems.push(`产物 CSS 里有 ${name} 的横幅，声明里却没有 ${name}`)
    }
  }
  if (!names.has('tailwindcss')) problems.push('tailwindcss 不在声明里（它的预设样式在产物 CSS 里，只能靠横幅进声明）')
  return problems
}

/** 用真实的声明插件，从「一个 JS chunk（里面有一个真实的第三方模块，免得插件因为一个包都没有而报错）+ 给定的 CSS 产物」生成声明文本 */
function noticesFromCss(cssFiles: readonly { name: string; text: string }[]): string {
  const plugin = thirdPartyNoticesPlugin()
  ;(plugin.configResolved as unknown as (config: { root: string }) => void)({ root: APP_ROOT })
  const bundle: Record<string, unknown> = {
    'assets/a.js': { type: 'chunk', fileName: 'assets/a.js', modules: { [join(APP_ROOT, 'node_modules/react/index.js')]: { renderedLength: 100 } } },
  }
  for (const file of cssFiles) bundle[`assets/${file.name}`] = { type: 'asset', fileName: `assets/${file.name}`, source: file.text }
  const emitted: { source: string }[] = []
  type GenerateBundle = (this: { emitFile: (file: { source: string }) => void }, options: unknown, bundle: Record<string, unknown>) => void
  ;((plugin as Plugin).generateBundle as unknown as GenerateBundle).call({ emitFile: (file) => emitted.push(file) }, {}, bundle)
  return emitted[0]!.source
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
      // 跟进计划 F5（补充说明裁定 5）：语法高亮新增的依赖 Shiki（MIT）与它带进产物的包（核心、JavaScript 正则引擎、语法、正则转换）自动进声明
      for (const name of [
        '@shikijs/core',
        '@shikijs/engine-javascript',
        '@shikijs/langs',
        '@shikijs/primitive',
        '@shikijs/types',
        '@shikijs/vscode-textmate',
        'oniguruma-parser',
        'oniguruma-to-es',
        'regex',
        'regex-recursion',
        'regex-utilities',
      ]) {
        expect(byName.has(name), `${name} 应该在声明里`).toBe(true)
        expect(byName.get(name)!.body, `${name} 的许可证`).toContain('License: MIT')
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

  // F2 遗留 4（复审 Minor 4）：只贡献 CSS 的第三方包在模块图里没有代码（renderedLength 是 0），声明靠产物 CSS 顶上的 /*! 横幅才收得到它们；
  // tailwindcss 今天就是这样进声明的。这里兜住两件事：横幅对应的包都在声明里；tailwindcss 在声明里（横幅哪天被压缩器去掉，这条就失败）。
  it('产物 CSS 里每一条保留注释（/*! … */ 横幅）都对得上声明里的一个包；tailwindcss 在声明里，而且是靠横幅收进来的（F2 遗留 4）', () => {
    const css = cssFilesIn(docsBuild.assetsDir).map((f) => f.text)
    const banners = css.flatMap((text) => [...text.matchAll(PRESERVED_COMMENT)].map((m) => m[0]))
    expect(banners.map(bannerPackageName), '前提：产物 CSS 里有 tailwindcss 的横幅').toContain('tailwindcss')
    const notices = readFileSync(join(docsBuild.outDir, NOTICES_FILE_NAME), 'utf8')
    expect(cssNoticeProblems(css, notices)).toEqual([])
  })

  it('反证（临时副本）：把产物 CSS 复制一份、去掉横幅，用同一个插件重新生成声明，tailwindcss 就不在了，上一条的检查会报出来（F2 遗留 4）', () => {
    const copyDir = mkdtempSync(join(tmpdir(), 'ddmc-notices-css-copy-'))
    try {
      for (const file of cssFilesIn(docsBuild.assetsDir)) writeFileSync(join(copyDir, file.name), file.text.replace(PRESERVED_COMMENT, ''))
      const stripped = cssFilesIn(copyDir)
      expect(stripped.some((f) => f.text.includes('/*!')), '副本里已经没有横幅').toBe(false)
      const noticesWithoutBanner = noticesFromCss(stripped)
      expect(noticePackageNames(noticesWithoutBanner)).not.toContain('tailwindcss')
      expect(cssNoticeProblems(stripped.map((f) => f.text), noticesWithoutBanner)).toEqual([
        'tailwindcss 不在声明里（它的预设样式在产物 CSS 里，只能靠横幅进声明）',
      ])
      // 对照：同样的办法、不去掉横幅，tailwindcss 在、检查不报问题——上面报出的问题确实来自「横幅没了」
      const original = cssFilesIn(docsBuild.assetsDir)
      const noticesWithBanner = noticesFromCss(original)
      expect(noticePackageNames(noticesWithBanner)).toContain('tailwindcss')
      expect(cssNoticeProblems(original.map((f) => f.text), noticesWithBanner)).toEqual([])
    } finally {
      rmSync(copyDir, { recursive: true, force: true })
    }
  })

  it('检查本身：认不出包名的保留注释、横幅的包不在声明里，都会报出来（F2 遗留 4）', () => {
    const notices = noticesFromCss([{ name: 'x.css', text: '/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */' }])
    expect(cssNoticeProblems(['/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */'], notices)).toEqual([])
    expect(cssNoticeProblems(['/*! some-font-pkg v1.0.0 | OFL-1.1 */'], notices)).toEqual(['产物 CSS 里有 some-font-pkg 的横幅，声明里却没有 some-font-pkg'])
    expect(cssNoticeProblems(['/*!\n * (c) 2020 某个作者\n */'], notices)[0]).toMatch(/^认不出这条保留注释属于哪个包/)
  })
})
