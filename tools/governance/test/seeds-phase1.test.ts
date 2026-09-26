import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildTokensProvisionalItem, loadProvisionalPaths, TOKENS_MANIFEST_REL } from '../src/seeds-phase1.js'

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录。
const createdRoots: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'seeds-phase1-'))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// @ddmc-ds/tokens/manifest 的 loadTokenManifest() 现在用 zod 校验完整结构（阶段 2 任务 4 需求 4），
// 这里补全 cssVar/type/value/label/figmaPath 等必填字段——调用方只需要关心测试真正在意的
// path/provisional（以及偶尔要覆盖的 tier，用来测 app 级别的排除规则）。
function writeManifest(
  root: string,
  tokens: Array<{ path: string; provisional: boolean; tier?: string; deprecated?: { replacedBy: string; since: string } }>,
): void {
  const dir = join(root, 'packages', 'tokens', 'dist')
  mkdirSync(dir, { recursive: true })
  const fullTokens = tokens.map((t) => ({
    path: t.path,
    cssVar: `--${t.path.replace(/\./g, '-')}`,
    tier: t.tier ?? 'semantic',
    type: 'color',
    value: '#000000',
    label: `标签·${t.path}`,
    provisional: t.provisional,
    figmaPath: t.path.replace(/\./g, '/'),
    ...(t.deprecated ? { deprecated: t.deprecated } : {}),
  }))
  writeFileSync(join(dir, 'tokens.json'), JSON.stringify({ version: 1, generatedAt: '2026-09-25T00:00:00.000Z', tokens: fullTokens }))
}

describe('loadProvisionalPaths', () => {
  it('清单文件不存在时抛出中文错误，报错信息带上相对路径与构建命令提示', () => {
    const root = mkTmp()
    expect(() => loadProvisionalPaths(root)).toThrow(`找不到设计变量清单：${join(root, TOKENS_MANIFEST_REL)}，请先运行 pnpm tokens:build`)
  })

  it('只挑出 provisional 为 true 的条目，按路径字母序排列', () => {
    const root = mkTmp()
    writeManifest(root, [
      { path: 'color.text.primary', provisional: true },
      { path: 'space.9', provisional: false },
      { path: 'button.height.md', provisional: true },
    ])
    expect(loadProvisionalPaths(root)).toEqual(['button.height.md', 'color.text.primary'])
  })

  it('全部条目都不是暂定值时返回空数组', () => {
    const root = mkTmp()
    writeManifest(root, [{ path: 'color.text.primary', provisional: false }])
    expect(loadProvisionalPaths(root)).toEqual([])
  })

  it('app 级别的变量即使标了 provisional: true 也不计入名单（阶段 2 任务 4 需求 1）', () => {
    const root = mkTmp()
    writeManifest(root, [
      { path: 'color.text.primary', provisional: true },
      { path: 'docs.sidebar-width', provisional: true, tier: 'app' },
      { path: 'viewer.toolbar-height', provisional: true, tier: 'app' },
    ])
    expect(loadProvisionalPaths(root)).toEqual(['color.text.primary'])
  })

  it('已弃用的变量即使标了 provisional: true 也不计入名单（fix round 1 问题 4：取值等于替代变量的取值，不需要设计负责人再复核一遍）', () => {
    const root = mkTmp()
    writeManifest(root, [
      { path: 'color.text.primary', provisional: true },
      { path: 'radius.14', provisional: true },
      { path: 'radius.old', provisional: true, deprecated: { replacedBy: 'radius.14', since: '2.0' } },
    ])
    expect(loadProvisionalPaths(root)).toEqual(['color.text.primary', 'radius.14'])
  })
})

describe('buildTokensProvisionalItem', () => {
  it('summary 写明暂定变量数量，detail 按字母序列出全部路径（每行一个）', () => {
    const root = mkTmp()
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
    const root = mkTmp()
    expect(() => buildTokensProvisionalItem(root)).toThrow('找不到设计变量清单')
  })

  it('不传 root 时默认读取仓库真实的 packages/tokens/dist/tokens.json（当前应全部标记为暂定）', () => {
    const item = buildTokensProvisionalItem()
    expect(item.detail?.split('\n').length).toBeGreaterThan(0)
    expect(item.summary).toMatch(/\d+/)
  })
})
