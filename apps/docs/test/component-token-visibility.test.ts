// 组件值分组的不变式（2026-10-09 舍弃「设计变量 · 组件值」页时从 component-tokens.test.ts 搬来）。
import { describe, expect, it } from 'vitest'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { allContracts } from '../src/data/contracts.js'
import type { TokenEntry } from '../src/data/tokens.js'

const allTokens = tokensManifest.tokens as TokenEntry[]
const componentTier = allTokens.filter((t) => t.tier === 'component')

// 原 component-tokens.test.ts 的「token 组不变式」（Task 14 裁决 4）：那个文件测的是「组件值」页的数据层 componentTokenGroups()，
// 随页面一起删掉；这两条不变式与页面无关，搬到这里，改成直接按变量路径的第一段分组，断言不变。
describe('组件值分组的不变式（Task 14 裁决 4，原 component-tokens.test.ts）', () => {
  const groupNames = new Set(componentTier.map((t) => t.path.split('.')[0]!))
  /** kebab-case 组名 → PascalCase 契约名（与 defineContract 要求的 PascalCase 命名配对） */
  const kebabToPascal = (kebab: string) =>
    kebab
      .split('-')
      .filter(Boolean)
      .map((segment) => segment[0]!.toUpperCase() + segment.slice(1))
      .join('')

  it('没有任何一条组件值在组件落地后还带着 plannedComponent（plannedComponent.name 对应已落地契约，或所在分组名就是已落地组件的目录名，都算遗漏）', () => {
    const contractNames = new Set(allContracts.map((c) => c.name))
    const landedKebabs = new Set(allContracts.map((c) => c.source.split('/').pop()))
    const offenders = componentTier
      .filter((t) => t.plannedComponent != null)
      .filter((t) => contractNames.has(t.plannedComponent!.name) || landedKebabs.has(t.path.split('.')[0]))
      .map((t) => `${t.path} → ${t.plannedComponent!.name}`)
    expect(offenders).toEqual([])
  })

  it('每个 ui/biz 契约，只要它有对应的组件值分组，分组的 kebab 名必须与契约 source 目录的 kebab 名一致（否则说明组名没有随组件落地一起改名）', () => {
    const mismatches: string[] = []
    for (const contract of allContracts) {
      if (contract.layer !== 'ui' && contract.layer !== 'biz') continue
      const group = [...groupNames].find((name) => kebabToPascal(name) === contract.name)
      if (!group) continue // 这个组件目前没有登记组件值，与本条不变式无关
      const kebabFromSource = contract.source.split('/').pop()
      if (group !== kebabFromSource) mismatches.push(`${contract.name}：组件值分组名 "${group}" ≠ 目录名 "${kebabFromSource}"`)
    }
    expect(mismatches).toEqual([])
  })
})
