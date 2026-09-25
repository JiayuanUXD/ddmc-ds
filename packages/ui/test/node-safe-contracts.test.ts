import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// 同 packages/biz/test/node-safe-contracts.test.ts 的模式：用 `pnpm exec tsx` 在纯 node 环境里
// 动态 import，而不是在 Vitest 里 import——Vitest 的 "unit" project 展开了 `uiVitestPreset`，会把
// antd-mobile 内联处理掉，掩盖了"没有 Vite 的转换管线时到底会不会崩"这个问题，等于没测。
//
// `@ddmc-ds/ui/contracts` 之前只在 biz 的测试套件里间接验证过（node-safe-contracts.test.ts 里
// "同时验证 ui 的 node 安全入口未被破坏"那条用例）——本包自己的测试套件里从来没有一条直接测这件事，
// 万一以后改动让 biz 那条用例被删掉/改掉，ui 自己的 node 安全入口就没有任何测试保护了（B5）。
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function importContractNames(specifier: string): string[] {
  const script = `import('${specifier}').then((m) => { console.log(JSON.stringify(m.contracts.map((c) => c.name))) })`
  const output = execFileSync('pnpm', ['exec', 'tsx', '-e', script], { cwd: packageRoot, encoding: 'utf8' })
  return JSON.parse(output.trim()) as string[]
}

describe('node 安全入口（不经过 Vite/Vitest，直接用 tsx 跑）', () => {
  it(
    '@ddmc-ds/ui/contracts 可在纯 node 环境加载，导出全部组件的契约（含 Sheet/Toast，它们的组件实现依赖 antd-mobile，但 contracts 入口不经过 index.ts，见 src/contracts.ts 顶部注释）',
    () => {
      const names = importContractNames('@ddmc-ds/ui/contracts')
      expect(names).toEqual(
        expect.arrayContaining(['Button', 'Cell', 'HomeIndicator', 'Icon', 'NavBar', 'Pressable', 'Sheet', 'Squircle', 'StatusBar', 'Tag', 'TitleTag', 'Toast']),
      )
    },
    20000,
  )
})
