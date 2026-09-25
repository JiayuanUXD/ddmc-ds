import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { loadCensusConfig, loadToken, parseCensusConfig } from '../src/config.js'

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录；下面的 `dir()` 工厂
// 每次调用都会 mkdtemp 一个新目录，全部记下来统一在 afterEach 清理。
const createdDirs: string[] = []
afterEach(() => {
  for (const d of createdDirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('普查配置', () => {
  it('仓库里的配置覆盖组件库文件与全链路页面', () => {
    const cfg = loadCensusConfig(fileURLToPath(new URL('../census.config.json', import.meta.url)))
    expect(cfg.sources.map((s) => [s.fileKey, s.role, s.pages])).toContainEqual(['AJikPirZmrpaP59L6Gqhnn', 'pages', ['25699:12512']])
    expect(cfg.sources.some((s) => s.fileKey === 'An7YbG0EWIpL2ha3r1Wd0B' && s.role === 'library')).toBe(true)
  })
  it('补齐默认值', () => {
    const cfg = parseCensusConfig({ sources: [{ fileKey: 'F', label: '文件', role: 'pages', pages: 'all' }] })
    expect(cfg).toMatchObject({ batchSize: 8, minIntervalMs: 6500, imageScale: 1, maxImages: 60, structure: { minOccurrences: 3, minNodes: 3 } })
    expect(cfg.sources[0].excludePages).toEqual([])
  })
  it('格式错误时报错', () => {
    expect(() => parseCensusConfig({ sources: [] })).toThrow('普查配置格式错误')
  })
  it('格式错误的详情用中文，不夹杂英文', () => {
    let message = ''
    try {
      parseCensusConfig({ sources: [] })
    } catch (e) {
      message = (e as Error).message
    }
    expect(message).toContain('过小')
    expect(message).not.toContain('Too small')
    expect(message).not.toContain('Invalid input')
  })
})

describe('loadToken', () => {
  const dir = () => {
    const d = mkdtempSync(join(tmpdir(), 'token-'))
    createdDirs.push(d)
    return d
  }
  it('优先读环境变量', () => {
    expect(loadToken(dir(), { FIGMA_TOKEN: ' figd_env ' })).toBe('figd_env')
  })
  it('其次读 .env.local，支持引号', () => {
    const root = dir()
    writeFileSync(join(root, '.env.local'), '# 注释\nOTHER=1\nFIGMA_TOKEN="figd_file"\n')
    expect(loadToken(root, {})).toBe('figd_file')
  })
  it('都没有时给出中文提示', () => {
    expect(() => loadToken(dir(), {})).toThrow('未找到 FIGMA_TOKEN')
  })
  it('支持 export 前缀', () => {
    const root = dir()
    writeFileSync(join(root, '.env.local'), 'export FIGMA_TOKEN=figd_export\n')
    expect(loadToken(root, {})).toBe('figd_export')
  })
  it('未加引号时去掉行内注释（# 前有空白）', () => {
    const root = dir()
    writeFileSync(join(root, '.env.local'), 'FIGMA_TOKEN=figd_file # 说明文字\n')
    expect(loadToken(root, {})).toBe('figd_file')
  })
  it('加引号时 # 之后的内容不当作注释处理', () => {
    const root = dir()
    writeFileSync(join(root, '.env.local'), 'FIGMA_TOKEN="figd_file # not a comment"\n')
    expect(loadToken(root, {})).toBe('figd_file # not a comment')
  })
})
