// 阶段 2 任务 7 修复轮 1（重要项 1）：`componentTokenGroups()` 是「组件值」类别页（/tokens/component）
// 的数据层——按变量路径顶层分段（kebab 组件名）把全部 tier: 'component' 变量分组，每组尝试
// 关联一个真实契约（kebab → PascalCase 后按 name 查 @ddmc-ds/{ui,biz,blocks} 的 Contract）：查到即
// 「已迁移」，带上契约中文名；查不到则是「待迁移」。
// 阶段 3 任务 4 需求 2：待迁移组的规划元数据改读结构化字段 plannedComponent（{ name, phase }），
// 不再从组内变量的 $description 说明文字里用正则解析"规划阶段 N 落地"——说明文字本身还留着
// （人读的部分不变），只是不再被当成机器可解析的数据源。
// 纯数据逻辑，不需要渐染，单独用 node 单元测试覆盖比全走浏览器路由断言更快、更精确地定位问题。
import { describe, expect, it } from 'vitest'
import { allContracts } from '../src/data/contracts.js'
import { componentTokenGroups } from '../src/data/component-tokens.js'
import { componentTokens } from '../src/data/tokens.js'

describe('componentTokenGroups：按组件分组全部组件值', () => {
  it('分组总数与每组变量数之和覆盖全部 componentTokens，不多不少', () => {
    const groups = componentTokenGroups()
    const totalTokensInGroups = groups.reduce((sum, g) => sum + g.tokens.length, 0)
    expect(totalTokensInGroups).toBe(componentTokens.length)
    // 分组内不应该出现重复变量、也不应该漏掉——每个 componentTokens 里的 path 恰好出现在一个分组里。
    const allPathsInGroups = groups.flatMap((g) => g.tokens.map((t) => t.path))
    expect(new Set(allPathsInGroups).size).toBe(allPathsInGroups.length)
    for (const t of componentTokens) expect(allPathsInGroups).toContain(t.path)
  })

  it('按 kebabName 字母序排列', () => {
    const groups = componentTokenGroups()
    const names = groups.map((g) => g.kebabName)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    expect(names[0]).toBe('ad-slot') // 接手 T13：新楼层 AdSlot 的组件值组 ad-slot 按字母序排在 add-to-cart-bar 前面（G15：楼层改动导致的断言更新）
  })

  it('已迁移组件（add-to-cart-bar，对应契约 AddToCartBar）：带上契约中文名，不带规划元数据', () => {
    const group = componentTokenGroups().find((g) => g.kebabName === 'add-to-cart-bar')
    expect(group).toBeDefined()
    expect(group!.contractName).toBe('AddToCartBar')
    expect(group!.chineseLabel).toBe('加购栏')
    expect(group!.plannedComponent).toBeUndefined()
    expect(group!.tokens.length).toBe(3)
    // 组内按路径排序，稳定输出。
    expect(group!.tokens.map((t) => t.path)).toEqual([...group!.tokens.map((t) => t.path)].sort())
  })

  it('已迁移组件（tabs，对应契约 Tabs）：带上契约中文名，不带规划元数据（阶段 3 任务 12：tab 改名 tabs）', () => {
    const group = componentTokenGroups().find((g) => g.kebabName === 'tabs')
    expect(group).toBeDefined()
    expect(group!.contractName).toBe('Tabs')
    expect(group!.chineseLabel).toBe('选项卡')
    expect(group!.plannedComponent).toBeUndefined()
    expect(group!.tokens.length).toBe(4)
  })

  it('已弃用的旧组名（tab）：改名后是一个孤儿组——kebabToPascal("tab") = "Tab"，没有这个契约，也没有 plannedComponent（已在迁移时移除），三项全部 undefined（阶段 3 任务 12）', () => {
    const group = componentTokenGroups().find((g) => g.kebabName === 'tab')
    expect(group).toBeDefined()
    expect(group!.contractName).toBeUndefined()
    expect(group!.chineseLabel).toBeUndefined()
    expect(group!.plannedComponent).toBeUndefined()
    expect(group!.tokens.length).toBe(1)
  })

  it('已迁移组件（product-card，对应契约 ProductCard，阶段 4 落地）：带上契约中文名，不带规划元数据', () => {
    const group = componentTokenGroups().find((g) => g.kebabName === 'product-card')
    expect(group).toBeDefined()
    expect(group!.contractName).toBe('ProductCard')
    expect(group!.chineseLabel).toBe('商品卡片')
    expect(group!.plannedComponent).toBeUndefined()
    expect(group!.tokens.length).toBeGreaterThan(0)
  })
})

// Task 14 裁决 4：token 组不变式的回归测试——防止「组件落地后忘记移除 plannedComponent」
// （本任务核对 7 个预登记组时，location-bar/notice-bar/product-image-tag/tabs 都已经在各自任务里
// 正确移除；这里把这条规则写成测试，此后再出现同样的疏漏会直接测不过，不用每次人工核对）。
describe('token 组不变式（Task 14 裁决 4）：plannedComponent 与真实契约不冲突，已落地组件的组名与目录 kebab 名一致', () => {
  it('没有任何一条组件值在组件落地后还带着 plannedComponent（按原始条目检查：plannedComponent.name 对应已落地契约，或所在分组名就是已落地组件的目录名，都算遗漏）', () => {
    // 直接检查原始条目，不经过 componentTokenGroups()：它在契约已存在时会把 plannedComponent 隐藏掉
    // （文档站展示用的净化逻辑），用它检查恰好测不出「落地后忘记移除」这个要防的遗漏（Task 14 复审实测）。
    const contractNames = new Set(allContracts.map((c) => c.name))
    const landedKebabs = new Set(allContracts.map((c) => c.source.split('/').pop()))
    const offenders = componentTokens
      .filter((t) => t.plannedComponent != null)
      .filter((t) => contractNames.has(t.plannedComponent!.name) || landedKebabs.has(t.path.split('.')[0]))
      .map((t) => `${t.path} → ${t.plannedComponent!.name}`)
    expect(offenders).toEqual([])
  })

  it('每个 ui/biz 契约，只要它有对应的组件值分组，分组的 kebab 名必须与契约 source 目录的 kebab 名一致（否则说明组名没有随组件落地一起改名）', () => {
    const groups = componentTokenGroups()
    const mismatches: string[] = []
    for (const contract of allContracts) {
      if (contract.layer !== 'ui' && contract.layer !== 'biz') continue
      const group = groups.find((g) => g.contractName === contract.name)
      if (!group) continue // 这个组件目前没有登记组件值，与本条不变式无关
      const kebabFromSource = contract.source.split('/').pop()
      if (group.kebabName !== kebabFromSource) mismatches.push(`${contract.name}：组件值分组名 "${group.kebabName}" ≠ 目录名 "${kebabFromSource}"`)
    }
    expect(mismatches).toEqual([])
  })
})
