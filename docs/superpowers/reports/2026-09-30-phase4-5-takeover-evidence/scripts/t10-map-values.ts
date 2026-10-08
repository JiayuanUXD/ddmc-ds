/**
 * T10：把 t10-figma/nodes/*.json 里两帧与相关组件的可见取值，对照 packages/tokens/dist/tokens.json 的已有设计变量。
 * 只读：不访问网络、不改设计变量。输出 Markdown 到标准输出。
 * 运行：pnpm --filter @ddmc-ds/figma-tools exec tsx <本文件绝对路径> <t10-figma 目录> <tokens.json> <节点 id,…> [<跳过的子树 id,…>]
 * 跳过的子树：按切图还原的插画/图标（头像、logo、鱼塘图标等）与 ui 已有组件（StatusBar），它们内部的取值不进变量。
 * 规则同 tools/figma/snap-rules.json：颜色 ΔE2000 < 2 且透明度差 ≤ 0.01；圆角/行高/尺寸差 ≤ 1px；字号、字重、渐变、阴影精确匹配。
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { colorValue, colorKey, deltaEHex, parseColorToken, toHex, round2 } from '../../../../../tools/figma/src/color.js'

type Paint = { type: string; visible?: boolean; opacity?: number; color?: { r: number; g: number; b: number; a: number }; gradientStops?: { position: number; color: { r: number; g: number; b: number; a: number } }[] }
type Node = {
  id: string
  name: string
  type: string
  visible?: boolean
  children?: Node[]
  fills?: Paint[]
  strokes?: Paint[]
  cornerRadius?: number
  rectangleCornerRadii?: number[]
  style?: { fontSize?: number; lineHeightPx?: number; fontWeight?: number; letterSpacing?: number }
  effects?: { type: string; visible?: boolean; radius?: number; spread?: number; offset?: { x: number; y: number }; color?: { r: number; g: number; b: number; a: number } }[]
}
type Token = { path: string; tier: string; type: string; value: unknown }

const [dir, tokensFile, idsArg, skipArg] = process.argv.slice(2)
const ids = idsArg.split(',')
const skip = new Set((skipArg ?? '').split(',').filter(Boolean))
const tokens = (JSON.parse(readFileSync(tokensFile, 'utf8')) as { tokens: Token[] }).tokens

function load(id: string): Node {
  const base = join(dir, 'nodes', id.replace(/[:;]/g, '-'))
  let text: string
  try {
    text = readFileSync(`${base}.json`, 'utf8')
  } catch {
    text = gunzipSync(readFileSync(`${base}.json.gz`)).toString('utf8')
  }
  return JSON.parse(text).nodes[id].document
}

const colors = new Map<string, Set<string>>()
const gradients = new Map<string, Set<string>>()
const fonts = new Map<string, Set<string>>()
const radii = new Map<number, Set<string>>()
const shadows = new Map<string, Set<string>>()
const add = <K>(m: Map<K, Set<string>>, k: K, id: string) => {
  if (!m.has(k)) m.set(k, new Set())
  m.get(k)!.add(id)
}

function paintKey(p: Paint): { kind: 'color' | 'gradient'; key: string } | null {
  if (p.visible === false) return null
  if (p.type === 'SOLID' && p.color) {
    const v = colorValue(p.color, p.opacity ?? 1)
    if (v.alpha === 0) return null
    return { kind: 'color', key: colorKey(v) }
  }
  if (p.type.startsWith('GRADIENT_') && p.gradientStops)
    return {
      kind: 'gradient',
      key: p.gradientStops.map((s) => `${colorKey(colorValue(s.color, p.opacity ?? 1))} ${round2(s.position)}`).join(' → '),
    }
  return null
}

function walk(n: Node): void {
  if (n.visible === false || skip.has(n.id)) return
  for (const p of [...(n.fills ?? []), ...(n.strokes ?? [])]) {
    const k = paintKey(p)
    if (k) add(k.kind === 'color' ? colors : gradients, k.key, n.id)
  }
  if (n.cornerRadius) add(radii, round2(n.cornerRadius), n.id)
  for (const r of n.rectangleCornerRadii ?? []) if (r) add(radii, round2(r), n.id)
  if (n.type === 'TEXT' && n.style?.fontSize)
    add(fonts, `${round2(n.style.fontSize)}/${round2(n.style.lineHeightPx ?? 0)}/${n.style.fontWeight ?? 400}`, n.id)
  for (const e of n.effects ?? []) {
    if (e.visible === false || !e.type.includes('SHADOW')) continue
    add(shadows, `${e.type === 'INNER_SHADOW' ? 'inset ' : ''}${round2(e.offset?.x ?? 0)}px ${round2(e.offset?.y ?? 0)}px ${round2(e.radius ?? 0)}px ${round2(e.spread ?? 0)}px ${e.color ? colorKey(colorValue(e.color)) : ''}`, n.id)
  }
  for (const c of n.children ?? []) walk(c)
}
for (const id of ids) walk(load(id))

const sample = (s: Set<string>) => {
  const list = [...s]
  return `${list.slice(0, 3).map((x) => `\`${x}\``).join('、')}${list.length > 3 ? ` 等 ${list.length} 处` : ''}`
}

// 颜色
const colorTokens = tokens
  .filter((t) => t.type === 'color' && typeof t.value === 'string')
  .map((t) => ({ t, c: parseColorToken(t.value as string) }))
  .filter((x) => x.c)
function parseKey(key: string): { hex: string; alpha: number } {
  const [hex, a] = key.split('@')
  return { hex, alpha: a ? Number(a) : 1 }
}
const tierRank = (tier: string) => (tier === 'semantic' ? 0 : tier === 'primitive' ? 1 : tier === 'component' ? 2 : 3)
console.log('## 颜色（可见层的纯色填充与描边）\n')
console.log('| Figma 取值 | 出现的节点 | 最近的已有变量（ΔE2000，透明度差） | 结论 |')
console.log('|---|---|---|---|')
for (const [key, where] of [...colors].sort((a, b) => b[1].size - a[1].size)) {
  const v = parseKey(key)
  const ranked = colorTokens
    .map(({ t, c }) => {
      const hex = toHex(c!.color)
      return { t, dE: deltaEHex(v.hex, hex), dA: Math.abs((c!.color.a ?? 1) - v.alpha) }
    })
    .sort((a, b) => a.dE + a.dA * 100 - (b.dE + b.dA * 100) || tierRank(a.t.tier) - tierRank(b.t.tier))
  const best = ranked[0]
  const sameValue = ranked.filter((r) => r.dE === best.dE && r.dA === best.dA).sort((a, b) => tierRank(a.t.tier) - tierRank(b.t.tier))
  const ok = best.dE < 2 && best.dA <= 0.01
  const names = sameValue.slice(0, 3).map((r) => `\`${r.t.path}\``).join(' / ')
  console.log(`| \`${key}\` | ${sample(where)} | ${names}（${best.dE.toFixed(2)}，${best.dA.toFixed(2)}） | ${ok ? (best.dE === 0 && best.dA === 0 ? '相同，复用' : '可归并（G5），复用并写 ΔE') : '没有可归并的变量，需登记组件值（P3）'} |`)
}

// 渐变
const gradTokens = tokens.filter((t) => t.type === 'gradient' && Array.isArray(t.value))
const gradKey = (stops: { color: string; position: number }[]) =>
  stops.map((s) => `${colorKey(colorValue(parseColorToken(s.color)!.color))} ${round2(s.position)}`).join(' → ')
console.log('\n## 渐变\n')
console.log('| Figma 取值（色标 位置） | 出现的节点 | 相同的已有变量 | 结论 |')
console.log('|---|---|---|---|')
for (const [key, where] of gradients) {
  const same = gradTokens.filter((t) => gradKey(t.value as { color: string; position: number }[]) === key)
  console.log(`| ${key} | ${sample(where)} | ${same.map((t) => `\`${t.path}\``).join(' / ') || '无'} | ${same.length ? '相同，复用（方向另核）' : '需登记组件值（P3）或用切图'} |`)
}

// 文字
const textTokens = tokens.filter((t) => t.type === 'typography')
console.log('\n## 文字（字号/行高/字重）\n')
console.log('| Figma 取值 | 出现的节点 | 相同或可归并的已有文字样式 | 结论 |')
console.log('|---|---|---|---|')
for (const [key, where] of [...fonts].sort((a, b) => b[1].size - a[1].size)) {
  const [size, lh, weight] = key.split('/').map(Number)
  const cands = textTokens
    .map((t) => {
      const v = t.value as { fontSize: string; lineHeight: string; fontWeight: number }
      return { t, s: parseFloat(v.fontSize), lh: parseFloat(v.lineHeight), w: Number(v.fontWeight) }
    })
    .filter((x) => x.s === size && x.w === weight)
    .map((x) => ({ ...x, d: Math.abs(x.lh - lh) }))
    .sort((a, b) => a.d - b.d || tierRank(a.t.tier) - tierRank(b.t.tier))
  const best = cands[0]
  const list = best ? cands.filter((c) => c.d === best.d).slice(0, 3).map((c) => `\`${c.t.path}\``).join(' / ') : '无'
  const verdict = !best ? '没有同字号同字重的样式，需登记组件值（P3）' : best.d === 0 ? '相同，复用' : best.d <= 1 ? `行高差 ${round2(best.d)}px，可归并（G5）` : `行高差 ${round2(best.d)}px，需登记组件值（P3）`
  console.log(`| ${key} | ${sample(where)} | ${list}${best ? `（行高 ${best.lh}）` : ''} | ${verdict} |`)
}

// 圆角
const radiusTokens = tokens.filter((t) => t.path.startsWith('radius.') && typeof t.value === 'string')
console.log('\n## 圆角\n')
console.log('| Figma 取值 | 出现的节点 | 已有变量（差值） | 结论 |')
console.log('|---|---|---|---|')
for (const [r, where] of [...radii].sort((a, b) => a[0] - b[0])) {
  if (r >= 50) {
    console.log(`| ${r} | ${sample(where)} | \`radius.full\` | 全圆角，按 G5 用 \`radius.full\`（exception.radius-full-round） |`)
    continue
  }
  const best = radiusTokens.map((t) => ({ t, d: Math.abs(parseFloat(t.value as string) - r) })).sort((a, b) => a.d - b.d)[0]
  console.log(`| ${r} | ${sample(where)} | \`${best.t.path}\`（${round2(best.d)}） | ${best.d === 0 ? '相同，复用' : best.d <= 1 ? '可归并（G5）' : '需登记组件值（P3）'} |`)
}

// 阴影
const shadowTokens = tokens.filter((t) => t.type === 'shadow')
console.log('\n## 阴影（含内阴影）\n')
console.log('| Figma 取值（x y 模糊 扩展 颜色） | 出现的节点 | 相同的已有阴影变量 |')
console.log('|---|---|---|')
const shadowKey = (v: { color: string; offsetX: string; offsetY: string; blur: string; spread: string; inset?: boolean }) =>
  `${v.inset ? 'inset ' : ''}${round2(parseFloat(v.offsetX))}px ${round2(parseFloat(v.offsetY))}px ${round2(parseFloat(v.blur))}px ${round2(parseFloat(v.spread))}px ${colorKey(colorValue(parseColorToken(v.color)!.color))}`
for (const [key, where] of shadows) {
  const same = shadowTokens.filter((t) => {
    const vals = (Array.isArray(t.value) ? t.value : [t.value]) as Parameters<typeof shadowKey>[0][]
    return vals.length === 1 && shadowKey(vals[0]) === key
  })
  console.log(`| ${key} | ${sample(where)} | ${same.map((t) => `\`${t.path}\``).join(' / ') || '无，需登记组件值（P3）'} |`)
}
