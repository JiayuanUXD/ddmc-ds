// 轻量导航索引（Track F，final-review.md I2，取代此前直接 import `@ddmc-ds/{ui,biz,blocks}/contracts`
// 的做法）：外壳常驻的部分（Sidebar 分组目录）每个路由都会渲染，不能懒加载；它们只需要
// name/label/layer/status/summary/source 这几个字段，不需要完整契约（zod props schema、
// variants/states/callbacks/events、jsonSchema）。
//
// 数据来自 `virtual:ddmc-nav-index`——一个由 apps/docs/scripts/nav-index-plugin.ts 在构建/开发服务器
// 处理这个说明符时动态生成的虚拟模块（Node 端算好、序列化成纯字面量数组交给浏览器），不是这里直接
// `import { contracts } from '@ddmc-ds/ui/contracts'`：后者虽然是"node 安全"入口（不含
// antd-mobile），但每个契约仍然是 `defineContract()` 的返回值——构造完整 props schema、执行校验、
// 携带每个参数的中文 label/description 字符串，这一整套机制与文本都要被打进浏览器 bundle 才能求值，
// tree-shaking 没法从"函数调用的结果"里只抽出几个字段。把这次构造挪到 Node 端一次性做完，只把
// 结果（本文件这份纯数据）交给浏览器，是唯一能让 Sidebar/TopNav 这个常驻外壳真正摆脱 zod/契约构造
// 成本的办法。
//
// ComponentPage.tsx 页面正文需要的重量级部分（完整契约、示例、rules.md）改从
// data/component-loaders.ts 按 `source` 懒加载，不在这里、也不在 Shell 常驻路径上。
import { navIndex, templateContractNames } from 'virtual:ddmc-nav-index'
import type { NavIndexEntry } from 'virtual:ddmc-nav-index'

export type { NavIndexEntry }
export type Layer = NavIndexEntry['layer']

/** 全部组件/楼层/骨架的导航条目，跨三个包合并成一份，供侧边栏分组、组件页头部展示使用 */
export const allContracts: NavIndexEntry[] = navIndex

/** 按契约名查找；找不到返回 undefined，调用方负责渲染「未找到」提示 */
export function findContract(name: string): NavIndexEntry | undefined {
  return allContracts.find((c) => c.name === name)
}

/** 按层分组，用于侧边栏「基础组件／业务组件／楼层与骨架」三组；按中文名排序，方便浏览 */
export function contractsByLayer(layer: Layer): NavIndexEntry[] {
  return allContracts.filter((c) => c.layer === layer).sort((a, b) => a.label.localeCompare(b.label, 'zh-Hans-CN'))
}

/**
 * 骨架（模板）契约名集合：骨架和楼层共用同一个 `layer: 'block'`，契约本身分不出"这是骨架还是楼层"，
 * 只能反过来看它是否出现在骨架注册表里。`templateContractNames` 由 nav-index-plugin.ts 从
 * `@ddmc-ds/blocks/contracts` 的 `templateContracts`（node 安全入口）派生，与生成 `navIndex` 用的
 * 是同一次 Node 端计算，不是另外猜测。
 */
const TEMPLATE_CONTRACT_NAMES = new Set(templateContractNames)

export function isTemplateContract(name: string): boolean {
  return TEMPLATE_CONTRACT_NAMES.has(name)
}

export interface ComponentGroup {
  /** 组件总览页里这个分组标题的锚点（本页目录、深链接用） */
  id: string
  title: string
  /** 这个分组的契约，组内按中文名排序（同 contractsByLayer） */
  items: () => NavIndexEntry[]
}

/**
 * 组件的四个分组：左侧目录（layout/Sidebar.tsx）与组件总览（pages/components/ComponentsOverview.tsx）共用这一份，
 * 分组、顺序和组内排序只在这里定义一次。`layer` 只有 ui / biz / block 三种，block 再按是否骨架拆成楼层与骨架，
 * 四组合起来正好覆盖全部契约（test/browser/components-overview.test.tsx 数卡片核对）。
 * 放在这个常驻文件里：只依赖上面的导航索引，不引入 @ddmc-ds/tokens 或页面内容（外壳常驻部分的约束，见 shell-imports.test.ts）。
 */
export const COMPONENT_GROUPS: ComponentGroup[] = [
  { id: 'group-ui', title: '基础组件', items: () => contractsByLayer('ui') },
  { id: 'group-biz', title: '业务组件', items: () => contractsByLayer('biz') },
  { id: 'group-block', title: '楼层', items: () => contractsByLayer('block').filter((c) => !isTemplateContract(c.name)) },
  { id: 'group-template', title: '骨架', items: () => contractsByLayer('block').filter((c) => isTemplateContract(c.name)) },
]
