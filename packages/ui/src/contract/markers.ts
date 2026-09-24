import type { ZodRawShape } from 'zod'
import type { ContractDef } from './define-contract.js'

export interface ComponentMarkers {
  'data-ddmc-component': string
  'data-ddmc-version': string
}

/** 组件最外层元素的观测标记：{ name, version } → data-ddmc-component / data-ddmc-version */
export function componentMarkers(c: Pick<ContractDef<ZodRawShape>, 'name' | 'version'>): ComponentMarkers {
  return {
    'data-ddmc-component': c.name,
    'data-ddmc-version': c.version,
  }
}
