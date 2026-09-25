import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildTokensProvisionalItem, loadProvisionalPaths, TOKENS_MANIFEST_REL } from '../src/seeds-phase1.js'

function writeManifest(root: string, tokens: Array<{ path: string; provisional: boolean }>): void {
  const dir = join(root, 'packages', 'tokens', 'dist')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'tokens.json'), JSON.stringify({ version: 1, generatedAt: '2026-09-25T00:00:00.000Z', tokens }))
}

describe('loadProvisionalPaths', () => {
  it('清单文件不存在时抛出中文错误，报错信息带上相对路径与构建命令提示', () => {
    const root = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
    expect(() => loadProvisionalPaths(root)).toThrow(`找不到设计变量清单：${join(root, TOKENS_MANIFEST_REL)}，请先运行 pnpm tokens:build`)
  })

  it('只挑出 provisional 为 true 的条目，按路径字母序排列', () => {
    const root = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
    writeManifest(root, [
      { path: 'color.text.primary', provisional: true },
      { path: 'space.9', provisional: false },
      { path: 'button.height.md', provisional: true },
    ])
    expect(loadProvisionalPaths(root)).toEqual(['button.height.md', 'color.text.primary'])
  })

  it('全部条目都不是暂定值时返回空数组', () => {
    const root = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
    writeManifest(root, [{ path: 'color.text.primary', provisional: false }])
    expect(loadProvisionalPaths(root)).toEqual([])
  })
})

describe('buildTokensProvisionalItem', () => {
  it('summary 写明暂定变量数量，detail 按字母序列出全部路径（每行一个）', () => {
    const root = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
    writeManifest(root, [
      { path: 'a.two', provisional: true },
      { path: 'a.one', provisional: true },
      { path: 'a.three', provisional: false },
    ])
    const item = buildTokensProvisionalItem(root)
    expect(item.id).toBe('tokens.provisional')
    expect(item.phase).toBe(1)
    expect(item.kind).toBe('scale')
    expect(item.ref).toBe(TOKENS_MANIFEST_REL)
    expect(item.summary).toContain('2')
    expect(item.detail).toBe('a.one\na.two')
  })

  it('清单缺失时同样抛出中文错误（构造待确认项也需要读到真实数据）', () => {
    const root = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
    expect(() => buildTokensProvisionalItem(root)).toThrow('找不到设计变量清单')
  })

  it('不传 root 时默认读取仓库真实的 packages/tokens/dist/tokens.json（当前应全部标记为暂定）', () => {
    const item = buildTokensProvisionalItem()
    expect(item.detail?.split('\n').length).toBeGreaterThan(0)
    expect(item.summary).toMatch(/\d+/)
  })
})
