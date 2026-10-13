// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4；主会话补充说明 .superpowers/sdd/dark-mode/D4-notes.md）：
// 组件逐个核对时对设计变量的改动——每条都写依据（对照表与规则 → 夜间稿 → 推不出），推不出的照实标 unresolved、写进治理项。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Leaf = { $value: unknown; $description?: string; $extensions?: { 'com.ddmc'?: Record<string, unknown> } }
const read = (rel: string) => JSON.parse(readFileSync(new URL(`../src/${rel}`, import.meta.url), 'utf8')) as Record<string, unknown>
function leaf(file: Record<string, unknown>, path: string): Leaf {
  let node: unknown = file
  for (const k of path.split('.')) node = (node as Record<string, unknown> | undefined)?.[k]
  if (!node || typeof node !== 'object' || !('$value' in node)) throw new Error(`没有 ${path}`)
  return node as Leaf
}
const basis = (l: Leaf) => l.$extensions?.['com.ddmc']?.darkBasis

describe('D3 评审 Minor 2：半屏面板遮罩的夜间稿证据回写到 color.overlay.mask（取值不改，仍是推不出）', () => {
  const dark = read('semantic/color.dark.json')
  it('color.overlay.mask 夜间：仍引用黑色 50%、依据仍是 unresolved；说明写出分类页底部弹框的遮罩 2102:33452（60%）与各处不统一（50%–70%），面板底 2102:33453 #2D2D2D', () => {
    const l = leaf(dark, 'color.overlay.mask')
    expect(l.$value).toBe('{color.neutral.1000-a50}')
    expect(basis(l)).toBe('unresolved')
    expect(l.$description).toMatch(/2102:33452[^；。]*60%/)
    expect(l.$description).toMatch(/50%–70%/)
    expect(l.$description).toMatch(/2102:33453[^；。]*#2D2D2D/)
  })
  it('color.bg.mask（别名）的说明同样指向新证据', () => {
    const l = leaf(dark, 'color.bg.mask')
    expect(l.$value).toBe('{color.overlay.mask}')
    expect(basis(l)).toBe('unresolved')
    expect(l.$description).toContain('2102:33452')
  })
})
