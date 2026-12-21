// 文档站测试不再依赖事先跑过 `pnpm manifest`（跟进计划 F2 的交接事项；实现见 test/global-setup.ts）。
//
// 组件页的「设计变量」一节读 dist-manifest/（git 忽略的构建产物）。干净检出里没有它，组件页那一节只有一句提示，
// component-page.test.tsx 里「在 Button 点『设计变量』…后退回到 #tokens」的用例因为页面下方内容太少、滚不到顶部栏下沿而失败。
// 现在 "browser" project 有一个 globalSetup，用例开始前重新生成清单（F2 修复轮 1 评审 M4：原来只查文件在不在，旧的、被截断的清单也照单全收；现在每次都重新生成，
// 写到临时目录再原子地换过去，失败时已有的清单原样留着）。这里守住：生成的函数做对了事、并且真的接进了 "browser" project。
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PluginOption } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import vitestConfig from '../vitest.config.js'
import { generateManifest, missingManifestFiles, REQUIRED_MANIFEST_FILES } from './global-setup.js'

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

  it('文档站读的两份清单就是 components.json 与 blocks.json（scripts/manifest-fields-plugin.ts，运行时清单由它在构建期合成）', () => {
    const source = readFileSync(join(fileURLToPath(new URL('../scripts', import.meta.url)), 'manifest-fields-plugin.ts'), 'utf8')
    for (const name of REQUIRED_MANIFEST_FILES) expect(source, `manifest-fields-plugin.ts 读 ${name}`).toContain(`'${name}'`)
  })
})

describe('generateManifest：每次都重新生成', () => {
  it('缺清单：跑 pnpm manifest 背后的同一个脚本，生成组件与楼层两份清单（有内容，条目带「用到的设计变量」）；输出目录本身还不存在也行', () => {
    const outDir = join(tempDir(), 'dist-manifest')
    generateManifest(outDir)
    expect(missingManifestFiles(outDir)).toEqual([])
    for (const name of REQUIRED_MANIFEST_FILES) {
      const entries = JSON.parse(readFileSync(join(outDir, name), 'utf8')) as { name: string; tokens: unknown[] }[]
      expect(entries.length, `${name} 有条目`).toBeGreaterThan(10)
      expect(Array.isArray(entries[0]!.tokens), `${name} 的条目带 tokens 列表`).toBe(true)
    }
  }, 60_000)

  // F2 评审 M4：原来两份文件在就什么也不做，拉了新代码之后留着的旧清单、中途中断的 pnpm manifest 留下的半截文件都被照单全收
  it('清单都在但是旧的、手工放的、被截断的：每次都被换成最新生成的', () => {
    const outDir = tempDir()
    writeFileSync(join(outDir, 'components.json'), '["手工放进来的"]')
    writeFileSync(join(outDir, 'blocks.json'), '{"truncated": ')
    generateManifest(outDir)
    for (const name of REQUIRED_MANIFEST_FILES) {
      const entries = JSON.parse(readFileSync(join(outDir, name), 'utf8')) as unknown[]
      expect(entries.length, `${name} 被重新生成`).toBeGreaterThan(10)
    }
  }, 60_000)

  it('生成成功后输出目录里只有脚本产出的四份清单，没有留下临时目录', () => {
    const outDir = tempDir()
    generateManifest(outDir)
    expect(readdirSync(outDir).sort()).toEqual(['blocks.json', 'components.json', 'pages.json', 'tokens.json'])
  }, 60_000)

  it('生成失败：已有的清单原样留着，不留临时目录，报错带着脚本的输出', () => {
    const outDir = tempDir()
    for (const name of REQUIRED_MANIFEST_FILES) writeFileSync(join(outDir, name), '["旧的"]')
    const failing = join(tempDir(), 'fail.mjs')
    writeFileSync(failing, "console.error('boom from script'); process.exit(3)\n")
    expect(() => generateManifest(outDir, { script: failing })).toThrow(/boom from script/)
    expect(() => generateManifest(outDir, { script: failing })).toThrow(/已有的清单没有动/)
    expect(REQUIRED_MANIFEST_FILES.map((name) => readFileSync(join(outDir, name), 'utf8'))).toEqual(['["旧的"]', '["旧的"]'])
    expect(readdirSync(outDir).sort()).toEqual([...REQUIRED_MANIFEST_FILES].sort())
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
