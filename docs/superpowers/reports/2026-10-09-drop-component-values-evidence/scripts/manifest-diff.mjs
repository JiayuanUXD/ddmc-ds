// 比较两份 dist-manifest 每个组件/楼层的 tokens 列表差异
import { readFileSync } from 'node:fs'
const [a, b] = process.argv.slice(2)
for (const f of ['components.json', 'blocks.json', 'pages.json']) {
  const A = JSON.parse(readFileSync(`${a}/${f}`, 'utf8')); const B = JSON.parse(readFileSync(`${b}/${f}`, 'utf8'))
  const key = (e) => e.name ?? e.id
  const mapA = new Map(A.map((e) => [key(e), new Set(e.tokens.map((t) => t.path))]))
  for (const e of B) {
    const before = mapA.get(key(e)) ?? new Set(); const after = new Set(e.tokens.map((t) => t.path))
    const added = [...after].filter((p) => !before.has(p)); const removed = [...before].filter((p) => !after.has(p))
    if (added.length || removed.length) console.log(`${f} ${key(e)}: +[${added.join(', ')}] -[${removed.join(', ')}]`)
  }
}
