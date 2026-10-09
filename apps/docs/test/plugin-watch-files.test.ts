// 构建期数据插件登记依赖文件：开发服务器下，改 content/pages/*/page.json、packages/ui/package.json、
// 示例文件、截图基准图、设计变量清单或 docs/guides 下的指南后，导航索引、缩略图映射、楼层用法、搜索索引、
// 指南列表这几个虚拟模块要跟着重新求值——Vite 靠 this.addWatchFile 知道虚拟模块依赖了哪些磁盘文件。
//
// 必须在 transform() 里登记，不能在 load() 里（Vite 8.3 实测，见 scripts/virtual-module-deps.ts 顶部注释）：
// 模块首次求值时，load() 返回之后 Vite 才建模块图节点，load() 里登记的文件挂不到模块上，改文件不会触发
// 失效。所以下面给 load() 一个「一调用 addWatchFile 就抛错」的假上下文，只有 transform() 的上下文才记录；
// 有人把登记挪回 load() 图省事，这里会立刻红。
//
// 这里不起开发服务器（容易不稳定）：直接用假的插件上下文调用各插件的 resolveId()/load()/transform()。
import { existsSync, readdirSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { describe, expect, it } from 'vitest'
import { BLOCK_USAGE_VIRTUAL_ID, blockUsagePlugin } from '../scripts/block-usage-plugin.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { GUIDES_VIRTUAL_ID, guidesPlugin } from '../scripts/guides-plugin.js'
import { collectGuides } from '../scripts/guides-source.js'
import { NAV_INDEX_VIRTUAL_ID, navIndexPlugin } from '../scripts/nav-index-plugin.js'
import { SEARCH_INDEX_VIRTUAL_ID, searchIndexPlugin } from '../scripts/search-index-plugin.js'
import { THUMBNAILS_VIRTUAL_ID, resolveThumbnailPaths, thumbnailsPlugin } from '../scripts/thumbnails-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const PAGES_DIR = join(REPO_ROOT, 'content/pages')

const pageJsonFiles = readdirSync(PAGES_DIR)
  .filter((id) => existsSync(join(PAGES_DIR, id, 'page.json')))
  .map((id) => join(PAGES_DIR, id, 'page.json'))

/** docs/guides 下每个指南文件（.md 与 .mdx 都算） */
const guideFiles = collectGuides(REPO_ROOT).map((guide) => join(REPO_ROOT, guide.file))

interface Ctx {
  addWatchFile: (file: string) => void
}
type ResolveHook = (this: unknown, id: string) => string | undefined
type LoadHook = (this: Ctx, id: string) => Promise<string | undefined>
type TransformHook = (this: Ctx, code: string, id: string) => unknown

/** 按 Vite 开发流水线的顺序对一个虚拟模块依次调用 resolveId() → load() → transform()，返回 transform() 里登记的依赖文件 */
async function watchedFilesOf(plugin: Plugin, specifier: string): Promise<string[]> {
  const resolved = (plugin.resolveId as unknown as ResolveHook).call({}, specifier)
  expect(resolved, `${plugin.name} 应该解析 ${specifier}`).toBeTruthy()
  const loadCtx: Ctx = {
    addWatchFile: (file) => {
      throw new Error(`${plugin.name} 在 load() 里登记了 ${file}：首次求值时挂不到模块上，要在 transform() 里登记`)
    },
  }
  const code = await (plugin.load as unknown as LoadHook).call(loadCtx, resolved!)
  expect(code, `${plugin.name} 应该生成模块代码`).toEqual(expect.any(String))
  const watched: string[] = []
  await (plugin.transform as unknown as TransformHook).call({ addWatchFile: (file) => watched.push(file) }, code!, resolved!)
  return watched
}

/** Vite 只监视磁盘上存在的文件（ensureWatchedFile 会 existsSync），登记的必须是存在的绝对路径 */
function expectExistingAbsolutePaths(pluginName: string, watched: string[]): void {
  expect(watched.length, `${pluginName} 没有登记任何依赖文件`).toBeGreaterThan(0)
  for (const file of watched) expect(isAbsolute(file) && existsSync(file), `${pluginName} 登记了不存在的路径：${file}`).toBe(true)
}

describe('构建期数据插件登记依赖文件（开发服务器下改动后即时刷新）', () => {
  it('前提：content/pages 下至少有一个页面', () => {
    expect(pageJsonFiles.length).toBeGreaterThan(0)
  })

  it('导航索引：每个 page.json 与 packages/ui/package.json', async () => {
    const watched = await watchedFilesOf(navIndexPlugin(), NAV_INDEX_VIRTUAL_ID)
    expect(watched).toEqual(expect.arrayContaining([...pageJsonFiles, join(REPO_ROOT, 'packages/ui/package.json')]))
    expectExistingAbsolutePaths('导航索引', watched)
  })

  it('楼层用法：每个 page.json', async () => {
    const watched = await watchedFilesOf(blockUsagePlugin(), BLOCK_USAGE_VIRTUAL_ID)
    expect(watched).toEqual(expect.arrayContaining(pageJsonFiles))
    expectExistingAbsolutePaths('楼层用法', watched)
  })

  it('搜索索引：每个 page.json、每个指南文件、设计变量模块 data/tokens.ts 与它读取的 tokens.json', async () => {
    const watched = await watchedFilesOf(searchIndexPlugin(), SEARCH_INDEX_VIRTUAL_ID)
    expect(watched).toEqual(
      expect.arrayContaining([
        ...pageJsonFiles,
        ...guideFiles,
        join(REPO_ROOT, 'apps/docs/src/data/tokens.ts'),
        join(REPO_ROOT, 'packages/tokens/dist/tokens.json'),
      ]),
    )
    expectExistingAbsolutePaths('搜索索引', watched)
  })

  it('指南列表：docs/guides 下每个指南文件（.md 与 .mdx）', async () => {
    const watched = await watchedFilesOf(guidesPlugin(), GUIDES_VIRTUAL_ID)
    expect(guideFiles.length, '前提：指南目录里既有 .md 也有 .mdx').toBeGreaterThan(1)
    expect(guideFiles.some((file) => file.endsWith('.md'))).toBe(true)
    expect(guideFiles.some((file) => file.endsWith('.mdx'))).toBe(true)
    expect(watched).toEqual(expect.arrayContaining(guideFiles))
    expectExistingAbsolutePaths('指南列表', watched)
  })

  // 设计负责人 2026-10-09 起缩略图映射还量每张图里组件内容的包围盒，判断背景要读浅色画布色（docs.color.stage，在设计变量清单 tokens.json 里），
  // 清单也要登记：画布色改了，包围盒跟着重算
  it('缩略图映射：每个契约的示例文件与解析到的截图基准图，以及量包围盒时读的设计变量清单', async () => {
    const watched = await watchedFilesOf(thumbnailsPlugin(), THUMBNAILS_VIRTUAL_ID)
    const { all } = await loadNodeContracts()
    const map = await resolveThumbnailPaths(REPO_ROOT)
    const demoFiles = all.map((c) => join(REPO_ROOT, c.source, `${c.source.split('/').at(-1)}.demos.tsx`))
    const baselines = Object.values(map).map((rel) => join(REPO_ROOT, rel))
    expect(baselines.length).toBe(all.length)
    expect(watched).toEqual(expect.arrayContaining([...demoFiles, ...baselines, join(REPO_ROOT, 'packages/tokens/dist/tokens.json')]))
    expectExistingAbsolutePaths('缩略图映射', watched)
  })

  it('transform() 只处理自己的虚拟模块，别的模块不登记任何文件', async () => {
    const plugin = blockUsagePlugin()
    const resolved = (plugin.resolveId as unknown as ResolveHook).call({}, BLOCK_USAGE_VIRTUAL_ID)!
    await (plugin.load as unknown as LoadHook).call({ addWatchFile: () => {} }, resolved)
    const watched: string[] = []
    await (plugin.transform as unknown as TransformHook).call({ addWatchFile: (file) => watched.push(file) }, 'export default 1', '/some/other/module.ts')
    expect(watched).toEqual([])
  })
})
