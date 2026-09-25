// manifest 脚本测试（任务 9，裁决 1）：用 `pnpm exec tsx` 跑真实脚本，`--out` 指向临时目录，
// 不写进仓库的 dist-manifest/（该目录被 git 忽略，但测试仍应避免依赖/污染仓库内的产物）。
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// D7（final-fix）：见 test/content.test.ts 顶部注释——同样的"创建时登记、afterEach 统一清理"做法，
// 这里额外会用到两个临时目录（--out 与 --tokens 指向的缺失文件所在目录），一并登记。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

interface RunResult {
  status: number
  stdout: string
  stderr: string
}

function run(args: string[]): RunResult {
  try {
    const stdout = execFileSync('pnpm', ['exec', 'tsx', 'scripts/manifest.ts', ...args], { cwd: packageRoot, encoding: 'utf8' })
    return { status: 0, stdout, stderr: '' }
  } catch (e) {
    const err = e as { status: number | null; stdout: string; stderr: string }
    return { status: err.status ?? 1, stdout: err.stdout, stderr: err.stderr }
  }
}

interface ComponentEntry {
  name: string
  label: string
  layer: string
  tokens: Array<{ path: string }>
  states: string[]
}

interface BlockEntry {
  name: string
  slots: string[]
  tokens: Array<{ path: string }>
  states: string[]
}

interface PageEntry {
  id: string
  dsVersion: string
  templates: string[]
  blocks: string[]
  components: string[]
  states: string[]
  tokens: Array<{ path: string }>
}

function runManifest(outDir: string): string {
  return run(['--out', outDir]).stdout
}

describe('manifest：生成 dist-manifest/{tokens,components,blocks,pages}.json', () => {
  it('components.json 里 Button 的「用到的设计变量」非空', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    expect(button!.tokens.length).toBeGreaterThan(0)
  }, 30000)

  it('pages.json 列出 product-detail 用到的全部楼层、骨架与状态', () => {
    const outDir = mkTmp('ddmc-manifest-')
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
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const couponList = blocksManifest.find((b) => b.name === 'CouponList')
    expect(couponList?.slots).toEqual(['content'])

    const tokens = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: unknown[] }
    expect(Array.isArray(tokens.tokens)).toBe(true)
    expect(tokens.tokens.length).toBeGreaterThan(0)
  }, 30000)
})

describe('manifest：「用到的设计变量」准确性（final-fix D3）', () => {
  it('Button 的设计变量列表恰好等于一份显式期望清单（含间距/圆角，不是随便非空就行）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    // 按 path 排序：button.label-md（组件值）、gradient.brand、颜色（color.*）、opacity.disabled、
    // radius.full（rounded-full）、size.*（h-/gap-/px-/py- 这类间距类名通过 themeKey 反查回来的）、
    // text.header/standard.*（type-* 工具类精确匹配）。
    expect(button!.tokens.map((t) => t.path)).toEqual([
      'button.label-md',
      'color.brand.default',
      'color.text.inverse',
      'gradient.brand',
      'opacity.disabled',
      'radius.full',
      'size.0-5',
      'size.12',
      'size.20',
      'size.24',
      'size.3',
      'size.30',
      'size.4',
      'size.42',
      'size.5',
      'size.6',
      'size.9',
      'text.header.14',
      'text.header.16',
      'text.standard.10',
    ])
  }, 30000)

  it('NavBar 的设计变量列表不包含 color.brand.pressed（那只出现在 demos 的背景装饰里，不是 NavBar 自己用到的）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const navBar = components.find((c) => c.name === 'NavBar')
    expect(navBar).toBeDefined()
    expect(navBar!.tokens.map((t) => t.path)).not.toContain('color.brand.pressed')
  }, 30000)

  it('SheetTemplate 的设计变量列表排除只在 demos 里出现的变量（space.card.padding、text.standard.14 只在 sheet.demos.tsx 的示例内容里出现，Sheet 骨架自己的实现不用它们）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const sheet = blocksManifest.find((b) => b.name === 'SheetTemplate')
    expect(sheet).toBeDefined()
    const paths = sheet!.tokens.map((t) => t.path)
    expect(paths).not.toContain('space.card.padding')
    expect(paths).not.toContain('text.standard.14')
  }, 30000)

  it('components.json/blocks.json 条目带 states（契约声明的状态列表）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button!.states).toEqual(['default', 'disabled'])
  }, 30000)

  it('pages.json 的每个页面带 tokens 并集：product-detail 的并集非空且包含一个间距类设计变量', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const pages = JSON.parse(readFileSync(join(outDir, 'pages.json'), 'utf8')) as PageEntry[]
    const pd = pages.find((p) => p.id === 'product-detail')
    expect(pd).toBeDefined()
    expect(pd!.tokens.length).toBeGreaterThan(0)
    // space.page.gutter 只有 space.* 一档没有 size.* 同名歧义（不依赖"size 优先于 space"这条内部
    // 消歧规则），product-detail 好几个楼层都用了 px-page-gutter，稳定会出现在并集里。
    expect(pd!.tokens.map((t) => t.path)).toContain('space.page.gutter')
  }, 30000)
})

describe('manifest：缺少 tokens.json（任务 9 fix round 1 #3）', () => {
  it('中文错误建议先运行 pnpm tokens:build，退出码 1，不输出原始异常堆栈', () => {
    const outDir = mkTmp('ddmc-manifest-')
    const missingTokensPath = join(mkTmp('ddmc-no-tokens-'), 'tokens.json')
    const result = run(['--out', outDir, '--tokens', missingTokensPath])
    expect(result.status).toBe(1)
    const combined = result.stdout + result.stderr
    expect(combined).toContain('pnpm tokens:build')
    expect(combined).not.toContain('at Object')
  }, 30000)
})
