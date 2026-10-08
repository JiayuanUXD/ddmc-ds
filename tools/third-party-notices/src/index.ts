// 位置：tools/third-party-notices（整体评审 Minor-9 从 apps/docs/scripts/third-party-notices.ts 挪来；文档站原路径保留再导出，导出应用经 package.json 依赖引用）。
// 第三方许可声明（F2 评审、修复轮 1）：文档站生产构建的产物里带着第三方包的代码（React、react-dom、react-router、marked、zod、antd-mobile、两个图标包……），
// ISC、MIT 这些许可证都要求随代码附上版权与许可声明；原来产物里没有，连 `@license` 横幅也没有（构建默认压掉）。这里让构建自己生成一份
// third-party-notices.txt 放进产物根目录，站点页脚有链接指向它（src/layout/Shell.tsx）。
//
// 怎么知道哪些包进了产物：看构建的模块图。`generateBundle` 收到的每个 chunk 带着 `modules`（有代码进了这个 chunk 的模块，含 `renderedLength`）；
// 模块 id 落在某个 `node_modules/<包>/` 之下，这个包就是产物里的第三方代码（整个被摇树摇掉的模块 renderedLength 是 0，不算）。
// 另外 CSS 产物顶上可能有 `/*! 包名 v版本 | 许可证 | 网址 */` 这种横幅（Tailwind 的预设样式就有），按横幅里的包名补上——tailwindcss 是开发依赖，
// 它的样式却进了产物。
//
// 为什么不用 `pnpm licenses list --prod --json`：它列的是 apps/docs 的全部生产依赖，实测 145 个，其中一大半没有进站点——typescript、prettier、style-dictionary、
// memfs、glob、chalk、commander 与 assert、buffer、stream 这类 Node 的 polyfill，来自 @ddmc-ds/figma-tools、@ddmc-ds/page 这些只在 Node 里跑的工具，
// 还有 antd-mobile 里没被用到的组件的依赖（dayjs、@floating-ui/*、rc-field-form……）。把它们写进声明，等于说站点带着它们，是错的；反过来，
// 开发依赖 tailwindcss 按「生产依赖」算会漏掉。实测这次进产物的第三方包是 pnpm 那份清单的子集（没有一个在清单之外）再加 tailwindcss。
// 许可证全文读包自己目录里的 LICENSE、NOTICE 等文件（node_modules 里的原文），不手写、不改写。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

export const NOTICES_FILE_NAME = 'third-party-notices.txt'

/** 写文件时放在最前面的 UTF-8 BOM（F2 遗留 1，复审 Minor 1）。声明里有中文（标题行、个别包的版权人）与弯引号、©，而 `vite preview` 等静态服务器按扩展名
 * 给 `Content-Type: text/plain`、不带 charset，Chromium 这时按 windows-1252 解码，整份乱码；开头有 BOM，浏览器就按 UTF-8 解码（实测）。
 * 只加在写出的文件上，renderNotices 返回的仍是纯文本。文档站与导出页（apps/export 原样拷贝插件产出的文件）的声明都带 BOM */
export const UTF8_BOM = '\uFEFF'

export interface NoticeFile {
  name: string
  text: string
}

export interface NoticePackage {
  name: string
  version: string
  /** 包的 package.json 里声明的许可证（SPDX 表达式或旧写法拼成的一行），读不出来是 UNKNOWN */
  license: string
  homepage: string | undefined
  /** 包的根目录（node_modules 里那一份） */
  root: string
  /** 包自带的许可证文件（LICENSE、NOTICE 等），按文件名排序、内容相同的只留一份；一个都没有就是空 */
  files: NoticeFile[]
}

/** 模块 id（可能带 ?查询串、\0 前缀，Windows 的反斜杠）→ 它所在的第三方包的根目录；不在 node_modules 里（自己的源码、工作区里的包、虚拟模块）返回 undefined。
 * 取最里面那一层 node_modules：pnpm 的 `.pnpm/<包>@<版本>/node_modules/<包>/…` 与包里再嵌的 node_modules 都落在对的包上 */
export function packageRootOf(moduleId: string): string | undefined {
  const id = moduleId.replace(/^\0/, '').split('?')[0]!.replace(/\\/g, '/')
  const marker = '/node_modules/'
  const at = id.lastIndexOf(marker)
  if (at === -1) return undefined
  const rest = id.slice(at + marker.length).split('/')
  const nameSegments = rest[0]!.startsWith('@') ? 2 : 1
  if (rest.length <= nameSegments) return undefined
  return id.slice(0, at + marker.length) + rest.slice(0, nameSegments).join('/')
}

interface Manifest {
  name?: string
  version?: string
  license?: string | { type?: string }
  licenses?: { type?: string }[]
  homepage?: string
  repository?: string | { url?: string }
}

function licenseOf(manifest: Manifest): string {
  if (typeof manifest.license === 'string') return manifest.license
  if (manifest.license?.type) return manifest.license.type
  const types = manifest.licenses?.map((entry) => entry.type).filter((type): type is string => !!type)
  return types && types.length > 0 ? types.join(', ') : 'UNKNOWN'
}

/** 许可证文件：LICENSE、LICENSE.md、LICENSE.txt、LICENCE、LICENSE-MIT、COPYING，以及 Apache 要求一并附上的 NOTICE（不分大小写）；licenses.json 这类不算 */
const LICENSE_FILE = /^(?:licen[sc]e|copying|notice)(?:[-._].*)?$/i

function readLicenseFiles(root: string): NoticeFile[] {
  const files: NoticeFile[] = []
  const seen = new Set<string>()
  for (const name of readdirSync(root).sort()) {
    if (!LICENSE_FILE.test(name) || !statSync(join(root, name)).isFile()) continue
    const text = readFileSync(join(root, name), 'utf8')
    if (seen.has(text)) continue
    seen.add(text)
    files.push({ name, text })
  }
  return files
}

/** 读一个包：名称、版本、许可证、主页、随包的许可证文件。没有 package.json 直接报错（不悄悄跳过一个进了产物的包） */
export function readNoticePackage(root: string): NoticePackage {
  const manifestPath = join(root, 'package.json')
  if (!existsSync(manifestPath)) throw new Error(`第三方许可声明：${root} 里没有 package.json，读不出这个包的名称与许可证`)
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest
  const repository = typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url
  return {
    name: manifest.name ?? root.split('/').slice(-1)[0]!,
    version: manifest.version ?? 'unknown',
    license: licenseOf(manifest),
    homepage: manifest.homepage ?? repository,
    root,
    files: readLicenseFiles(root),
  }
}

// CSS 产物顶上的「/*! 包名 v版本 | 许可证 | 网址 */」横幅（Tailwind 输出的预设样式就带着）：按横幅里的包名在项目里解析出包目录，读出名称、版本、许可证与许可证文件。
// 解析不到的（不是项目里的包）不收。
export function cssBannerPackages(cssSources: readonly string[], projectRoot: string): NoticePackage[] {
  const require = createRequire(join(projectRoot, 'package.json'))
  const found = new Map<string, NoticePackage>()
  for (const source of cssSources) {
    for (const match of source.matchAll(/\/\*!\s*((?:@[\w.-]+\/)?[\w.-]+)\s+v\d[\w.+-]*\s*\|/g)) {
      let manifestPath: string
      try {
        manifestPath = require.resolve(`${match[1]!}/package.json`)
      } catch {
        continue
      }
      const pkg = readNoticePackage(dirname(manifestPath))
      found.set(`${pkg.name}@${pkg.version}`, pkg)
    }
  }
  return [...found.values()]
}

const RULE = '='.repeat(80)
const THIN_RULE = '-'.repeat(80)

/**
 * 声明文件开头说明里随产物变化的三处（接手整修 B：apps/export 的单页导出复用本脚本，各自写自己的标题）：
 * 标题里的产物名、生成它的脚本、「代码进了哪里」。缺省是文档站自己的写法，文档站的输出与原来逐字相同。
 */
export interface NoticesHeader {
  /** 标题里「Third-party notices - 」之后的部分 */
  product: string
  /** 「This file is generated by the production build (…)」括号里的脚本路径 */
  generator: string
  /** 「whose code is included in …」：代码进了哪个产物 */
  artifact: string
}

export const DOCS_NOTICES_HEADER: NoticesHeader = {
  product: 'DDMC design system docs site (叮咚设计系统文档站)',
  generator: 'apps/docs/scripts/third-party-notices.ts',
  artifact: 'the published site',
}

/** 声明文件的正文：开头说明，然后每个包一段（名称、版本、许可证、主页、许可证文件原文），按名称（再按版本）排序 */
export function renderNotices(packages: readonly NoticePackage[], header: NoticesHeader = DOCS_NOTICES_HEADER): string {
  const sorted = [...packages].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.version < b.version ? -1 : a.version > b.version ? 1 : 0))
  const count = sorted.length
  const lines = [
    `Third-party notices - ${header.product}`,
    '',
    `This file is generated by the production build (${header.generator}); it is not edited by hand.`,
    `It lists the ${count} package${count === 1 ? '' : 's'} whose code is included in ${header.artifact}, found from the build's module graph`,
    '(a package counts when at least one of its modules contributes code to an output chunk, plus packages named in CSS banners),',
    'each with the license it declares and the license files it ships, copied from the package as installed.',
    '',
  ]
  for (const pkg of sorted) {
    lines.push(RULE, `${pkg.name} ${pkg.version}`, `License: ${pkg.license}`)
    if (pkg.homepage) lines.push(`Homepage: ${pkg.homepage}`)
    lines.push(THIN_RULE)
    if (pkg.files.length === 0) {
      lines.push(`(The package ships no license file; its package.json declares the license above. No license text is reproduced here.)`, '')
      continue
    }
    for (const file of pkg.files) {
      lines.push(`[${file.name}]`, file.text.replace(/\s+$/, ''), '')
    }
  }
  return lines.join('\n')
}

export interface ThirdPartyNoticesOptions {
  /** 插件名；缺省是文档站的 */
  name?: string
  /** 声明开头的说明；缺省是文档站的（DOCS_NOTICES_HEADER） */
  header?: NoticesHeader
  /**
   * 除了最终产物 CSS 顶上的横幅，还在压缩之前逐个 CSS 模块找横幅（缺省 false，文档站不用）。apps/export 需要它：导出页的 CSS 里
   * antd-mobile 的样式排在前面，Tailwind 的横幅到了文件中间，压缩时被去掉，只看最终产物会漏掉 tailwindcss（接手整修 B）。
   */
  cssModuleBanners?: boolean
}

/** 构建时把第三方许可声明作为产物文件放进产物根目录（只在 `vite build` 时生效）。一个第三方包也没找到就报错：多半是模块 id 的写法变了，不悄悄产出一份空声明。
 * 不传参数就是文档站原来的行为；apps/export 的单页导出传自己的 name 与 header（接手整修 B） */
export function thirdPartyNoticesPlugin(options: ThirdPartyNoticesOptions = {}): Plugin {
  let projectRoot = process.cwd()
  const moduleCss: string[] = []
  return {
    name: options.name ?? 'ddmc-docs-third-party-notices',
    apply: 'build',
    configResolved(config) {
      projectRoot = config.root
    },
    // 只在 cssModuleBanners 时收集：每个 CSS 模块转换后（Tailwind 已展开、还没压缩）的源码，交给下面同一个横幅解析
    transform(code, id) {
      if (options.cssModuleBanners && /\.css(?:$|\?)/.test(id) && code.includes('/*!')) moduleCss.push(code)
      return null
    },
    generateBundle(_options, bundle) {
      const roots = new Set<string>()
      const cssSources: string[] = [...moduleCss]
      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk') {
          for (const [id, info] of Object.entries(item.modules)) {
            if (info.renderedLength <= 0) continue
            const root = packageRootOf(id)
            if (root) roots.add(root)
          }
        } else if (item.fileName.endsWith('.css')) {
          cssSources.push(typeof item.source === 'string' ? item.source : Buffer.from(item.source).toString('utf8'))
        }
      }
      const packages = new Map<string, NoticePackage>()
      for (const root of roots) {
        const pkg = readNoticePackage(root)
        packages.set(`${pkg.name}@${pkg.version}`, pkg)
      }
      for (const pkg of cssBannerPackages(cssSources, projectRoot)) packages.set(`${pkg.name}@${pkg.version}`, pkg)
      if (packages.size === 0) {
        throw new Error('第三方许可声明：构建产物里没有找到任何第三方包（node_modules 下的模块）。多半是模块 id 的写法变了，先检查 tools/third-party-notices/src/index.ts 的 packageRootOf，不能产出一份空的声明')
      }
      this.emitFile({ type: 'asset', fileName: NOTICES_FILE_NAME, source: UTF8_BOM + renderNotices([...packages.values()], options.header) })
    },
  }
}
