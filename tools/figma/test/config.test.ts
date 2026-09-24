import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadCensusConfig, loadToken, parseCensusConfig } from '../src/config.js'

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
  const dir = () => mkdtempSync(join(tmpdir(), 'token-'))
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
})
