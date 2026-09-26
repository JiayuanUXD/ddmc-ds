// packages/tokens/src/manifest.ts 测试（共享接口 E，阶段 2 任务 4 需求 4）：`loadTokenManifest()`
// 是全仓库唯一的设计变量清单读取入口，这里覆盖它的三种失败情形与正常读取；
// tools/governance、tools/figma、packages/page/scripts、tools/token-lint、apps/docs 各自的测试
// 只验证「这些调用方确实换成了这个入口」，不重复校验 zod 报错细节。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadTokenManifest, tokenEntrySchema, tokenManifestSchema, type TokenEntry, type TokenManifest } from '../src/manifest.js'

const createdRoots: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-manifest-'))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function baseEntry(over: Partial<TokenEntry> & Pick<TokenEntry, 'path' | 'type' | 'value' | 'label'>): TokenEntry {
  return {
    cssVar: `--${over.path.replace(/\./g, '-')}`,
    tier: 'semantic',
    provisional: false,
    figmaPath: over.path.replace(/\./g, '/'),
    ...over,
  }
}

function writeManifest(dir: string, tokens: TokenEntry[]): string {
  const file = join(dir, 'tokens.json')
  const manifest: TokenManifest = { version: 1, generatedAt: '2026-09-26T00:00:00.000Z', tokens }
  writeFileSync(file, JSON.stringify(manifest, null, 2))
  return file
}

describe('loadTokenManifest：文件缺失', () => {
  it('抛中文错误，报告路径并建议运行 pnpm tokens:build', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    expect(() => loadTokenManifest(file)).toThrow(`找不到设计变量清单：${file}，请先运行 pnpm tokens:build`)
  })
})

describe('loadTokenManifest：文件不是合法 JSON', () => {
  it('抛中文错误，指出文件路径', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(file, '{ 不是 json')
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单不是合法的 JSON/)
    expect(() => loadTokenManifest(file)).toThrow(file)
  })
})

describe('loadTokenManifest：JSON 合法但结构不满足共享接口 D', () => {
  it('缺少必填字段时抛中文格式错误，指出文件路径', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(file, JSON.stringify({ version: 1, generatedAt: '', tokens: [{ path: 'a.b' }] }))
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
    expect(() => loadTokenManifest(file)).toThrow(file)
  })

  it('cssVar 不是 -- 开头时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeManifest(dir, [baseEntry({ path: 'a.b', type: 'color', value: '#fff', label: '标签', cssVar: 'a-b' })])
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
  })

  it('tier 不在 primitive/semantic/component/app 之内时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(
      file,
      JSON.stringify({
        version: 1,
        generatedAt: '',
        tokens: [{ path: 'a.b', cssVar: '--a-b', tier: 'other', type: 'color', value: '#fff', label: '标签', provisional: false, figmaPath: 'a/b' }],
      }),
    )
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
  })
})

describe('loadTokenManifest：正常读取', () => {
  it('返回完整的 TokenManifest，字段与写入时一致', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [baseEntry({ path: 'color.text.primary', type: 'color', value: '#1A1A1A', label: '文字·主要', utilities: ['text-primary'] })])
    const manifest = loadTokenManifest(file)
    expect(manifest.version).toBe(1)
    expect(manifest.tokens).toHaveLength(1)
    expect(manifest.tokens[0]).toMatchObject({ path: 'color.text.primary', label: '文字·主要', utilities: ['text-primary'] })
  })

  it('tier: app 的条目能正常通过校验（阶段 2 任务 4 新增层级）', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [baseEntry({ path: 'docs.sidebar-width', type: 'dimension', value: '260px', label: '文档站·侧边栏宽度', tier: 'app' })])
    const manifest = loadTokenManifest(file)
    expect(manifest.tokens[0]?.tier).toBe('app')
  })

  it('deprecated/modes 是可选字段：缺失时正常通过，存在时原样带回', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [
      baseEntry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' }),
      baseEntry({
        path: 'space.old',
        type: 'dimension',
        value: '9px',
        label: '间距·旧',
        deprecated: { replacedBy: 'space.9', since: '2.0' },
        modes: { light: '9px' },
      }),
    ])
    const manifest = loadTokenManifest(file)
    expect(manifest.tokens[0]?.deprecated).toBeUndefined()
    expect(manifest.tokens[1]?.deprecated).toEqual({ replacedBy: 'space.9', since: '2.0' })
    expect(manifest.tokens[1]?.modes).toEqual({ light: '9px' })
  })

  it('不传路径时默认读取本包真实的 packages/tokens/dist/tokens.json', () => {
    const manifest = loadTokenManifest()
    expect(manifest.version).toBe(1)
    expect(manifest.tokens.length).toBeGreaterThan(0)
  })
})

describe('tokenEntrySchema / tokenManifestSchema 可以单独复用做校验', () => {
  it('导出的 schema 与 loadTokenManifest 内部用的是同一份（合法数据能通过）', () => {
    const entry = baseEntry({ path: 'a.b', type: 'color', value: '#fff', label: '标签' })
    expect(tokenEntrySchema.safeParse(entry).success).toBe(true)
    expect(tokenManifestSchema.safeParse({ version: 1, generatedAt: '', tokens: [entry] }).success).toBe(true)
  })
})
