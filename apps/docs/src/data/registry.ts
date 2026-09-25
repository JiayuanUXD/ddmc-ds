// 组件/楼层清单：合并 ui、biz、blocks 三个包导出的 contracts/demos（共享接口 B、C）。
// 文档站是浏览器应用，直接用三个包的主入口（不是 node 安全的 `/contracts` 子路径）——主入口才
// 同时导出 `demos`，示例预览（/preview/component/:name/:demo）需要它。
import { blocks, contracts as blockContracts, demos as blockDemos, templates } from '@ddmc-ds/blocks'
import { contracts as bizContracts, demos as bizDemos } from '@ddmc-ds/biz'
import type { Contract, Demo, Layer } from '@ddmc-ds/ui'
import { contracts as uiContracts, demos as uiDemos } from '@ddmc-ds/ui'
import type { Registry } from '@ddmc-ds/page'
import type { ZodRawShape } from 'zod'

/** 全部组件/楼层/骨架的契约，跨三个包合并成一份，供侧边栏分组、组件页查找使用 */
export const allContracts: Contract<ZodRawShape>[] = [...uiContracts, ...bizContracts, ...blockContracts]

/** 契约英文名 → 示例列表，跨三个包合并 */
export const allDemos: Record<string, Demo[]> = { ...uiDemos, ...bizDemos, ...blockDemos }

/** 页面预览（PageView）需要的楼层/骨架注册表：直接来自 @ddmc-ds/blocks 的 blocks/templates（共享接口 C） */
export const pageRegistry: Registry = { blocks, templates }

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
 * 只能反过来看它是否出现在 `@ddmc-ds/blocks` 的 `templates` 注册表里（fix round 1 item 3：
 * 组件预览要按"ui/biz"/"楼层"/"骨架"三种尺寸行为区分，骨架保持完整 812 高度不裁剪）。
 */
const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templates).map((t) => t.name))

export function isTemplateContract(name: string): boolean {
  return TEMPLATE_CONTRACT_NAMES.has(name)
}
