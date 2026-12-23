// 文档站图标包子集（阶段 3 任务 4 需求 5，阶段方案 §4「文档站图标包」）：只有 Icon 组件页外壳里的「全部图标」
// 图库（src/pages/components/IconGallery.tsx，唯一的调用方）按需加载并注册全部图标（@ddmc-ds/ui/icon-registry、
// icon-registry-all）；其它一切——包括全部组件/楼层的示例预览，也包括 Icon 自己的示例预览（预览入口不能有按需加载，
// 见 src/main-preview.tsx 与 test/preview-entry.test.ts）——只打包整站实际用到的图标：按 packages/{ui,biz,blocks}/src 全部实现与示例
// 源码、文档站自己的 apps/docs/src（外壳与页面）、content/ 下的页面配置与模拟数据，提取出与
// ICON_NAMES 的交集，构建时把 packages/ui/src/icon/raw-svgs.ts 的全量 glob 换成只含这个子集的窄导入。
//
// 与 apps/export/scripts/icon-subset.ts 是同一种"按文件路径整体替换 raw-svgs.ts"的 Vite load()
// 钩子写法（不跨 apps 相互 import，两处各自独立维护，互不牵连——那边改了不会影响这里，这里改了
// 也不会影响那边的导出预算），但扫描范围刻意不同：
//   - 这里*包含* `*.demos.tsx`：文档站的 PreviewComponent.tsx 真的会执行每一个 demo 的
//     render()，示例专属的图标用量必须算进子集，漏算会导致预览缺图标。
//   - apps/export 的图标子集扫描*排除* demos：导出的是真实页面，从不渲染示例，示例专属的图标
//     算进去只会不必要地放大导出产物。
// 两处刻意不同，不是疏漏。
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { extractStringLiterals } from '@ddmc-ds/page/component-scan'
import { ICON_NAMES } from '@ddmc-ds/ui/icon-names'
import type { Plugin } from 'vite'

/** 扫描范围除了三个包的实现与示例，还有文档站自己的 `apps/docs/src`：文档站自己用到的叮咚图标也要进子集，否则生产构建里这些图标会缺。
 * 跟进计划 F2 之前，这里主要是外壳的搜索框（Search）、菜单（Burger）、复制（Copy）等；现在外壳与页面的图标改用 lucide-react、@gravity-ui/icons
 * （按名字 import，不是字符串字面量，也不走叮咚的 Icon 与这份子集），apps/docs/src 里只剩设计变量·版式页的机型示意（LayoutScale.tsx 的 iPhone）
 * 还在用叮咚 Icon；Icon 组件页的「全部图标」图库另走按需加载的全量图标，不受子集限制。目录仍然要扫：以后文档站再用叮咚图标，不用记得来改这里。 */
const SCAN_ROOTS = ['packages/ui/src', 'packages/biz/src', 'packages/blocks/src', 'apps/docs/src']

/** Icon 自己的目录下，`names.ts` 是生成的图标名清单（`z.enum(ICON_NAMES)` 的来源），字面量列出
 * 全部 199 个名字——扫进闭包会让"子集"失去意义（与 apps/export 排除 Icon 目录本身同一个理由，
 * 见该文件顶部注释），只精确排除这一个文件名；同目录下 `icon.demos.tsx`（真实用到 6 个图标）、
 * `Icon.tsx`/`registry.ts`/`all-svgs-lazy.ts`（都不含图标名字面量，扫了也不会误增）仍然参与扫描。 */
const EXCLUDE_FILENAMES = new Set(['names.ts'])

function walkSourceFiles(dir: string, out: string[]): void {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      walkSourceFiles(join(dir, entry.name), out)
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry.name) || EXCLUDE_FILENAMES.has(entry.name)) continue
    out.push(join(dir, entry.name))
  }
}

function walkJsonFiles(dir: string, out: string[]): void {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      walkJsonFiles(join(dir, entry.name), out)
      continue
    }
    if (entry.name.endsWith('.json')) out.push(join(dir, entry.name))
  }
}

/** value（页面配置或模拟数据的 JSON 值）里出现的字符串，与 knownIcons 取交集后并入 found——
 * 与 apps/export/scripts/icon-subset.ts 的 collectFromJsonValue 同一套逻辑（那边只服务单页，
 * 这里服务全部 content/ 内容），各自独立实现，不为了复用几行代码牵出一条 apps 间的 import。 */
function collectFromJsonValue(value: unknown, knownIcons: ReadonlySet<string>, found: Set<string>): void {
  if (typeof value === 'string') {
    if (knownIcons.has(value)) found.add(value)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectFromJsonValue(item, knownIcons, found)
    return
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectFromJsonValue(item, knownIcons, found)
  }
}

/** 算出文档站整站会用到的图标名子集（排序去重）。`repoRoot` 是仓库根目录的绝对路径。 */
export function collectDocsIconNames(repoRoot: string): string[] {
  const knownIcons = new Set<string>(ICON_NAMES)
  const found = new Set<string>()

  const sourceFiles: string[] = []
  for (const root of SCAN_ROOTS) walkSourceFiles(join(repoRoot, root), sourceFiles)
  for (const file of sourceFiles) {
    for (const literal of extractStringLiterals(readFileSync(file, 'utf8'))) {
      if (knownIcons.has(literal)) found.add(literal)
    }
  }

  const contentFiles: string[] = []
  walkJsonFiles(join(repoRoot, 'content'), contentFiles)
  for (const file of contentFiles) {
    let parsed: unknown
    try {
      parsed = JSON.parse(readFileSync(file, 'utf8'))
    } catch {
      continue // 不是这个函数的职责范围，manifest/check:pages 等命令另外校验 JSON 是否合法
    }
    collectFromJsonValue(parsed, knownIcons, found)
  }

  return [...found].sort()
}

const SIZES = [12, 16, 24, 32] as const

/**
 * 只在文档站构建生效的 Vite 插件：把 `@ddmc-ds/ui` 的 `packages/ui/src/icon/raw-svgs.ts`
 * （`Icon.tsx` 全量 glob 的唯一来源）整体替换成只含 `iconNames` 的窄导入——按文件路径匹配而不是
 * 正则改写 `Icon.tsx` 的源码，与 apps/export 那份同构。通用图标导入全部 4 个尺寸；抽屉专用 Sheet Close 只导入设计提供的 24px。
 */
export function docsIconSubsetPlugin(opts: { iconNames: string[] }): Plugin {
  let matchedTargetFile = false
  return {
    name: 'ddmc-docs-icon-subset',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith('/icon/raw-svgs.ts')) return null
      matchedTargetFile = true
      const importLines: string[] = []
      const entries: string[] = []
      let i = 0
      for (const name of opts.iconNames) {
        // Sheet Close 是设计只提供 24px 的抽屉专用素材。
        for (const size of (name === 'Close filled' ? [16] : ['Sheet Close', 'Coupon Close'].includes(name) ? [24] : name === 'Cart' ? [11, 12, 14, 16, 24, 32] : ['Pluses', 'Minuses'].includes(name) ? [12, 14, 16, 24, 32] : SIZES)) {
          const varName = `__icon_${i++}`
          const path = `./svg/${name}/${size}.svg`
          importLines.push(`import ${varName} from ${JSON.stringify(`${path}?raw`)}`)
          entries.push(`${JSON.stringify(path)}: ${varName}`)
        }
      }
      return [...importLines, `export const RAW_SVGS = { ${entries.join(', ')} }`].join('\n')
    },
    /** 保险丝：与 apps/export/scripts/icon-subset.ts 的 iconSubsetPlugin 同一个理由——`load()`
     * 匹配文件路径的方式一旦失效（文件改名/挪动），插件会静默退化成空操作，产物带上全部图标而
     * 没有任何提示。构建正常收尾但从没命中过目标文件时直接中止构建。 */
    buildEnd(error) {
      if (matchedTargetFile || error) return
      throw new Error(
        '文档站图标子集插件（ddmc-docs-icon-subset）构建期间没有匹配到 packages/ui/src/icon/raw-svgs.ts，' +
          '子集机制未生效，产物会带上全部图标而不是按整站用量算出的子集。请检查该文件是否被改名或移动，' +
          '并同步更新 apps/docs/scripts/icon-subset.ts 里的路径匹配。',
      )
    },
  }
}
