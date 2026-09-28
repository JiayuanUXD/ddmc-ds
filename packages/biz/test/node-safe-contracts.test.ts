import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// 这两个用例验证 node 安全入口真的不经过 Vite：用 `pnpm exec tsx` 在纯 node 环境里动态 import，
// 而不是在 Vitest 里 import——Vitest 的 "unit" project 展开了 `uiVitestPreset`，会把 antd-mobile
// 内联处理掉，这会掩盖"没有 Vite 的转换管线时到底会不会崩"这个问题，等于没测。
// `@ddmc-ds/biz` 的主入口经 `@ddmc-ds/ui` 间接引入 antd-mobile，其 CJS 版本内部逐组件
// `require(".css")`，在没有 Vite/Vitest 处理的纯 node 环境下会直接抛 SyntaxError（CSS 不是合法 JS）。
// `contracts` 入口只从各组件的 `*.contract.ts`、zod、`@ddmc-ds/ui/contracts` 导入，从源头避免碰到它。

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function importContractNames(specifier: string): string[] {
  const script = `import('${specifier}').then((m) => { console.log(JSON.stringify(m.contracts.map((c) => c.name))) })`
  const output = execFileSync('pnpm', ['exec', 'tsx', '-e', script], { cwd: packageRoot, encoding: 'utf8' })
  return JSON.parse(output.trim()) as string[]
}

describe('node 安全入口（不经过 Vite/Vitest，直接用 tsx 跑）', () => {
  it(
    '@ddmc-ds/biz/contracts 可在纯 node 环境加载，导出业务组件的契约',
    () => {
      const names = importContractNames('@ddmc-ds/biz/contracts')
      expect(names).toEqual(
        expect.arrayContaining([
          'Price',
          'MindBelt',
          'CouponCard',
          'AddToCartBar',
          'IngredientBadge',
          'MemberBadge',
          'DividerTitle',
          'ModuleTitle',
          'ProductCard',
          'SearchBar',
          'IconGrid',
          'TodayFrenzy',
          'DingdongFeatures',
          'ProductInfoList',
        ]),
      )
    },
    20000,
  )

  it(
    '@ddmc-ds/ui/contracts 也可在纯 node 环境加载（同时验证 ui 的 node 安全入口未被破坏）',
    () => {
      const names = importContractNames('@ddmc-ds/ui/contracts')
      expect(names.length).toBeGreaterThan(0)
      expect(names).toEqual(expect.arrayContaining(['Button', 'Icon']))
    },
    20000,
  )
})
