// 文档站设计变量（方案 §4、§14）：尺寸取 HeroUI 实测值，颜色有浅深两套取值，深色覆盖块只动 docs.*。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface ManifestToken {
  path: string
  value: unknown
  modes?: Record<string, unknown>
}

const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: ManifestToken[] }
const tokensCss = readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.css'), 'utf8')
const darkSource = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/app/docs.dark.json'), 'utf8')) as {
  docs: { color: Record<string, { $description?: string }> }
}

const COLOR_NAMES = ['bg', 'surface', 'surface-muted', 'border', 'fg', 'fg-muted', 'fg-subtle', 'accent', 'accent-subtle', 'on-accent', 'overlay', 'stage']
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

describe('文档站设计变量', () => {
  it('docs.color.* 恰好是方案 §4 列出的 12 个', () => {
    const names = manifest.tokens.filter((t) => t.path.startsWith('docs.color.')).map((t) => t.path.slice('docs.color.'.length))
    expect(names.sort()).toEqual([...COLOR_NAMES].sort())
  })

  it('每个 docs.color.* 都在 docs.dark.json 里显式给出深色取值', () => {
    for (const name of COLOR_NAMES) expect(darkSource.docs.color[name], `docs.color.${name} 缺深色取值`).toBeDefined()
  })

  it('深色取值与浅色不同；相同的必须在深色文件的说明里写明「与浅色相同」', () => {
    for (const name of COLOR_NAMES) {
      if ((darkSource.docs.color[name]?.$description ?? '').includes('与浅色相同')) continue
      const token = byPath.get(`docs.color.${name}`)!
      expect(token.modes?.dark, `docs.color.${name} 深色取值与浅色相同，却没有说明`).toBeDefined()
      expect(JSON.stringify(token.modes!.dark)).not.toBe(JSON.stringify(token.value))
    }
  })

  it('tokens.css 的 [data-theme="dark"] 覆盖块只覆盖 --docs-* 变量', () => {
    const start = tokensCss.indexOf('[data-theme="dark"]')
    expect(start, '没有生成深色覆盖块').toBeGreaterThan(-1)
    const block = tokensCss.slice(start, tokensCss.indexOf('}', start))
    const overridden = [...block.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]!)
    expect(overridden).toContain('--docs-color-bg')
    for (const name of overridden) expect(name.startsWith('--docs-'), `${name} 不是文档站变量`).toBe(true)
  })

  it('版式实测值已登记（方案 §14）', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.sidebar-width')).toBe('220px')
    expect(value('docs.toc-width')).toBe('240px')
    expect(value('docs.content-max-width')).toBe('912px')
    expect(value('docs.top-nav-height')).toBe('100px')
    expect(value('docs.header-row-height')).toBe('60px')
    expect(value('docs.tabs-row-height')).toBe('40px')
    expect(value('docs.viewport-height')).toBe('100dvh')
    expect(value('docs.text.h1')).toMatchObject({ fontSize: '28px', lineHeight: '42px', fontWeight: 600 })
    expect(value('docs.text.toc')).toMatchObject({ fontSize: '13px', lineHeight: '18.5714px' })
  })

  // 总览页卡片网格（overview.css 的 .docs-overview-grid）：每列不小于卡片最小宽度，放得下几列就几列。
  // 最小宽度取 200：正文最宽（正文列最大宽度减两侧内边距 = 816）时正好三列（HeroUI 实测），第四列放不下；正文不足 632 才减列。
  it('总览页版式已登记（方案 §14）：行距 40、缩略图高 198、卡片最小宽 200；正文最宽时是三列，不是四列', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.overview-grid-row-gap')).toBe('40px')
    expect(value('docs.overview-thumbnail-height')).toBe('198px')
    expect(value('docs.overview-card-min-width')).toBe('200px')

    const px = (path: string) => parseFloat(String(value(path)))
    const columnGap = px('space.16')
    const widestBody = px('docs.content-max-width') - 2 * px('docs.article-padding-x')
    const columnsThatFit = (bodyWidth: number) => Math.floor((bodyWidth + columnGap) / (px('docs.overview-card-min-width') + columnGap))
    expect(widestBody).toBe(816)
    expect(columnsThatFit(widestBody)).toBe(3)
    expect(columnsThatFit(632)).toBe(3)
    expect(columnsThatFit(631)).toBe(2)
  })
})
