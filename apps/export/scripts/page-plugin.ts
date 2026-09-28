// 导出构建用：校验单个页面，算出它的打包清单（用到的楼层/骨架/模拟数据组/资源），并提供一个
// Vite 插件，把清单组装成虚拟模块 `virtual:ddmc-page`——只静态导入这一页用到的东西，
// 不是整个楼层/骨架/模拟数据仓库。参考只读的 ~/App/ddds/scripts/vite-plugins/ddmc-page.ts、
// scripts/page-registry.ts 重写：英文标识符、按本仓库共享接口 C/D 的新约定实现。
//
// 「per-page registry」的关键：楼层/骨架不是从 @ddmc-ds/blocks 主入口一次性全部导入（那样会把
// 全部 8 个楼层 + 2 个骨架都打进每一页），而是按页面配置里实际用到的类型名，各自算出一个子路径
// （packages/blocks/package.json 新增的 "./blocks/*"/"./templates/*" 导出）单独导入。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import type { ContractRegistry, PageConfig } from '@ddmc-ds/page/core'
import { collectContentRefs, pageConfigSchema, validatePage } from '@ddmc-ds/page/core'
import type { Issue } from '@ddmc-ds/page/core'
import { loadContent } from '@ddmc-ds/page/node'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import type { Plugin } from 'vite'

/** 页面校验未通过（存在 E_ 级别问题）时抛出；message 已经是格式化好的中文多行文本 */
export class PageValidationError extends Error {}

function formatIssue(pageId: string, issue: Issue): string {
  const path = issue.path === '' ? '(根)' : issue.path
  const hint = issue.hint ? `（建议：${issue.hint}）` : ''
  return `${pageId}  ${issue.code}  ${path}  ${issue.message}${hint}`
}

/**
 * 楼层类型（PascalCase 注册表键，如 "ProductGallery"）→ 子路径 + 具名导出。
 * 约定：目录名是类型名转 kebab-case（"product-gallery"），导出名是类型名转 camelCase 加 Block
 * 后缀（"productGalleryBlock"）——与 packages/blocks/src/index.ts 里手写的映射保持一致，
 * packages/blocks/test/subpath-naming.test.ts 钉住了这个约定（每个注册的楼层/骨架都会被检查）。
 * `apps/export/scripts/icon-subset.ts` 复用这个函数在磁盘上定位楼层的源码目录。
 */
export function kebabFromPascal(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function camelFromPascal(name: string): string {
  return name.length > 0 ? name[0]!.toLowerCase() + name.slice(1) : name
}

export interface BlockUsage {
  /** 楼层注册表键（page.json 里 slots[].type 的取值），如 "ProductGallery"；同时也是它的契约名 */
  type: string
  /** 子路径导入说明符，如 "@ddmc-ds/blocks/blocks/product-gallery" */
  subpath: string
  /** 该模块的具名导出，如 "productGalleryBlock" */
  exportName: string
  /** 源码目录的绝对路径，如 <repoRoot>/packages/blocks/src/product-gallery（供图标子集扫描用） */
  sourceDir: string
}

export interface TemplateUsage {
  /** 骨架注册表键（page.json 里 template.type 的取值），如 "secondary" */
  type: string
  subpath: string
  exportName: string
  /** 源码目录的绝对路径，如 <repoRoot>/packages/blocks/src/templates/secondary */
  sourceDir: string
  /** 契约名（如 "SecondaryTemplate"），来自 templateContracts 注册表而不是字符串拼接猜测 */
  contractName: string
}

export interface PagePlan {
  id: string
  config: PageConfig
  blocks: BlockUsage[]
  templates: TemplateUsage[]
  /** 引用到的模拟数据文件名（不含扩展名）：page.json 里直接出现的 $mock，加上这些文件的值内部再
   * 引用到的 $mock 文件，跨文件任意深度（final-fix D2 需求 2，`collectContentRefs` 计算） */
  mockFiles: string[]
  /** 引用到的资源相对路径（相对 content/assets）：page.json（含浮层）与引用到的每一层模拟数据文件
   * 内部出现的 $asset，跨文件任意深度（final-fix D2 需求 2，与 mockFiles 用同一次遍历算出） */
  assetPaths: string[]
}

function surfacesOf(config: PageConfig): { template: PageConfig['template']; slots: PageConfig['slots'] }[] {
  return [{ template: config.template, slots: config.slots }, ...Object.values(config.overlays ?? {})]
}

function collectUsage(config: PageConfig): { blockTypes: string[]; templateTypes: string[] } {
  const blockTypes = new Set<string>()
  const templateTypes = new Set<string>()
  for (const surface of surfacesOf(config)) {
    templateTypes.add(surface.template.type)
    for (const entries of Object.values(surface.slots)) {
      for (const entry of entries) blockTypes.add(entry.type)
    }
  }
  return { blockTypes: [...blockTypes].sort(), templateTypes: [...templateTypes].sort() }
}

/**
 * 读取、校验并规划单个页面。校验先行（需求：先校验，有 E_ 级别问题直接中止导出，中文输出）——
 * 用真实注册表（blockContracts/templateContracts）与真实内容（loadContent(content/)）跑
 * validatePage，与 `pnpm check:pages` 同一套校验逻辑，不是另外写一份。
 */
export function planPage(repoRoot: string, pageId: string): PagePlan {
  const pageFile = join(repoRoot, 'content', 'pages', pageId, 'page.json')
  if (!existsSync(pageFile)) throw new Error(`找不到页面配置：${pageFile}`)

  const raw: unknown = JSON.parse(readFileSync(pageFile, 'utf8'))
  const contentRoot = join(repoRoot, 'content')
  const content = loadContent(contentRoot)
  const registry: ContractRegistry = { blocks: blockContracts, templates: templateContracts }
  // E_TOKEN_PATH（阶段 3 修复轮 Track D，final-review.md I4）：这里同 `pnpm check:pages` 一样是纯
  // node 端构建脚本（Vite 插件的 resolveId/load 钩子跑在 node 里，不是浏览器运行时），可以安全读取
  // 精简设计变量清单；清单本身与解析结果都不会进入下面 `ddmcPagePlugin` 组装的虚拟模块
  // （`config`/`registry`/`mocks`/`assets`），只用于这一步的校验，不会被打进导出产物。
  const tokenManifest = loadLiteTokenManifest()

  const issues = validatePage(raw, registry, content, tokenManifest)
  const errors = issues.filter((issue) => issue.level === 'error')
  if (errors.length > 0) {
    const lines = errors.map((issue) => formatIssue(pageId, issue))
    throw new PageValidationError(`页面「${pageId}」校验未通过，已中止导出：\n${lines.join('\n')}`)
  }

  const config = pageConfigSchema.parse(raw)
  const { blockTypes, templateTypes } = collectUsage(config)
  // final-fix D2 需求 2：跟随跨文件的 $mock 链（page → mockA → mockB → …），$asset 在每一层都收集，
  // 与运行时 resolveRefs 用同一套遍历（@ddmc-ds/page/core 的 collectContentRefs），导出与运行时
  // 不会各写一份、彼此走样。
  const { mockFiles, assets: assetPaths } = collectContentRefs(config, content.mocks)
  const blocksSrcRoot = join(repoRoot, 'packages/blocks/src')

  const blocks: BlockUsage[] = blockTypes.map((type) => ({
    type,
    subpath: `@ddmc-ds/blocks/blocks/${kebabFromPascal(type)}`,
    exportName: `${camelFromPascal(type)}Block`,
    sourceDir: join(blocksSrcRoot, kebabFromPascal(type)),
  }))
  const templates: TemplateUsage[] = templateTypes.map((type) => ({
    type,
    subpath: `@ddmc-ds/blocks/templates/${type}`,
    exportName: `${type}Template`,
    sourceDir: join(blocksSrcRoot, 'templates', type),
    contractName: templateContracts[type]?.name ?? `${type.charAt(0).toUpperCase()}${type.slice(1)}Template`,
  }))

  return { id: pageId, config, blocks, templates, mockFiles, assetPaths }
}

const VIRTUAL_ID = 'virtual:ddmc-page'
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`

/**
 * 虚拟模块 `virtual:ddmc-page`：只静态导入 plan 里列出的楼层/骨架/模拟数据/资源，导出
 * `config`/`registry`/`mocks`/`assets`（分别对应 PageView 需要的 config/registry 与
 * ContentSource 的两个字段，见 apps/export/src/viewer/virtual-ddmc-page.d.ts 的类型声明）。
 * mock/资源用仓库内的绝对路径导入（而不是相对 Vite root 的 "/xxx"）：本插件的 Vite root 是
 * apps/export，而 content/ 在仓库根目录，两者不在同一棵目录树下。
 */
export function ddmcPagePlugin(opts: { repoRoot: string; plan: PagePlan }): Plugin {
  return {
    name: 'ddmc-page',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : null
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null
      const { plan } = opts
      const contentRoot = join(opts.repoRoot, 'content')
      const q = (s: string) => JSON.stringify(s)

      const importLines: string[] = [
        ...plan.blocks.map((b) => `import { ${b.exportName} } from ${q(b.subpath)}`),
        ...plan.templates.map((t) => `import { ${t.exportName} } from ${q(t.subpath)}`),
        ...plan.mockFiles.map((f, i) => `import __mock_${i} from ${q(join(contentRoot, 'mocks', `${f}.json`))}`),
        ...plan.assetPaths.map((p, i) => `import __asset_${i} from ${q(join(contentRoot, 'assets', p))}`),
      ]

      const blocksMap = plan.blocks.map((b) => `${q(b.type)}: ${b.exportName}`).join(', ')
      const templatesMap = plan.templates.map((t) => `${q(t.type)}: ${t.exportName}`).join(', ')
      const mocksMap = plan.mockFiles.map((f, i) => `${q(f)}: __mock_${i}`).join(', ')
      const assetsMap = plan.assetPaths.map((p, i) => `${q(p)}: __asset_${i}`).join(', ')

      return [
        ...importLines,
        `export const config = ${JSON.stringify(plan.config)}`,
        `export const registry = { blocks: { ${blocksMap} }, templates: { ${templatesMap} } }`,
        `export const mocks = { ${mocksMap} }`,
        `export const assets = { ${assetsMap} }`,
      ].join('\n')
    },
  }
}
