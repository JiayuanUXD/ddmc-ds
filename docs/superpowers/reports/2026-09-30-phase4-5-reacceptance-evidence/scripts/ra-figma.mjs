// Read-only Figma provenance check. Token comes ONLY from process.env.FIGMA_TOKEN (never printed/written).
// Sends the token only to https://api.figma.com.
import { writeFileSync } from 'node:fs'
const token = process.env.FIGMA_TOKEN
if (!token) { console.log('NO TOKEN'); process.exit(0) }
const FILE = 'AJikPirZmrpaP59L6Gqhnn'
const ids = ['25720:188895', '25708:175995', '10204:25180', '4470:134365', '4299:128902']
const url = `https://api.figma.com/v1/files/${FILE}/nodes?ids=${encodeURIComponent(ids.join(','))}`
const res = await fetch(url, { headers: { 'X-Figma-Token': token } })
console.log('HTTP', res.status)
if (!res.ok) { console.log((await res.text()).slice(0, 200).replaceAll(token, '***')); process.exit(0) }
const data = await res.json()
const hex = (c, o = 1) => c ? '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase() + (((c.a ?? 1) * o) < 1 ? `@${+((c.a ?? 1) * o).toFixed(2)}` : '') : ''
const paint = (ps) => (ps ?? []).filter((p) => p.visible !== false).map((p) => p.type === 'SOLID' ? hex(p.color, p.opacity ?? 1) : p.type === 'IMAGE' ? 'IMAGE' : `${p.type}(${(p.gradientStops ?? []).map((s) => hex(s.color)).join('→')})`).join(',')
const lines = []
function walk(n, depth, path) {
  const bb = n.absoluteBoundingBox
  const desc = [
    `${'  '.repeat(depth)}${n.type} "${n.name}" (${n.id})`,
    bb ? `${Math.round(bb.width * 100) / 100}x${Math.round(bb.height * 100) / 100}` : '',
    n.cornerRadius != null ? `r=${n.cornerRadius}` : '',
    n.rectangleCornerRadii ? `radii=${n.rectangleCornerRadii.join('/')}` : '',
    n.fills?.length ? `fill=${paint(n.fills)}` : '',
    n.strokes?.length ? `stroke=${paint(n.strokes)} sw=${n.strokeWeight}` : '',
    n.paddingLeft != null ? `pad=${n.paddingTop}/${n.paddingRight}/${n.paddingBottom}/${n.paddingLeft}` : '',
    n.itemSpacing != null ? `gap=${n.itemSpacing}` : '',
    n.style ? `font=${n.style.fontSize}/${n.style.lineHeightPx}/${n.style.fontWeight}` : '',
    n.characters ? `"${n.characters.slice(0, 30).replace(/\n/g, ' ')}"` : '',
    n.componentId ? `comp=${n.componentId}` : '',
  ].filter(Boolean).join(' ')
  lines.push(desc)
  if (depth < 9) for (const c of n.children ?? []) walk(c, depth + 1, path + '/' + n.name)
}
for (const id of ids) {
  const node = data.nodes?.[id]?.document
  lines.push(`\n######## ${id}: ${node ? node.name : 'NOT FOUND'}`)
  if (node) walk(node, 0, '')
}
const OUT = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad/ra-logs/figma-nodes.txt'
writeFileSync(OUT, lines.join('\n') + '\n')
console.log('lines', lines.length)
