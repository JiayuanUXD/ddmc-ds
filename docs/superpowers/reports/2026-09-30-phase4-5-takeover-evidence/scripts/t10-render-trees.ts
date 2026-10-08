/**
 * T10：不联网，用 tools/figma 的 renderTree 从 t10-figma/nodes/*.json(.gz) 重新生成 trees/*.txt
 * （renderTree 改进后不必重新请求 Figma）。运行：pnpm --filter @ddmc-ds/figma-tools exec tsx <本文件绝对路径> <t10-figma 目录>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { renderTree } from '../../../../../tools/figma/src/pull-nodes.js'

const dir = process.argv[2]
let count = 0
for (const name of readdirSync(join(dir, 'nodes'))) {
  const buf = readFileSync(join(dir, 'nodes', name))
  const data = JSON.parse((name.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8'))
  for (const entry of Object.values(data.nodes) as { document: Parameters<typeof renderTree>[0] }[]) {
    writeFileSync(join(dir, 'trees', name.replace(/\.json(\.gz)?$/, '.txt')), renderTree(entry.document))
    count++
  }
}
console.log(`重新生成 ${count} 份可读树`)
