// 第三方许可声明的生成逻辑（F2 评审：构建产物里没有任何第三方包的许可声明，React、react-dom、react-router、marked、zod、antd-mobile、
// 两个图标包都一样；F2 修复轮 1 加上，由构建自动生成，不手写）。这里测纯函数与插件的边界；真实构建出来的文件见 build-notices.test.ts。
//
// 取包的办法是看构建的模块图：凡是有代码进了产物的模块，它的 id 落在某个 node_modules/<包>/ 之下，这个包就是「产物里的第三方代码」。
// 不用 `pnpm licenses list --prod`：它列的是 apps/docs 的全部生产依赖（145 个，含 typescript、prettier、style-dictionary、memfs 与一批 Node 的
// polyfill，它们来自 @ddmc-ds/figma-tools、@ddmc-ds/page 这些只在 Node 里跑的工具），并没有进站点，列进声明等于说站点带着它们；反过来，
// tailwindcss 是开发依赖，它的预设样式却进了产物 CSS，按生产依赖列会漏掉它。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import {
  cssBannerPackages,
  NOTICES_FILE_NAME,
  packageRootOf,
  readNoticePackage,
  renderNotices,
  thirdPartyNoticesPlugin,
} from '../scripts/third-party-notices.js'
import type { NoticePackage } from '../scripts/third-party-notices.js'
import { NOTICES_HREF } from '../src/layout/notices.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** 在临时目录里造一个「包」：package.json 加若干文件 */
function fakePackage(manifest: Record<string, unknown>, files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-notices-'))
  temps.push(root)
  writeFileSync(join(root, 'package.json'), JSON.stringify(manifest))
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(root, name, '..'), { recursive: true })
    writeFileSync(join(root, name), text)
  }
  return root
}

describe('packageRootOf：模块 id → 它所在的第三方包的根目录', () => {
  it('pnpm 的目录结构：取最里面那层 node_modules 之下的包名', () => {
    expect(packageRootOf('/repo/node_modules/.pnpm/react-dom@19.3.0_react@19.3.0/node_modules/react-dom/cjs/react-dom-client.production.js')).toBe(
      '/repo/node_modules/.pnpm/react-dom@19.3.0_react@19.3.0/node_modules/react-dom',
    )
  })

  it('带作用域的包名占两段（@scope/name）', () => {
    expect(packageRootOf('/repo/node_modules/.pnpm/@gravity-ui+icons@2.22.0_react@19.3.0/node_modules/@gravity-ui/icons/esm/Copy.js')).toBe(
      '/repo/node_modules/.pnpm/@gravity-ui+icons@2.22.0_react@19.3.0/node_modules/@gravity-ui/icons',
    )
  })

  it('普通的 node_modules、包里再嵌一层 node_modules（取最里面那个）', () => {
    expect(packageRootOf('/app/node_modules/marked/lib/marked.esm.js')).toBe('/app/node_modules/marked')
    expect(packageRootOf('/app/node_modules/a/node_modules/b/index.js')).toBe('/app/node_modules/a/node_modules/b')
  })

  it('去掉查询串；\\0 前缀的 commonjs 代理模块也认得出它背后的包', () => {
    expect(packageRootOf('/app/node_modules/lodash/debounce.js?commonjs-module')).toBe('/app/node_modules/lodash')
    expect(packageRootOf('\0/app/node_modules/react/index.js?commonjs-exports')).toBe('/app/node_modules/react')
  })

  it('Windows 的反斜杠路径', () => {
    expect(packageRootOf('C:\\app\\node_modules\\zod\\v4\\index.js')).toBe('C:/app/node_modules/zod')
  })

  it('自己的源码、工作区里的包（真实路径在 packages/ 下）、虚拟模块都不是第三方包', () => {
    expect(packageRootOf('/repo/apps/docs/src/App.tsx')).toBeUndefined()
    expect(packageRootOf('/repo/packages/ui/src/index.ts')).toBeUndefined()
    expect(packageRootOf('\0virtual:ddmc-guides')).toBeUndefined()
    expect(packageRootOf('\0vite/preload-helper.js')).toBeUndefined()
  })
})

describe('readNoticePackage：读包的名称、版本、许可证与许可证文件', () => {
  it('许可证字段是字符串：名称、版本、许可证、主页；LICENSE 与 NOTICE 都读，README 不读', () => {
    const root = fakePackage(
      { name: 'demo-lib', version: '1.2.3', license: 'Apache-2.0', homepage: 'https://example.com/demo' },
      { LICENSE: 'Apache License text\n', NOTICE: 'Demo notice\n', 'README.md': '# readme\n' },
    )
    const pkg = readNoticePackage(root)
    expect(pkg).toMatchObject({ name: 'demo-lib', version: '1.2.3', license: 'Apache-2.0', homepage: 'https://example.com/demo', root })
    expect(pkg.files.map((f) => f.name)).toEqual(['LICENSE', 'NOTICE'])
    expect(pkg.files.map((f) => f.text)).toEqual(['Apache License text\n', 'Demo notice\n'])
  })

  it('认得常见的许可证文件名写法：LICENSE.md、LICENCE、license.txt、LICENSE-MIT、COPYING；内容完全一样的只留一份', () => {
    const root = fakePackage(
      { name: 'names', version: '1.0.0', license: 'MIT' },
      { 'LICENSE.md': 'same text\n', LICENCE: 'same text\n', 'license.txt': 'other text\n', 'LICENSE-MIT': 'mit text\n', COPYING: 'copying text\n', 'licenses.json': '{}' },
    )
    const pkg = readNoticePackage(root)
    // 按文件名排序，内容相同的留先出现的那份（LICENCE 与 LICENSE.md 内容一样，留 LICENCE）；licenses.json 不是许可证文件
    expect(pkg.files.map((f) => f.name)).toEqual(['COPYING', 'LICENCE', 'LICENSE-MIT', 'license.txt'])
  })

  it('许可证字段是对象 {type}、或旧写法 licenses 数组：拼成可读的一行', () => {
    expect(readNoticePackage(fakePackage({ name: 'a', version: '1.0.0', license: { type: 'BSD-3-Clause' } })).license).toBe('BSD-3-Clause')
    expect(readNoticePackage(fakePackage({ name: 'b', version: '1.0.0', licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] })).license).toBe('MIT, Apache-2.0')
  })

  it('没有许可证文件、也没有许可证字段：如实记下，不编造', () => {
    const pkg = readNoticePackage(fakePackage({ name: 'bare', version: '0.1.0' }))
    expect(pkg.files).toEqual([])
    expect(pkg.license).toBe('UNKNOWN')
  })

  it('repository 写成字符串或对象都取出网址；没有 package.json 直接报错（不悄悄跳过）', () => {
    expect(readNoticePackage(fakePackage({ name: 'r1', version: '1.0.0', repository: 'github:owner/repo' })).homepage).toBe('github:owner/repo')
    expect(readNoticePackage(fakePackage({ name: 'r2', version: '1.0.0', repository: { url: 'git+https://github.com/o/r.git' } })).homepage).toBe('git+https://github.com/o/r.git')
    const empty = mkdtempSync(join(tmpdir(), 'ddmc-notices-'))
    temps.push(empty)
    expect(() => readNoticePackage(empty)).toThrow(/package\.json/)
  })

  it('仓库里真实装着的两个图标包：lucide-react 是 ISC、@gravity-ui/icons 是 MIT，许可证全文原样读出', () => {
    const lucide = readNoticePackage(join(APP_ROOT, 'node_modules/lucide-react'))
    expect(lucide).toMatchObject({ name: 'lucide-react', license: 'ISC' })
    expect(lucide.files[0]!.text).toBe(readFileSync(join(APP_ROOT, 'node_modules/lucide-react/LICENSE'), 'utf8'))
    expect(lucide.files[0]!.text).toContain('ISC License')
    const gravity = readNoticePackage(join(APP_ROOT, 'node_modules/@gravity-ui/icons'))
    expect(gravity).toMatchObject({ name: '@gravity-ui/icons', license: 'MIT' })
    expect(gravity.files[0]!.text).toContain('YANDEX LLC')
  })
})

describe('renderNotices：声明文件的正文', () => {
  const pkg = (name: string, license: string, text: string | undefined): NoticePackage => ({
    name,
    version: '1.0.0',
    license,
    homepage: `https://example.com/${name}`,
    root: `/x/${name}`,
    files: text === undefined ? [] : [{ name: 'LICENSE', text }],
  })

  it('开头说明文件由构建生成、怎么算出来的、有几个包；每个包按名称排序，写名称、版本、许可证、主页与许可证全文', () => {
    const text = renderNotices([pkg('zeta', 'MIT', 'ZETA LICENSE BODY\n'), pkg('alpha', 'ISC', 'ALPHA LICENSE BODY\n')])
    expect(text).toContain('Third-party notices')
    expect(text).toContain('generated by the production build')
    expect(text).toContain('2 packages')
    expect(text.indexOf('alpha 1.0.0')).toBeLessThan(text.indexOf('zeta 1.0.0'))
    for (const needle of ['License: ISC', 'License: MIT', 'https://example.com/alpha', 'ALPHA LICENSE BODY', 'ZETA LICENSE BODY']) expect(text).toContain(needle)
  })

  it('没有许可证文件的包：明说「包里没有许可证文件」，并写出它声明的许可证', () => {
    const text = renderNotices([pkg('bare', 'MIT', undefined)])
    expect(text).toMatch(/no license file/i)
    expect(text).toContain('License: MIT')
  })

  it('一个包有多个文件（LICENSE 与 NOTICE）：各自带文件名', () => {
    const multi: NoticePackage = { ...pkg('multi', 'Apache-2.0', 'L\n'), files: [{ name: 'LICENSE', text: 'LIC BODY\n' }, { name: 'NOTICE', text: 'NOTICE BODY\n' }] }
    const text = renderNotices([multi])
    expect(text).toContain('LICENSE')
    expect(text).toContain('NOTICE')
    expect(text).toContain('LIC BODY')
    expect(text).toContain('NOTICE BODY')
  })
})

describe('cssBannerPackages：产物 CSS 顶上的 /*! 包名 v版本 | 许可证 | 网址 */ 横幅', () => {
  it('认得 tailwindcss 的横幅，并按项目根解析出包目录', () => {
    const found = cssBannerPackages(['/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */\n.a{color:red}'], APP_ROOT)
    expect(found.map((pkg) => pkg.name)).toEqual(['tailwindcss'])
    expect(found[0]!.license).toBe('MIT')
  })

  it('横幅里的包解析不到（不是项目里的包）就不收；没有横幅就是空', () => {
    expect(cssBannerPackages(['/*! not-a-real-package-xyz v1.0.0 | MIT | x */'], APP_ROOT)).toEqual([])
    expect(cssBannerPackages(['.a{color:red}'], APP_ROOT)).toEqual([])
  })
})

describe('thirdPartyNoticesPlugin（generateBundle）', () => {
  type GenerateBundle = (this: { emitFile: (file: { type: string; fileName: string; source: string }) => void }, options: unknown, bundle: Record<string, unknown>) => void
  const run = (plugin: Plugin, bundle: Record<string, unknown>) => {
    const emitted: { fileName: string; source: string }[] = []
    ;(plugin.generateBundle as unknown as GenerateBundle).call({ emitFile: (file) => emitted.push(file) }, {}, bundle)
    return emitted
  }
  const chunk = (modules: Record<string, number>) => ({
    type: 'chunk',
    fileName: 'assets/x.js',
    modules: Object.fromEntries(Object.entries(modules).map(([id, renderedLength]) => [id, { renderedLength }])),
  })

  it('只构建时生效；文件名就是 third-party-notices.txt，页脚链接的地址（src/layout/notices.ts）与它一致，两处写法不能脱节', () => {
    const plugin = thirdPartyNoticesPlugin()
    expect(plugin.apply).toBe('build')
    expect(NOTICES_FILE_NAME).toBe('third-party-notices.txt')
    expect(NOTICES_HREF).toBe(`/${NOTICES_FILE_NAME}`)
  })

  it('有代码进了产物的模块才算：renderedLength 为 0（整个被摇树摇掉）的不收；第一方代码不收；同一个包只出现一次', () => {
    const lucide = join(APP_ROOT, 'node_modules/lucide-react')
    const emitted = run(thirdPartyNoticesPlugin(), {
      'assets/a.js': chunk({
        [`${lucide}/dist/esm/icons/sun.js`]: 120,
        [`${lucide}/dist/esm/icons/moon.js`]: 90,
        [join(APP_ROOT, 'node_modules/@gravity-ui/icons/esm/Copy.js')]: 0, // 整个被摇掉：这个包不算
        [join(APP_ROOT, 'src/App.tsx')]: 500,
      }),
    })
    expect(emitted).toHaveLength(1)
    expect(emitted[0]!.fileName).toBe(NOTICES_FILE_NAME)
    expect(emitted[0]!.source).toContain('lucide-react 0.533.0')
    expect(emitted[0]!.source.match(/^lucide-react 0\.533\.0$/gm)).toHaveLength(1)
    expect(emitted[0]!.source).not.toContain('@gravity-ui/icons')
    expect(emitted[0]!.source, '第一方的包（@ddmc-ds/*）不在声明里').not.toContain('@ddmc-ds/')
  })

  it('产出的文件以 UTF-8 BOM 开头、只有开头这一个，BOM 之后才是正文（F2 遗留 1：不带 charset 的 text/plain 也要按 UTF-8 解码）', () => {
    const lucide = join(APP_ROOT, 'node_modules/lucide-react')
    const emitted = run(thirdPartyNoticesPlugin(), { 'assets/a.js': chunk({ [`${lucide}/dist/esm/icons/sun.js`]: 120 }) })
    expect(emitted[0]!.source.charCodeAt(0), '第一个字符是 U+FEFF').toBe(0xfeff)
    expect(emitted[0]!.source.indexOf('﻿', 1), '正文里没有第二个 BOM').toBe(-1)
    expect(emitted[0]!.source.slice(1).startsWith('Third-party notices')).toBe(true)
    // renderNotices 本身仍是纯文本（不带 BOM）：BOM 是写文件时的编码标记，由插件加
    expect(renderNotices([]).charCodeAt(0)).not.toBe(0xfeff)
  })

  it('一个第三方包也没找到：报错（多半是模块 id 的写法变了），不悄悄产出一份空声明', () => {
    expect(() => run(thirdPartyNoticesPlugin(), { 'assets/a.js': chunk({ [join(APP_ROOT, 'src/App.tsx')]: 500 }) })).toThrow(/第三方/)
    expect(() => run(thirdPartyNoticesPlugin(), {})).toThrow(/第三方/)
  })
})
