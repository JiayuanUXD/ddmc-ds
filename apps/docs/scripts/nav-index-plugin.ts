// 生成式导航索引（Track F，final-review.md I2，fix-wave.md「The shell uses a generated navigation
// index (name, label, layer, status, summary) instead of importing contracts」）：Sidebar/TopNav/
// HomePage 是常驻外壳，每个路由都会渲染，此前经 `data/contracts.ts` 直接 import
// `@ddmc-ds/{ui,biz,blocks}/contracts`——即使这些是"node 安全"入口（不含 antd-mobile），它们仍然
// 要对全部 39+10 个契约各跑一次 `defineContract()`：构造完整的 zod props schema（含每个参数的中文
// label/description 字符串）、校验、拼变体——这一整套机制与它产出的 Chinese 文本本身都要被打进
// 浏览器 bundle 才能在运行时求值，纯粹为了给导航栏一份 name/label/layer/status/summary 而支付这份
// 代价（I2 原话："The chunk contains every contract object (zod, defineContract strings, ~37 KB of
// Chinese, icon names)"）。
//
// 这份代价没有办法靠"更懒的求值"绕开——契约对象本身就是函数调用的返回值，不是普通对象字面量，
// tree-shaking 没法从"调用 defineContract() 的结果"里只抽出几个字段而不执行整个构造过程。真正的
//解法是把这次构造挪到 Node 里、在构建时做一次（成本无所谓），只把结果（一份不含 zod/中文字段
// 说明的纯数据数组）交给浏览器 bundle。
//
// 实现手法与同目录 icon-subset.ts 的 docsIconSubsetPlugin 同构：一个只在 Vite 处理这一个虚拟模块
// 说明符时才触发的 `load()` 钩子，在 Node 端 import 三个包的 node 安全入口、跑一遍已经在运行的
// `defineContract()`，每个契约只摘出导航要用的轻量字段（name、label、layer、status、summary、source，契约声明了
// Figma 节点时再加 figma），连同骨架契约名（templateContractNames）、页面索引（pageNav）与设计系统版本号（dsVersion）
// 序列化成一段静态 JS 返回给 Vite——浏览器最终看到的是 `export const navIndex = [{name,label,layer,status,summary,source,
// figma?}, ...]` 这样的纯字面量数组，不含任何 zod 引用、不含 `defineContract` 这个函数名本身（build-lazy.test.ts 的
// 结构化检查断言的正是这一点）。
//
// 用虚拟模块（而不是像 `pnpm manifest` 那样落一份 `dist-manifest/*.json` 再用
// `import.meta.glob(eager:true)` 读取）：后者要求开发者在 `docs:dev`/`docs:build` 之前先手动跑一次
// `pnpm manifest`，新检出的仓库会先看到一个空侧边栏，直到想起这一步——虚拟模块由 Vite 自己的构建/
// 开发流程按需触发 `load()`，不需要任何手动生成步骤，永远是最新的。
//
// `load()` 钩子里用 `tsx/esm/api` 的 `tsImport()`，不用裸的 `import()`：这个钩子运行在 Vite/Rolldown
// 自己的构建进程里，是普通的 Node.js 动态 import，不会经过 Vite 自身的转换管线——而
// `@ddmc-ds/ui/contracts` 内部用 `.js` 后缀 import 相邻的 `.ts` 源文件（NodeNext ESM 约定），这个
// 映射只有在 `tsx` 的加载钩子生效时才认识。`apps/docs` 的 `build` 脚本是裸的 `vite build`（不像
// `apps/export` 的 `export` 脚本整个进程是用 `tsx scripts/export.ts` 启动的，从一开始就全局有这些
// 钩子），Vitest 跑测试时同理也不保证这个进程全局注册过 tsx 钩子——实测过裸 `import()` 在这两种
// 场景都会报 "Cannot find module '.../badge.contract.js'"。`tsImport(specifier, parentURL)` 每次
// 调用都显式套用 tsx 的解析规则，不依赖进程有没有全局注册过钩子，在任何调用方式下都能正确解析。
// （这次 tsImport 调用现在收拢在同目录的 contracts-node.ts 里，由 loadNodeContracts() 提供给
// 导航索引、缩略图、楼层用法、搜索索引几个插件共用；解析规则与上面说明的一致。）
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export const NAV_INDEX_VIRTUAL_ID = 'virtual:ddmc-nav-index'
const RESOLVED_NAV_INDEX_ID = '\0' + NAV_INDEX_VIRTUAL_ID

/** 导航索引条目：Sidebar/TopNav/HomePage/ComponentPage 头部展示需要的最小字段集合。 */
export interface NavIndexEntry {
  name: string
  label: string
  layer: 'ui' | 'biz' | 'block'
  status: string
  summary: string
  /** 组件/楼层/骨架所在目录，相对仓库根（如 'packages/ui/src/button'）——ComponentPage/
   * PreviewComponent 用它按 source 懒加载对应目录下的完整契约/示例/rules.md（见
   * apps/docs/src/data/component-loaders.ts）。 */
  source: string
  /** 契约声明了 Figma 节点时才有 */
  figma?: { file: string; node: string }
}

/** 页面索引（方案 §8）：外壳的左侧目录、页面总览、搜索只需要这几个字段，不需要把全部 mock 和页面配置打进首屏 */
export interface PageNavEntry {
  id: string
  title: string
  /** 除默认态之外的状态数；总览展示时加上默认态。defaultState 已命名时不要重复计数。 */
  stateCount: number
  templateType: string
}

/** `onRead`：每读一个文件就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export function collectPageNav(repoRoot: string, onRead?: (file: string) => void): PageNavEntry[] {
  const pagesDir = join(repoRoot, 'content/pages')
  return readdirSync(pagesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(pagesDir, d.name, 'page.json')))
    .map((d) => {
      const file = join(pagesDir, d.name, 'page.json')
      onRead?.(file)
      const page = JSON.parse(readFileSync(file, 'utf8')) as {
        title?: string
        states?: Record<string, unknown>
        defaultState?: string
        template?: { type?: string }
      }
      return { id: d.name, title: page.title ?? d.name, stateCount: Object.keys(page.states ?? {}).filter(name => name !== page.defaultState).length, templateType: page.template?.type ?? '' }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** 顶部栏显示的设计系统版本号；`onRead` 同 collectPageNav */
export function readDsVersion(repoRoot: string, onRead?: (file: string) => void): string {
  const file = join(repoRoot, 'packages/ui/package.json')
  onRead?.(file)
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version
}

export function navIndexPlugin(): Plugin {
  let matched = false
  const deps = createDepTracker()
  return {
    name: 'ddmc-docs-nav-index',
    resolveId(id) {
      if (id === NAV_INDEX_VIRTUAL_ID) return RESOLVED_NAV_INDEX_ID
    },
    async load(id) {
      if (id !== RESOLVED_NAV_INDEX_ID) return
      matched = true
      const { all, templateKeyByName } = await loadNodeContracts()
      // 开发服务器：读过的每个 page.json 与 packages/ui/package.json 记下来，在下面的 transform() 里登记为
      // 依赖（为什么不在这里登记，见 virtual-module-deps.ts）。改动它们后这个虚拟模块重新求值，侧边栏的
      // 页面标题、状态数、版本号即时刷新（此前页面列表来自 import.meta.glob，本来就会热更新）。
      // 已知限制（实测）：开发服务器运行期间新建的页面目录不会出现在侧边栏，新的 page.json 还没有被登记，
      // 需要重启开发服务器；契约源码不在登记范围内。
      const { pageNav, dsVersion } = await deps.track((record) => ({
        pageNav: collectPageNav(REPO_ROOT, record),
        dsVersion: readDsVersion(REPO_ROOT, record),
      }))
      return [
        `// 由 apps/docs/scripts/nav-index-plugin.ts 在构建/开发服务器处理这个虚拟模块时动态生成。`,
        `export const navIndex = ${JSON.stringify(all)}`,
        `export const templateContractNames = ${JSON.stringify([...templateKeyByName.keys()])}`,
        `export const pageNav = ${JSON.stringify(pageNav)}`,
        `export const dsVersion = ${JSON.stringify(dsVersion)}`,
        '',
      ].join('\n')
    },
    transform(_code, id) {
      if (id === RESOLVED_NAV_INDEX_ID) deps.register(this)
    },
    /** 保险丝：与 icon-subset.ts 的 docsIconSubsetPlugin 同一个理由——`resolveId`/`load` 匹配虚拟
     * 模块说明符的方式一旦失效（比如说明符改名却忘了同步改 data/contracts.ts 里的 import），插件会
     * 静默退化成空操作，Vite 找不到这个模块会直接报错，但那条错误信息不会指向"导航索引插件失效"这个
     * 根因——这里在构建正常收尾但从未命中过目标虚拟模块时直接中止，指向真正的原因。 */
    buildEnd(error) {
      if (matched || error) return
      throw new Error(
        `文档站导航索引插件（ddmc-docs-nav-index）在这次构建中没有被触发（没有任何模块 import ` +
          `"${NAV_INDEX_VIRTUAL_ID}"）。如果 data/contracts.ts 改了这个说明符或者不再需要它，请同步` +
          `更新/移除这个插件；如果是构建配置漏掉了这个插件，请检查 vite.config.ts 的 plugins 列表。`,
      )
    },
  }
}
