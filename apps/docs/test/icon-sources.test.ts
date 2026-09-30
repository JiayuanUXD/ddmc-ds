// 文档站图标的来源守卫（跟进计划 F2、R1；设计负责人 2026-09-30 的补充要求：文档站图标对齐 HeroUI）。
//
// 实测 heroui.com 文档站用两套第三方开源图标：外壳（fumadocs）用 lucide（ISC），HeroUI 自己的组件与示例用 Gravity UI 图标（MIT）。
// 文档站在同一处用同一个图标：lucide-react、@gravity-ui/icons 两个包，只加在 apps/docs 里（DS-3：不引入 HeroUI 自己的代码与素材；
// 其余的包、工具不需要它们）。守住四件事：
// 1. 图标一律按名字引入单个图标组件（`import { Search } from 'lucide-react'`）：包都标了 sideEffects: false，只有这样打包时才只留下用到的图标，
//    首屏预算（build-lazy.test.ts 的 ENTRY_BUDGET_BYTES）才守得住。「具名引入」还不够：`import { icons } from 'lucide-react'` 也是具名引入，
//    却把整套一千八百多个图标的表拉了进来（F2 评审 M3 指出守卫放过它），所以守卫看的是引入的名字——必须是一个图标组件，`icons`、`Icon`、
//    `createLucideIcon` 不行；命名空间引入、默认引入、副作用引入、动态 `import()`、`require()`、重导出整包、子路径（lucide-react/dynamic 等）也都不行。
//    守卫用 TypeScript 的语法树看源码（不靠正则：注释和字符串里的写法不会误报，多行写法、嵌在函数里的动态引入不会漏），
//    「守卫自己」一节用合成的源码证明各种写法都判得对；
// 2. 外壳与页面的图标不再走叮咚的 Icon：ShellIcon、shell-icon-impl 已删除。@ddmc-ds/ui 的 Icon 只留在两处展示叮咚自己图标的内容页——
//    Icon 组件页的「全部图标」图库（IconGallery）和设计变量·版式页里的机型示意（LayoutScale）；
// 3. 两个包只在 apps/docs 的 package.json 里声明；
// 4. 每个图标都经 DocsIcon 渲染（对读屏隐藏、尺寸取 --size-* 变量），不直接把包里的图标组件写进页面。
// 5. DocsIcon 的尺寸类型（DocsIconSize）与样式表（styles/icons.css）里的 [data-size] 规则一一对应：加新尺寸要两处一起加，漏了样式表那一处，
//    图标悄悄按默认的 16 画（F2 评审 M7）。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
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

/** 图标包的根入口里不是「一个图标组件」的导出。实测（lucide-react 0.533.0、@gravity-ui/icons 2.22.0）：lucide-react 的 5,517 个导出里 5,514 个是图标组件，
 * 另外三个是 `icons`（把整套图标收在一起的对象，引用它，一千八百多个图标一个也摇不掉）、`createLucideIcon`（造图标的函数）、`Icon`（带 iconNode 参数的基础组件，
 * 图标数据要自己带）；@gravity-ui/icons 的 799 个导出全是图标组件。图标组件的名字都是大写开头，小写开头的（icons、createLucideIcon）凭名字就挡得掉，
 * 所以这里只需要列大写开头的 Icon。lucide-react 在 package.json 里锁了精确版本，升级时照上面的办法再量一遍。 */
const NOT_A_SINGLE_ICON = new Set(['Icon'])
const isSingleIconName = (name: string) => /^[A-Z][A-Za-z0-9]*$/.test(name) && !NOT_A_SINGLE_ICON.has(name)

function parseSource(fileName: string, text: string): ts.SourceFile {
  return ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
}

/** 说明符是某个图标包或它的子路径（lucide-react/dynamic 之类），就返回这个包的名字 */
const iconPackageOf = (specifier: string) => ICON_PACKAGES.find((name) => specifier === name || specifier.startsWith(`${name}/`))

interface IconPackageUse {
  /** 这一处引入（或调用）的源码，压成一行，报错时给人看 */
  statement: string
  source: string
  /** 带进当前文件的本地名字（`import { Text as TextIcon }` 是 TextIcon）；只有合格的具名引入才有 */
  locals: string[]
  /** 不合格的地方，每条写明错在哪、是哪一句；空就是合格 */
  problems: string[]
}

/** 这份源码里对图标包的每一处引入：import 语句、`export … from` 重导出、`import x = require()`、动态 `import()`、`require()`。
 * 只引类型的（`import type …`、`{ type X }`）编译后不留痕迹，不算。 */
function scanIconPackageUses(sf: ts.SourceFile): IconPackageUse[] {
  const uses: IconPackageUse[] = []
  const add = (node: ts.Node, source: string): IconPackageUse => {
    const use: IconPackageUse = { statement: node.getText(sf).replace(/\s+/g, ' '), source, locals: [], problems: [] }
    uses.push(use)
    return use
  }
  const problem = (use: IconPackageUse, reason: string) => use.problems.push(`${reason}：${use.statement}`)
  const checkSubpath = (use: IconPackageUse, pkg: string) => {
    if (use.source !== pkg) problem(use, `从子路径 ${use.source} 引入（只许从包的根入口按名字引入，子路径会把整套图标或动态加载带进来）`)
  }
  /** `{ A, B as C }`（引入或重导出）里的每个名字都得是一个图标组件 */
  const checkNames = (use: IconPackageUse, specifiers: readonly (ts.ImportSpecifier | ts.ExportSpecifier)[], collectLocals: boolean) => {
    for (const specifier of specifiers) {
      if (specifier.isTypeOnly) continue
      const name = (specifier.propertyName ?? specifier.name).text
      if (!isSingleIconName(name)) problem(use, `${name} 不是单个图标组件`)
      else if (collectLocals) use.locals.push(specifier.name.text)
    }
  }

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const source = node.moduleSpecifier.text
      const pkg = iconPackageOf(source)
      const clause = node.importClause
      if (pkg && !clause?.isTypeOnly) {
        const use = add(node, source)
        checkSubpath(use, pkg)
        if (!clause) problem(use, '副作用引入')
        else if (clause.name) problem(use, '默认引入')
        else if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) problem(use, '命名空间引入（import * as）')
        else if (clause.namedBindings) checkNames(use, clause.namedBindings.elements, true)
      }
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) && !node.isTypeOnly) {
      const source = node.moduleSpecifier.text
      const pkg = iconPackageOf(source)
      if (pkg) {
        const use = add(node, source)
        checkSubpath(use, pkg)
        if (!node.exportClause) problem(use, '重导出整包（export *）')
        else if (ts.isNamespaceExport(node.exportClause)) problem(use, '重导出成命名空间（export * as）')
        else checkNames(use, node.exportClause.elements, false)
      }
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      !node.isTypeOnly &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteralLike(node.moduleReference.expression) &&
      iconPackageOf(node.moduleReference.expression.text)
    ) {
      problem(add(node, node.moduleReference.expression.text), '用 import … = require() 引入整包')
    } else if (ts.isCallExpression(node)) {
      const arg = node.arguments[0]
      const callee = node.expression
      const kind = callee.kind === ts.SyntaxKind.ImportKeyword ? '动态 import()' : ts.isIdentifier(callee) && callee.text === 'require' ? 'require()' : undefined
      if (kind && arg && ts.isStringLiteralLike(arg) && iconPackageOf(arg.text)) problem(add(node, arg.text), `${kind} 引入整包`)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return uses
}

/** 这份源码对图标包的引入里不合格的地方（合成的源码用它自检，真实文件也用它） */
function iconImportProblems(fileName: string, text: string): string[] {
  return scanIconPackageUses(parseSource(fileName, text)).flatMap((use) => use.problems)
}

/** 把图标包的组件直接当 JSX 标签写的地方（按本地名字认标签：`<Search />`、`<TextIcon />`） */
function directIconTags(sf: ts.SourceFile, locals: ReadonlySet<string>): string[] {
  const tags: string[] = []
  const visit = (node: ts.Node): void => {
    if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && ts.isIdentifier(node.tagName) && locals.has(node.tagName.text)) tags.push(node.tagName.text)
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return tags
}

describe('图标包的引入写法', () => {
  const files = sourceFiles()
  const parsed = files.map((file) => {
    const sf = parseSource(file, readFileSync(file, 'utf8'))
    return { file, sf, uses: scanIconPackageUses(sf) }
  })

  it('扫到了文档站源码（防止路径写错让守卫空转），并且确实有文件在用这两个图标包、解析出了引入的名字', () => {
    expect(files.length).toBeGreaterThan(50)
    for (const name of ICON_PACKAGES) {
      expect(
        parsed.some(({ uses }) => uses.some((use) => use.source === name)),
        `${name} 应该至少有一处引入`,
      ).toBe(true)
    }
    expect(parsed.flatMap(({ uses }) => uses.flatMap((use) => use.locals)).length, '引入的图标名字解析出来了（下面 JSX 标签那条守卫靠它，名字为空它就是空转）').toBeGreaterThan(5)
  })

  it('一律按名字引入单个图标组件：没有 icons、Icon 这类不是单个图标的名字，没有命名空间、默认、副作用、动态 import()、require、整包重导出，也没有子路径（lucide-react/dynamic 等）', () => {
    const offenders = parsed.flatMap(({ file, uses }) => uses.flatMap((use) => use.problems).map((problem) => `${relative(REPO_ROOT, file)}: ${problem}`))
    expect(offenders).toEqual([])
  })

  it('图标经 DocsIcon 渲染：页面文件不把包里的图标组件直接当 JSX 标签写', () => {
    const offenders = parsed.flatMap(({ file, sf, uses }) =>
      directIconTags(sf, new Set(uses.flatMap((use) => use.locals))).map((name) => `${relative(REPO_ROOT, file)}: <${name}>`),
    )
    expect(offenders, '图标组件要传给 <DocsIcon icon={…} />，不直接当标签写').toEqual([])
  })
})

describe('守卫自己：对各种写法的判定（合成的源码，不碰真实文件）', () => {
  // 修复轮 1（F2 评审 M3）：守卫原来只看「是不是 `{ … }` 的具名引入」，`import { icons } from 'lucide-react'` 也是具名引入，
  // 整套一千八百多个图标的表就这样被放了过去。合格的只有「按名字引入单个图标组件」。
  const BAD: [label: string, source: string][] = [
    ['引入整套图标表 icons', "import { icons } from 'lucide-react'"],
    ['icons 与别的图标写在一起', "import { PanelLeft, icons } from 'lucide-react'"],
    ['icons 改名引入', "import { icons as allIcons } from 'lucide-react'"],
    ['多行写法里夹着 icons', "import {\n  Search,\n  icons,\n} from 'lucide-react'"],
    ['引入基础组件 Icon（自带图标数据，不是一个具名的图标）', "import { Icon } from 'lucide-react'"],
    ['引入 createLucideIcon', "import { createLucideIcon } from 'lucide-react'"],
    ['命名空间引入 lucide-react', "import * as Lucide from 'lucide-react'"],
    ['命名空间引入 @gravity-ui/icons', "import * as GravityIcons from '@gravity-ui/icons'"],
    ['默认引入', "import Lucide from 'lucide-react'"],
    ['默认引入加具名引入', "import Lucide, { Search } from 'lucide-react'"],
    ['副作用引入', "import 'lucide-react'"],
    ['动态整包引入 lucide-react', "const all = await import('lucide-react')"],
    ['动态整包引入 @gravity-ui/icons', "const all = await import('@gravity-ui/icons')"],
    ['动态引入后取 icons', "import('lucide-react').then((m) => m.icons)"],
    ['require 整包', "const all = require('lucide-react')"],
    ['lucide-react/dynamic 的动态图标', "import { DynamicIcon } from 'lucide-react/dynamic'"],
    ['lucide-react/dynamicIconImports 的图标名表', "import dynamicIconImports from 'lucide-react/dynamicIconImports'"],
    ['重导出整包', "export * from 'lucide-react'"],
    ['重导出成命名空间', "export * as Lucide from '@gravity-ui/icons'"],
    ['重导出 icons', "export { icons } from 'lucide-react'"],
  ]
  const GOOD: [label: string, source: string][] = [
    ['按名字引入一个图标', "import { Search } from 'lucide-react'"],
    ['按名字引入几个图标', "import { PanelLeft, Search } from 'lucide-react'"],
    ['改名引入（Text 与页面里的文字撞名时）', "import { Text as TextIcon } from 'lucide-react'"],
    ['多行写法', "import {\n  Airplay,\n  Moon,\n  Sun,\n} from 'lucide-react'"],
    ['@gravity-ui/icons 按名字引入', "import { Check, Copy } from '@gravity-ui/icons'"],
    ['只引类型的语句', "import type { LucideIcon } from 'lucide-react'"],
    ['类型说明符夹在具名引入里', "import { type LucideProps, Search } from 'lucide-react'"],
    ['别的包的 icons 不归这个守卫管', "import { icons } from 'some-other-package'"],
    ['注释和字符串里的写法不是引入', "// import { icons } from 'lucide-react'\nconst example = \"import * as L from 'lucide-react'\""],
  ]

  it.each(BAD)('不合格：%s', (_label, source) => {
    expect(iconImportProblems('sample.tsx', source), source).not.toEqual([])
  })

  it.each(GOOD)('合格：%s', (_label, source) => {
    expect(iconImportProblems('sample.tsx', source), source).toEqual([])
  })

  it('报出的问题写明是哪一句、错在哪（改守卫时别把提示弄丢）', () => {
    const [problem] = iconImportProblems('sample.tsx', "import { PanelLeft, icons } from 'lucide-react'")
    expect(problem).toContain('icons')
    expect(problem).toContain('lucide-react')
  })
})

describe('守卫自己：图标组件直接当 JSX 标签写', () => {
  const tagsIn = (source: string) => {
    const sf = parseSource('sample.tsx', source)
    return directIconTags(sf, new Set(scanIconPackageUses(sf).flatMap((use) => use.locals)))
  }

  it('<Search /> 和改名后的 <TextIcon>…</TextIcon> 都抓得到', () => {
    expect(tagsIn("import { Search } from 'lucide-react'\nexport const A = () => <Search size={16} />")).toEqual(['Search'])
    expect(tagsIn("import { Text as TextIcon } from 'lucide-react'\nexport const A = () => <TextIcon>x</TextIcon>")).toEqual(['TextIcon'])
  })

  it('当 icon 属性传给 DocsIcon、或别处来的同名组件，不算', () => {
    expect(tagsIn("import { Search } from 'lucide-react'\nexport const A = () => <DocsIcon icon={Search} size=\"md\" />")).toEqual([])
    expect(tagsIn("import { Search } from './Search'\nexport const A = () => <Search />")).toEqual([])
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

describe('图标尺寸：DocsIconSize 与 styles/icons.css 一一对应', () => {
  // DocsIcon.tsx 里写着「样式表里每个取值一条规则，要加新尺寸两处一起加」——靠人记的事交给测试。各个尺寸真正画出来是不是那么大，由
  // test/browser/icons.test.tsx 按页面上的每处图标逐个量；这里守的是「类型里有、样式表里没有」这种量不出来的遗漏。
  const docsIcon = readFileSync(join(SRC, 'icons/DocsIcon.tsx'), 'utf8')
  const css = readFileSync(join(SRC, 'styles/icons.css'), 'utf8')
  const declared = (/export type DocsIconSize = ([\d\s|]+)/.exec(docsIcon)?.[1] ?? '')
    .split('|')
    .map((n) => Number(n.trim()))
    .filter((n) => n > 0)
  const defaultSize = Number(/\bsize = (\d+)/.exec(docsIcon)?.[1])
  const baseRule = /\.docs-icon\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
  const rules = [...css.matchAll(/\.docs-icon\[data-size='(\d+)'\]\s*\{([^}]*)\}/g)].map((m) => ({ size: Number(m[1]), body: m[2]! }))
  const ascending = (a: number, b: number) => a - b

  it('解析出了类型里的尺寸、默认尺寸和样式表里的规则（防止写法变了让下面的断言空转）', () => {
    expect(declared.length).toBeGreaterThan(1)
    expect(Number.isInteger(defaultSize)).toBe(true)
    expect(baseRule).not.toBe('')
    expect(rules.length).toBeGreaterThan(0)
  })

  it('默认尺寸由 .docs-icon 自己给（宽高都取 --size-<默认值>）；其余每个尺寸各有一条 [data-size] 规则，宽高都取 --size-<尺寸>，样式表里没有类型里没有的尺寸', () => {
    expect(declared, '默认尺寸是类型允许的尺寸').toContain(defaultSize)
    expect(baseRule).toContain(`width: var(--size-${defaultSize})`)
    expect(baseRule).toContain(`height: var(--size-${defaultSize})`)
    expect(rules.map((rule) => rule.size).sort(ascending)).toEqual(declared.filter((n) => n !== defaultSize).sort(ascending))
    for (const { size, body } of rules) {
      expect(body, `${size} 的规则：宽`).toContain(`width: var(--size-${size})`)
      expect(body, `${size} 的规则：高`).toContain(`height: var(--size-${size})`)
    }
  })
})
