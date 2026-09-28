import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'

// Track E（final-review.md I8，见 packages/ui/test/screenshot-completeness.test.ts 顶部注释——同一个
// 目的，biz 这一份没有 ui 的 antd 封装例外：biz 的 4 个契约都在
// `test/browser/components.test.tsx` 共用的循环里）。
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const SCREENSHOTS_DIR = join(REPO_ROOT, 'packages/biz/test/browser/__screenshots__/components.test.tsx')

describe('截图完整性：每个契约的每个示例都有一张基准 PNG（final-review.md I8）', () => {
  for (const contract of contracts) {
    const kebabName = contract.source.split('/').at(-1)!
    const list = demos[contract.name] ?? []

    it(`${contract.name} 在 demos 里有至少一个示例`, () => {
      expect(list.length, `${contract.name} 没有任何示例——demos 里缺这个键，或数组为空`).toBeGreaterThan(0)
    })

    for (const demo of list) {
      it(`${contract.name}／${demo.name} → __screenshots__/components.test.tsx/${kebabName}-${demo.name}-chromium-darwin.png`, () => {
        const expected = join(SCREENSHOTS_DIR, `${kebabName}-${demo.name}-chromium-darwin.png`)
        expect(existsSync(expected), `缺基准图：${expected}`).toBe(true)
      })
    }
  }
})
