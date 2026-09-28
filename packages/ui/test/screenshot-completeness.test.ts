import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'
import { ANTD_WRAPPER_SCREENSHOT_FILES } from './screenshot-registry.js'

// Track E（final-review.md I8：「Nothing asserts that every demo has a baseline」）：`components.test.tsx`
// 的截图循环（连同 overlays/swiper/infinite-scroll 三个 antd 封装文件）现在从 `contracts`/`demos`
// 派生，保证"每个契约的每个示例都会有一条 it()"；但这不等于"每个示例都真的有一张基准 PNG"——如果
// 一个契约/示例是刚注册的、还没跑过一次截图测试去生成基准（`toMatchScreenshot` 第一次遇到不存在的
// 基准只会创建它、不会报错，见 vitest 输出的"No existing reference screenshot found"），或者有人
// 手滑删掉了一张已提交的基准 PNG，光靠"循环覆盖了每个契约"看不出这类缺口。这条测试直接读文件系统，
// 核对每个契约的每个示例都能在正确的 `__screenshots__/<file>/` 子目录下找到一张同名基准图。
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const SCREENSHOTS_ROOT = join(REPO_ROOT, 'packages/ui/test/browser/__screenshots__')

/** 契约名 → 它的截图应该去哪个测试文件的 `__screenshots__` 子目录下找；不在
 * `ANTD_WRAPPER_SCREENSHOT_FILES` 里的一律是 `components.test.tsx`（见该文件与
 * `screenshot-registry.ts` 顶部注释）。 */
function screenshotFileFor(contractName: string): string {
  return ANTD_WRAPPER_SCREENSHOT_FILES[contractName] ?? 'components.test.tsx'
}

describe('截图完整性：每个契约的每个示例都有一张基准 PNG（final-review.md I8）', () => {
  for (const contract of contracts) {
    const kebabName = contract.source.split('/').at(-1)!
    const list = demos[contract.name] ?? []
    const file = screenshotFileFor(contract.name)

    it(`${contract.name} 在 demos 里有至少一个示例（否则下面的"每个示例"检查会静默通过 0 次）`, () => {
      expect(list.length, `${contract.name} 没有任何示例——demos 里缺这个键，或数组为空`).toBeGreaterThan(0)
    })

    for (const demo of list) {
      it(`${contract.name}／${demo.name} → __screenshots__/${file}/${kebabName}-${demo.name}-chromium-darwin.png`, () => {
        const expected = join(SCREENSHOTS_ROOT, file, `${kebabName}-${demo.name}-chromium-darwin.png`)
        expect(existsSync(expected), `缺基准图：${expected}\n（先跑一次 pnpm --filter @ddmc-ds/ui exec vitest run --project browser 让 toMatchScreenshot 自动生成，再检查内容）`).toBe(true)
      })
    }
  }
})
