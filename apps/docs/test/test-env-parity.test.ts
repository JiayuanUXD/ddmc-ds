// 浏览器测试里的预览应用，要和开发服务器、生产构建加载同样多的东西（任务 9b）。
//
// "browser" project 原来没有接文档站的图标子集插件：packages/ui/src/icon/raw-svgs.ts 在测试里是全量 glob，每个预览应用要逐个请求
// 828 个图标模块（开发服务器与生产构建只用文档站子集，开发服务器上是 208 个）。一个预览应用在测试里因此是 1,562 个请求，开发服务器上
// 是 940 个；组件页一次挂两个预览（「用法」里的组件预览加第一个示例）时，两个一起加载就可能超过浏览器对一个渲染进程同时进行的请求数
// 上限（实测 1,350），超出的请求直接失败（net::ERR_INSUFFICIENT_RESOURCES），预览的模块图加载失败、应用不启动——等 Button 预览的
// 用例因此不稳定，而真实的开发服务器、生产构建不会这样加载。
//
// 这里比较两份配置里图标子集插件对 raw-svgs.ts 给出的内容：测试环境与开发服务器、生产构建（vite.config.ts）必须完全一样。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin, PluginOption } from 'vite'
import { describe, expect, it } from 'vitest'
import viteConfig from '../vite.config.js'
import vitestConfig from '../vitest.config.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const RAW_SVGS = join(REPO_ROOT, 'packages/ui/src/icon/raw-svgs.ts')
const ICON_SUBSET_PLUGIN = 'ddmc-docs-icon-subset'

type LoadHook = (this: unknown, id: string) => string | null

/** 插件数组可以嵌套（react()、tailwindcss() 各自返回一组），摊平成一层 */
function flattenPlugins(option: unknown): unknown[] {
  return Array.isArray(option) ? option.flatMap(flattenPlugins) : [option]
}

/** 一组插件里图标子集插件对 raw-svgs.ts 的 load() 结果；没有这个插件时是 undefined（raw-svgs.ts 保持全量 glob） */
function rawSvgsModule(plugins: PluginOption[] | undefined): string | null | undefined {
  const plugin = flattenPlugins(plugins).find(
    (p): p is Plugin => typeof p === 'object' && p !== null && 'name' in p && (p as Plugin).name === ICON_SUBSET_PLUGIN,
  )
  return plugin && (plugin.load as unknown as LoadHook).call({}, RAW_SVGS)
}

describe('测试环境与开发服务器、生产构建加载同样的图标', () => {
  it('"browser" project 把 raw-svgs.ts 换成与 vite.config.ts 相同的文档站图标子集', () => {
    const shipped = rawSvgsModule(viteConfig.plugins)
    expect(shipped, '前提：vite.config.ts（开发服务器与生产构建）接了图标子集插件').toEqual(expect.stringContaining('export const RAW_SVGS'))

    const browser = vitestConfig.test?.projects?.find(
      (project): project is { plugins?: PluginOption[]; test?: { name?: string } } =>
        typeof project === 'object' && project !== null && 'test' in project && project.test?.name === 'browser',
    )
    expect(browser, '前提：找得到 "browser" project').toBeDefined()
    expect(rawSvgsModule(browser!.plugins), '"browser" project 的预览应用要加载与开发服务器相同的图标子集，不是全量 glob').toBe(shipped)
  })
})

// F5 评审 Minor 2：语法高亮的 Shiki 只在按需 chunk（src/code/highlighter.ts）里引入，开发服务器启动时的依赖扫描看不到它；不预先声明的话，
// 本地第一次打开代码页 Vite 才发现要预打包、整页刷新（测试里同样的情况会出现两份 React）。开发服务器与浏览器测试用同一份列表。
const HIGHLIGHTER_SOURCE = fileURLToPath(new URL('../src/code/highlighter.ts', import.meta.url))

describe('开发服务器与浏览器测试预打包同样的 Shiki 模块', () => {
  it('highlighter.ts 引入的每个 shiki 模块都在 vite.config.ts 与 "browser" project 的 optimizeDeps.include 里', () => {
    const source = readFileSync(HIGHLIGHTER_SOURCE, 'utf8')
    const shikiImports = [...source.matchAll(/from '(shiki\/[^']+)'/g)].map((match) => match[1])
    expect(shikiImports.length, '前提：highlighter.ts 引入了 shiki 模块').toBeGreaterThan(0)

    const browser = vitestConfig.test?.projects?.find(
      (project): project is { optimizeDeps?: { include?: string[] }; test?: { name?: string } } =>
        typeof project === 'object' && project !== null && 'test' in project && project.test?.name === 'browser',
    )
    for (const specifier of shikiImports) {
      expect(viteConfig.optimizeDeps?.include ?? [], `开发服务器预打包 ${specifier}`).toContain(specifier)
      expect(browser?.optimizeDeps?.include ?? [], `浏览器测试预打包 ${specifier}`).toContain(specifier)
    }
  })
})
