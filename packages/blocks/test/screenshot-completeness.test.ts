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

      // 组件暗黑模式 D4：同一个示例在 data-theme="dark" 下的暗色基准（同一个测试文件里的暗色循环生成）
      it(`${contract.name}／${demo.name} → __screenshots__/blocks.test.tsx/${kebabName}-${demo.name}-dark-chromium-darwin.png（暗色）`, () => {
        const expected = join(SCREENSHOTS_DIR, `${kebabName}-${demo.name}-dark-chromium-darwin.png`)
        expect(existsSync(expected), `缺暗色基准图：${expected}`).toBe(true)
      })
    }
  }
})

// 组件暗黑模式 D4：暗色基准名是浅色名加 -dark，不能与另一个示例的浅色名撞车（例如有示例叫 x、另一个叫 x-dark 时两张会写进同一个文件）
describe('暗色基准名与浅色基准名不撞车', () => {
  it('没有一个「<组件>-<示例>-dark」恰好等于另一个示例的「<组件>-<示例>」', () => {
    const light = new Set<string>()
    const dark: string[] = []
    for (const contract of contracts) {
      const templateKey = TEMPLATE_KEBAB_BY_NAME.get(contract.name)
      const kebabName = templateKey != null ? `template-${templateKey}` : contract.source.split('/').at(-1)!
      for (const demo of demos[contract.name] ?? []) {
        light.add(`${kebabName}-${demo.name}`)
        dark.push(`${kebabName}-${demo.name}-dark`)
      }
    }
    expect(light.size).toBeGreaterThan(0)
    expect(dark.filter((n) => light.has(n))).toEqual([])
  })
})
