import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contracts, demos, templateContracts } from '../src/index.js'

// Track E（final-review.md I8，见 packages/ui/test/screenshot-completeness.test.ts 顶部注释——同一个
// 目的）。blocks 的 `contracts` 混了楼层与骨架（两者共用 `layer:'block'`），骨架的截图基准另外用
// `template-secondary-`/`template-sheet-` 前缀（不是从 `source` 派生的 kebab 名）——用
// `templateContracts` 反查区分，与 `test/browser/blocks.test.tsx` 派生 `blockDemoSets` 时的判断
// 依据一致。
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const SCREENSHOTS_DIR = join(REPO_ROOT, 'packages/blocks/test/browser/__screenshots__/blocks.test.tsx')

const TEMPLATE_KEBAB_BY_NAME = new Map(Object.entries(templateContracts).map(([registryKey, c]) => [c.name, registryKey]))

describe('截图完整性：每个契约的每个示例都有一张基准 PNG（final-review.md I8）', () => {
  for (const contract of contracts) {
    const templateKey = TEMPLATE_KEBAB_BY_NAME.get(contract.name)
    const kebabName = templateKey != null ? `template-${templateKey}` : contract.source.split('/').at(-1)!
    const list = demos[contract.name] ?? []

    it(`${contract.name} 在 demos 里有至少一个示例`, () => {
      expect(list.length, `${contract.name} 没有任何示例——demos 里缺这个键，或数组为空`).toBeGreaterThan(0)
    })

    for (const demo of list) {
      it(`${contract.name}／${demo.name} → __screenshots__/blocks.test.tsx/${kebabName}-${demo.name}-chromium-darwin.png`, () => {
        const expected = join(SCREENSHOTS_DIR, `${kebabName}-${demo.name}-chromium-darwin.png`)
        expect(existsSync(expected), `缺基准图：${expected}`).toBe(true)
      })
    }
  }
})
