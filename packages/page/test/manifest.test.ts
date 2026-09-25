// manifest 脚本测试（任务 9，裁决 1）：用 `pnpm exec tsx` 跑真实脚本，`--out` 指向临时目录，
// 不写进仓库的 dist-manifest/（该目录被 git 忽略，但测试仍应避免依赖/污染仓库内的产物）。
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

interface ComponentEntry {
  name: string
  label: string
  layer: string
  tokens: Array<{ path: string }>
}

interface BlockEntry {
  name: string
  slots: string[]
}

interface PageEntry {
  id: string
  dsVersion: string
  templates: string[]
  blocks: string[]
  components: string[]
  states: string[]
}

function runManifest(outDir: string): string {
  return execFileSync('pnpm', ['exec', 'tsx', 'scripts/manifest.ts', '--out', outDir], { cwd: packageRoot, encoding: 'utf8' })
}

describe('manifest：生成 dist-manifest/{tokens,components,blocks,pages}.json', () => {
  it('components.json 里 Button 的「用到的设计变量」非空', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'ddmc-manifest-'))
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    expect(button!.tokens.length).toBeGreaterThan(0)
  }, 30000)

  it('pages.json 列出 product-detail 用到的全部楼层、骨架与状态', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'ddmc-manifest-'))
    runManifest(outDir)
    const pages = JSON.parse(readFileSync(join(outDir, 'pages.json'), 'utf8')) as PageEntry[]
    const pd = pages.find((p) => p.id === 'product-detail')
    expect(pd).toBeDefined()
    expect(pd!.blocks).toEqual(
      expect.arrayContaining([
        'ProductGallery',
        'ProductSummary',
        'PromoBar',
        'ServiceBar',
        'BottomActionBar',
        'PriceEstimate',
        'PromoActivities',
        'CouponList',
      ]),
    )
    expect(pd!.templates).toEqual(expect.arrayContaining(['secondary', 'sheet']))
    expect(pd!.states).toEqual(expect.arrayContaining(['viewCoupons', 'outOfStock']))
    expect(pd!.dsVersion).toBeTruthy()
  }, 30000)

  it('blocks.json 带 slots；tokens.json 是设计变量清单的副本', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'ddmc-manifest-'))
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const couponList = blocksManifest.find((b) => b.name === 'CouponList')
    expect(couponList?.slots).toEqual(['content'])

    const tokens = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: unknown[] }
    expect(Array.isArray(tokens.tokens)).toBe(true)
    expect(tokens.tokens.length).toBeGreaterThan(0)
  }, 30000)
})
