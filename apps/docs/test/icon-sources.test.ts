// 文档站图标的来源守卫（跟进计划 F2、R1；设计负责人 2026-09-30 的补充要求：文档站图标对齐 HeroUI）。
//
// 实测 heroui.com 文档站用两套第三方开源图标：外壳（fumadocs）用 lucide（ISC），HeroUI 自己的组件与示例用 Gravity UI 图标（MIT）。
// 文档站在同一处用同一个图标：lucide-react、@gravity-ui/icons 两个包，只加在 apps/docs 里（DS-3：不引入 HeroUI 自己的代码与素材；
// 其余的包、工具不需要它们）。守住四件事：
// 1. 图标一律按名字引入（`import { Search } from 'lucide-react'`）：包都标了 sideEffects: false，只有这样打包时才只留下用到的图标，
//    首屏预算（build-lazy.test.ts 的 ENTRY_BUDGET_BYTES）才守得住；命名空间引入、动态图标（lucide-react/dynamic）会把整套图标带进来；
// 2. 外壳与页面的图标不再走叮咚的 Icon：ShellIcon、shell-icon-impl 已删除。@ddmc-ds/ui 的 Icon 只留在两处展示叮咚自己图标的内容页——
//    Icon 组件页的「全部图标」图库（IconGallery）和设计变量·版式页里的机型示意（LayoutScale）；
// 3. 两个包只在 apps/docs 的 package.json 里声明；
// 4. 每个图标都经 DocsIcon 渲染（对读屏隐藏、尺寸取 --size-* 变量），不直接把包里的图标组件写进页面。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const APP_ROOT = join(REPO_ROOT, 'apps/docs')
const SRC = join(APP_ROOT, 'src')
const ICON_PACKAGES = ['lucide-react', '@gravity-ui/icons'] as const

/** 文档站源码文件（不含预览入口 src/preview：它是组件预览应用，不属于外壳与页面） */
function sourceFiles(): string[] {
  return (readdirSync(SRC, { recursive: true }) as string[])
    .filter((entry) => /\.tsx?$/.test(entry) && !entry.startsWith('preview/') && !entry.endsWith('.d.ts'))
    .map((entry) => join(SRC, entry))
}

/** 这个文件里对图标包的每一处引入：整条语句（子句里没有引号和分号，没有分号的代码里不会从前一条一路匹配到这一条） */
function iconPackageImports(text: string): { statement: string; clause: string; source: string }[] {
  const out: { statement: string; clause: string; source: string }[] = []
  const packages = ICON_PACKAGES.map((name) => name.replace(/[/@-]/g, (c) => `\\${c}`)).join('|')
  for (const m of text.matchAll(new RegExp(`^import\\b([^;'"]*?)\\bfrom\\s*['"]((?:${packages})(?:/[^'"]*)?)['"]`, 'gm'))) {
    out.push({ statement: m[0], clause: m[1]!.trim(), source: m[2]! })
  }
  for (const m of text.matchAll(new RegExp(`^import\\s*['"]((?:${packages})(?:/[^'"]*)?)['"]`, 'gm'))) out.push({ statement: m[0], clause: '', source: m[1]! })
  return out
}

/** 只有 `{ A, B }`（可带 as 改名、type）的具名引入算合格 */
const isNamedImport = (clause: string) => /^(?:type\s+)?\{[^}]*\}$/.test(clause)

describe('图标包的引入写法', () => {
  const files = sourceFiles()

  it('扫到了文档站源码（防止路径写错让守卫空转），并且确实有文件在用这两个图标包', () => {
    expect(files.length).toBeGreaterThan(50)
    for (const name of ICON_PACKAGES) {
      expect(
        files.some((file) => iconPackageImports(readFileSync(file, 'utf8')).some((i) => i.source === name)),
        `${name} 应该至少有一处引入`,
      ).toBe(true)
    }
  })

  it('一律按名字引入：没有命名空间引入、默认引入、副作用引入，也没有 lucide-react 的动态图标', () => {
    const offenders = files.flatMap((file) =>
      iconPackageImports(readFileSync(file, 'utf8'))
        .filter((i) => !isNamedImport(i.clause) || /lucide-react\/(?:dynamic|dynamicIconImports)/.test(i.source))
        .map((i) => `${relative(REPO_ROOT, file)}: ${i.statement.replace(/\s+/g, ' ')}`),
    )
    expect(offenders).toEqual([])
  })

  it('图标经 DocsIcon 渲染：页面文件不把包里的图标组件直接当 JSX 标签写', () => {
    const offenders: string[] = []
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      const names = iconPackageImports(text).flatMap((i) => [...i.clause.matchAll(/(?:\bas\s+)?([A-Z]\w*)\s*[,}]/g)].map((m) => m[1]!))
      for (const name of names) if (new RegExp(`<${name}[\\s/>]`).test(text)) offenders.push(`${relative(REPO_ROOT, file)}: <${name}>`)
    }
    expect(offenders, '图标组件要传给 <DocsIcon icon={…} />，不直接当标签写').toEqual([])
  })
})

describe('叮咚的 Icon 不再出现在外壳与页面的图标里', () => {
  const ALLOWED = new Set(['pages/components/IconGallery.tsx', 'pages/tokens/LayoutScale.tsx'])

  it('@ddmc-ds/ui 的 Icon 只留在 IconGallery 与 LayoutScale 两处', () => {
    const offenders = sourceFiles()
      .filter((file) => /^import\s*(?:type\s*)?\{[^}]*\bIcon\b[^}]*\}\s*from\s*'@ddmc-ds\/ui'/m.test(readFileSync(file, 'utf8')))
      .map((file) => relative(SRC, file))
      .filter((file) => !ALLOWED.has(file))
    expect(offenders).toEqual([])
  })

  it('ShellIcon、shell-icon-impl 已经删除', () => {
    expect(existsSync(join(SRC, 'layout/ShellIcon.tsx'))).toBe(false)
    expect(existsSync(join(SRC, 'layout/shell-icon-impl.ts'))).toBe(false)
  })
})

describe('依赖只加在 apps/docs', () => {
  const manifestsOf = (dir: string) =>
    readdirSync(join(REPO_ROOT, dir))
      .map((name) => join(REPO_ROOT, dir, name, 'package.json'))
      .filter((file) => existsSync(file))

  it('lucide-react、@gravity-ui/icons 在 apps/docs 的 dependencies 里，别的包都没有', () => {
    const docs = JSON.parse(readFileSync(join(APP_ROOT, 'package.json'), 'utf8')) as { dependencies: Record<string, string> }
    for (const name of ICON_PACKAGES) expect(docs.dependencies[name], `apps/docs 应该依赖 ${name}`).toBeTruthy()

    const others = [join(REPO_ROOT, 'package.json'), ...['packages', 'apps', 'tools'].flatMap(manifestsOf)].filter((file) => file !== join(APP_ROOT, 'package.json'))
    expect(others.length).toBeGreaterThan(5)
    const offenders = others.flatMap((file) => {
      const json = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Record<string, string> | undefined>
      return ICON_PACKAGES.filter((name) => ['dependencies', 'devDependencies', 'peerDependencies'].some((field) => json[field]?.[name] !== undefined)).map(
        (name) => `${relative(REPO_ROOT, file)}: ${name}`,
      )
    })
    expect(offenders).toEqual([])
  })
})
