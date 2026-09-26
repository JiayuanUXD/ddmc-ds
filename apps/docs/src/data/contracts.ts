// 轻量契约清单：外壳常驻的部分（Sidebar 分组目录、TopNav 快速入口、首页 OverviewPage 的首个链接）
// 每个路由都会渲染，不能懒加载；它们只需要契约元数据（中文名、层、状态、变体…），不需要示例/
// 渐染实现。这里只从三个包的 node 安全入口 `/contracts` 取数据（不含 antd-mobile、不含
// `*.demos.tsx`），避免常驻外壳把整棵组件实现树（antd-mobile、每个组件/楼层的示例渐染函数）
// 强行拖进首屏入口 chunk——那部分留给 data/demos.ts，只被懒加载的组件页/预览路由引入
// （阶段 2 任务 7 需求 5：首屏包体积）。
//
// 此前 data/registry.ts 一份文件同时导出 contracts 与 demos，两者都从三个包的主入口
// （`@ddmc-ds/ui`/`@ddmc-ds/biz`/`@ddmc-ds/blocks`，带 antd-mobile）导入；Sidebar/TopNav 在
// Shell 里常驻引用它，导致主入口的全部组件实现被迫进入首屏——现在拆成本文件（轻）与
// data/demos.ts（重）两份。
import { contracts as blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import type { Contract, Layer } from '@ddmc-ds/ui/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import type { ZodRawShape } from 'zod'

/** 全部组件/楼层/骨架的契约，跨三个包合并成一份，供侧边栏分组、组件页查找使用 */
export const allContracts: Contract<ZodRawShape>[] = [...uiContracts, ...bizContracts, ...blockContracts]

/** 按契约名查找；找不到返回 undefined，调用方负责渲染「未找到」提示 */
export function findContract(name: string): Contract<ZodRawShape> | undefined {
  return allContracts.find((c) => c.name === name)
}

/** 按层分组，用于侧边栏「基础组件／业务组件／楼层与骨架」三组；按中文名排序，方便浏览 */
export function contractsByLayer(layer: Layer): Contract<ZodRawShape>[] {
  return allContracts.filter((c) => c.layer === layer).sort((a, b) => a.label.localeCompare(b.label, 'zh-Hans-CN'))
}

/**
 * 骨架（模板）契约名集合：骨架和楼层共用同一个 `layer: 'block'`，契约本身分不出"这是骨架还是楼层"，
 * 只能反过来看它是否出现在骨架注册表里。`templateContracts`（node 安全入口）与主入口的 `templates`
 * （带 render 的完整运行时实例）由同一批 `<name>Def` 经 `defineTemplateContract`/`defineTemplate`
 * 构造，`.name` 字段相同——只需要"这个名字是不是骨架"这一件事时，轻量的 `templateContracts` 已经
 * 够用，不需要为此拖入带 render 的重量级 `templates`。
 */
const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templateContracts).map((t) => t.name))

export function isTemplateContract(name: string): boolean {
  return TEMPLATE_CONTRACT_NAMES.has(name)
}
