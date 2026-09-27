// 阶段 2 任务 7 修复轮 1（重要项 1）：`componentTokenGroups()` 是「组件值」类别页（/tokens/component）
// 的数据层——按变量路径顶层分段（kebab 组件名）把全部 tier: 'component' 变量分组，每组尝试
// 关联一个真实契约（kebab → PascalCase 后按 name 查 @ddmc-ds/{ui,biz,blocks} 的 Contract）：查到即
// 「已迁移」，带上契约中文名；查不到则是「待迁移」。
// 阶段 3 任务 4 需求 2：待迁移组的规划元数据改读结构化字段 plannedComponent（{ name, phase }），
// 不再从组内变量的 $description 说明文字里用正则解析"规划阶段 N 落地"——说明文字本身还留着
// （人读的部分不变），只是不再被当成机器可解析的数据源。
// 纯数据逻辑，不需要渐染，单独用 node 单元测试覆盖比全走浏览器路由断言更快、更精确地定位问题。
import { describe, expect, it } from 'vitest'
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
    expect(names[0]).toBe('add-to-cart-bar')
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

  it('待迁移组件（product-card，阶段号 4）：只要组内任意一条变量带 plannedComponent 即可，不要求每条都重复', () => {
    const group = componentTokenGroups().find((g) => g.kebabName === 'product-card')
    expect(group).toBeDefined()
    expect(group!.contractName).toBeUndefined()
    expect(group!.plannedComponent).toEqual({ name: 'ProductCard', phase: 4 })
    expect(group!.tokens.length).toBeGreaterThan(0)
  })
})
