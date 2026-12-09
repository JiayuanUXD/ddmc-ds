import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import {
  applyPatch,
  applyState,
  lookupMock,
  pageConfigSchema,
  blockEntrySchema,
  pointer,
  refOf,
  resolveRefs,
  validatePage,
  type BlockEntry,
  type ContentSource,
  type ContractRegistry,
  type Issue,
  type Json,
  type PageConfig,
  type ValidatePageOptions,
} from '@ddmc-ds/page/core'
import { z, type ZodType } from 'zod'

export const contractRegistry: ContractRegistry = {
  blocks: blockContracts,
  templates: templateContracts,
}

export function blockLabel(type: string): string {
  return blockContracts[type]?.label ?? type
}

function labelOf(schema: ZodType): string | undefined {
  return (schema.meta() as { label?: string } | undefined)?.label
}

function unwrap(schema: ZodType): { core: ZodType; label?: string } {
  let current = schema
  let label = labelOf(current)
  while (!(current instanceof z.ZodObject) && !(current instanceof z.ZodArray)) {
    const next = (current as { unwrap?: () => ZodType }).unwrap
    if (typeof next !== 'function') break
    current = next.call(current)
    label ??= labelOf(current)
  }
  return { core: current, label }
}

export function propPathLabel(type: string, prop: string): string {
  const segments = prop.split('.')
  const fallback = segments.at(-1) ?? prop
  const contract = blockContracts[type]
  if (!contract) return fallback
  let current: ZodType = contract.props
  let label: string | undefined
  for (const segment of segments) {
    const { core } = unwrap(current)
    let next: ZodType | undefined
    if (/^\d+$/.test(segment) && core instanceof z.ZodArray) next = core.element as ZodType
    else if (core instanceof z.ZodObject) next = (core.shape as Record<string, ZodType>)[segment]
    if (!next) return fallback
    current = next
    label = /^\d+$/.test(segment) ? label : unwrap(next).label
  }
  const base = label ?? fallback
  const nums = segments.filter((s) => /^\d+$/.test(s))
  return nums.length ? `${base}（${nums.map((n) => `第 ${Number(n) + 1} 项`).join('、')}）` : base
}

export {
  applyPatch,
  applyState,
  blockContracts,
  blockEntrySchema,
  lookupMock,
  pageConfigSchema,
  pointer,
  refOf,
  resolveRefs,
  templateContracts,
  validatePage,
}
export type { BlockEntry, ContentSource, ContractRegistry, Issue, Json, PageConfig, ValidatePageOptions }
