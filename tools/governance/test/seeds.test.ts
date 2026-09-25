// final-fix E4：SEEDS[1] 里的 tokens.provisional 由 buildTokensProvisionalItem() 算出，这个函数会读
// packages/tokens/dist/tokens.json（seeds-phase1.ts 顶部注释）。以前 SEEDS 是一个普通对象字面量，阶段 1
// 那个数组在模块求值时就built 好了——意味着单纯 `import { SEEDS } from './seeds.js'`（或者任何连带
// 引入 tools/governance 索引的模块，如 `pnpm governance list --phase 0`）都会立刻触发一次磁盘读取，
// 即使调用方根本不关心阶段 1。这里验证改成惰性之后：import 本身不读文件（不调用
// buildTokensProvisionalItem），只有真正访问 SEEDS[1] 才会。
import { describe, expect, it, vi } from 'vitest'

describe('SEEDS（阶段 1 懒加载 tokens.provisional）', () => {
  it('import 不会调用 buildTokensProvisionalItem；访问 SEEDS[1] 才会', async () => {
    vi.resetModules()
    const buildTokensProvisionalItem = vi.fn(() => {
      throw new Error('不应该在 import 阶段就被调用')
    })
    vi.doMock('../src/seeds-phase1.js', () => ({ buildTokensProvisionalItem }))

    try {
      const { SEEDS } = await import('../src/seeds.js')
      expect(buildTokensProvisionalItem).not.toHaveBeenCalled()

      expect(() => SEEDS[1]).toThrow('不应该在 import 阶段就被调用')
      expect(buildTokensProvisionalItem).toHaveBeenCalledTimes(1)
    } finally {
      vi.doUnmock('../src/seeds-phase1.js')
      vi.resetModules()
    }
  })

  it('阶段 0 不受影响：访问 SEEDS[0] 不会调用 buildTokensProvisionalItem', async () => {
    vi.resetModules()
    const buildTokensProvisionalItem = vi.fn(() => {
      throw new Error('阶段 0 不应该碰阶段 1 的 tokens.provisional')
    })
    vi.doMock('../src/seeds-phase1.js', () => ({ buildTokensProvisionalItem }))

    try {
      const { SEEDS } = await import('../src/seeds.js')
      expect(SEEDS[0].map((i) => i.id)).toEqual(['rules.snap', 'rules.lintExemptions', 'conventions.naming'])
      expect(buildTokensProvisionalItem).not.toHaveBeenCalled()
    } finally {
      vi.doUnmock('../src/seeds-phase1.js')
      vi.resetModules()
    }
  })
})
