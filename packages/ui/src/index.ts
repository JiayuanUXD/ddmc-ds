import type { ZodRawShape } from 'zod'
import type { Contract } from './contract/index.js'
import { iconContract, iconDemos } from './icon/index.js'
import type { Demo } from './icon/icon.demos.js'
import { squircleContract, squircleDemos } from './squircle/index.js'

export * from './contract/index.js'
export * from './icon/index.js'
export * from './squircle/index.js'

/** 本包全部组件的契约，供文档站/校验器/清单生成脚本消费 */
export const contracts: Contract<ZodRawShape>[] = [iconContract, squircleContract]

/** 组件英文名 → 该组件的示例列表 */
export const demos: Record<string, Demo[]> = {
  Icon: iconDemos,
  Squircle: squircleDemos,
}
