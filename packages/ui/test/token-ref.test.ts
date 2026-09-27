// Task 8 裁决 2：Tag 自定义色调/渐变的取值必须是设计变量路径（不接受任意字符串），且要按 $type
// 限制（颜色类字段只能引用 color，渐变字段只能引用 gradient）。这里独立测试这两个共享助手函数：
// - tokenPathSchema(kind)：给 zod 契约用的路径校验；
// - resolveTokenVar(path)：给组件渲染用的「路径 → CSS 变量引用」解析。
//
// 说明见 tag/rules.md「决策：自定义色调只接受已登记的设计变量路径」——这里不用
// `@ddmc-ds/tokens/manifest` 的 `loadTokenManifest()`（读本地文件系统的 node 专属入口），而是像
// apps/docs/src/data/tokens.ts 一样直接 `import` 构建产物 `tokens.json`（纯数据，浏览器/node 都能用）
// ——因为 `tag.contract.ts` 会被 `packages/ui/src/contracts.ts` 打进浏览器可用的主入口
// （`src/index.ts` 也重新导出同一份 `contracts`），`defineContract` 在契约模块加载时就会立即对每个
// `variants[]` 跑一遍 `.safeParse()`（见 `contract/define-contract.ts`），如果校验函数依赖
// `loadTokenManifest()` 读文件系统，浏览器端加载这个契约（文档站、目录浏览器测试）就会直接报错——
// 这正是 task-8 brief「Before You Begin」提到的"在契约里校验设计变量路径，会被结构测试禁止的依赖
// 方向逼出来"的那种情况，用静态 JSON 导入而不是 node 专属函数来绕开。
import { describe, expect, it } from 'vitest'
import { resolveTokenVar, tokenPathSchema } from '../src/contract/token-ref.js'

describe('tokenPathSchema', () => {
  describe('color', () => {
    const schema = tokenPathSchema('color')

    it('接受已登记的颜色类设计变量路径（语义值）', () => {
      expect(schema.safeParse('color.brand.default').success).toBe(true)
    })

    it('接受已登记的颜色类设计变量路径（组件值）', () => {
      expect(schema.safeParse('promo-bar.discount-bg').success).toBe(true)
    })

    it('拒绝不存在的路径（非法字符串，不是任意字符串都能通过）', () => {
      const result = schema.safeParse('not.a.real.path')
      expect(result.success).toBe(false)
    })

    it('拒绝类型不对的已登记路径（渐变类路径传给颜色字段）', () => {
      const result = schema.safeParse('promo-bar.surge-bg') // $type: gradient
      expect(result.success).toBe(false)
    })

    it('拒绝非颜色类型的路径（尺寸类）', () => {
      expect(schema.safeParse('space.12').success).toBe(false)
    })
  })

  describe('gradient', () => {
    const schema = tokenPathSchema('gradient')

    it('接受已登记的渐变类设计变量路径', () => {
      expect(schema.safeParse('promo-bar.surge-bg').success).toBe(true)
      expect(schema.safeParse('frenzy-price-tag.badge-gradient').success).toBe(true)
    })

    it('拒绝颜色类路径（类型不对）', () => {
      expect(schema.safeParse('color.brand.default').success).toBe(false)
    })

    it('拒绝不存在的路径', () => {
      expect(schema.safeParse('promo-bar.not-a-real-token').success).toBe(false)
    })
  })
})

describe('resolveTokenVar', () => {
  it('把设计变量路径解析成对应的 CSS 变量引用', () => {
    expect(resolveTokenVar('color.brand.default')).toBe('var(--color-brand-default)')
    expect(resolveTokenVar('promo-bar.discount-bg')).toBe('var(--promo-bar-discount-bg)')
    expect(resolveTokenVar('promo-bar.surge-bg')).toBe('var(--promo-bar-surge-bg)')
  })

  it('路径解析不出取值时抛中文错误（防御性：不应该发生在已经过 tokenPathSchema 校验的路径上）', () => {
    expect(() => resolveTokenVar('not.a.real.path')).toThrow(/not\.a\.real\.path/)
  })
})
