// 文档站测试不再依赖事先跑过 `pnpm manifest`（跟进计划 F2 的交接事项；实现见 test/global-setup.ts）。
//
// 组件页的「设计变量」一节读 dist-manifest/（git 忽略的构建产物）。干净检出里没有它，组件页那一节只有一句提示，
// component-page.test.tsx 里「在 Button 点『设计变量』…后退回到 #tokens」的用例因为页面下方内容太少、滚不到顶部栏下沿而失败。
// 现在 "browser" project 有一个 globalSetup，用例开始前缺清单就补上。这里守住：补清单的函数做对了事、并且真的接进了 "browser" project。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PluginOption } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import vitestConfig from '../vitest.config.js'
import { ensureManifest, missingManifestFiles, REQUIRED_MANIFEST_FILES } from './global-setup.js'

const SETUP_FILE = fileURLToPath(new URL('./global-setup.ts', import.meta.url))

const scratch: string[] = []
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-docs-manifest-'))
  scratch.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of scratch.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('missingManifestFiles', () => {
  it('空目录、不存在的目录：两份清单都缺；两份都在：不缺；只缺一份：只报那一份', () => {
    expect(missingManifestFiles(tempDir())).toEqual([...REQUIRED_MANIFEST_FILES])
    expect(missingManifestFiles(join(tempDir(), '不存在'))).toEqual([...REQUIRED_MANIFEST_FILES])

    const full = tempDir()
    for (const name of REQUIRED_MANIFEST_FILES) writeFileSync(join(full, name), '[]')
    expect(missingManifestFiles(full)).toEqual([])

    const partial = tempDir()
    writeFileSync(join(partial, 'components.json'), '[]')
    expect(missingManifestFiles(partial)).toEqual(['blocks.json'])
  })

  it('文档站读的两份清单就是 components.json 与 blocks.json（src/data/manifest.ts）', () => {
    const source = readFileSync(join(fileURLToPath(new URL('../src/data', import.meta.url)), 'manifest.ts'), 'utf8')
    for (const name of REQUIRED_MANIFEST_FILES) expect(source, `manifest.ts 读 ${name}`).toContain(`dist-manifest/${name}`)
  })
})

describe('ensureManifest', () => {
  it('缺清单：跑 pnpm manifest 背后的同一个脚本，生成组件与楼层两份清单（有内容，条目带「用到的设计变量」）', () => {
    const outDir = join(tempDir(), 'dist-manifest') // 输出目录本身也还不存在
    expect(ensureManifest(outDir), '生成了').toBe(true)
    expect(missingManifestFiles(outDir)).toEqual([])
    for (const name of REQUIRED_MANIFEST_FILES) {
      const entries = JSON.parse(readFileSync(join(outDir, name), 'utf8')) as { name: string; tokens: unknown[] }[]
      expect(entries.length, `${name} 有条目`).toBeGreaterThan(10)
      expect(Array.isArray(entries[0]!.tokens), `${name} 的条目带 tokens 列表`).toBe(true)
    }
  }, 60_000)

  it('清单都在：什么也不做，不覆盖已有的文件（手动生成的、别处放进来的都保持原样）', () => {
    const outDir = tempDir()
    mkdirSync(outDir, { recursive: true })
    for (const name of REQUIRED_MANIFEST_FILES) writeFileSync(join(outDir, name), '["手工放进来的"]')
    const before = REQUIRED_MANIFEST_FILES.map((name) => statSync(join(outDir, name)).mtimeMs)
    expect(ensureManifest(outDir), '没有生成').toBe(false)
    expect(REQUIRED_MANIFEST_FILES.map((name) => readFileSync(join(outDir, name), 'utf8'))).toEqual(['["手工放进来的"]', '["手工放进来的"]'])
    expect(REQUIRED_MANIFEST_FILES.map((name) => statSync(join(outDir, name)).mtimeMs)).toEqual(before)
  })
})

describe('接进 "browser" project', () => {
  it('"browser" project 的 test.globalSetup 指向 test/global-setup.ts', () => {
    const browser = vitestConfig.test?.projects?.find(
      (project): project is { plugins?: PluginOption[]; test?: { name?: string; globalSetup?: string[] } } =>
        typeof project === 'object' && project !== null && 'test' in project && project.test?.name === 'browser',
    )
    expect(browser, '前提：找得到 "browser" project').toBeDefined()
    expect(browser!.test?.globalSetup, '干净检出上直接跑测试也要有清单：browser project 的用例开始前补上').toEqual([SETUP_FILE])
  })
})
