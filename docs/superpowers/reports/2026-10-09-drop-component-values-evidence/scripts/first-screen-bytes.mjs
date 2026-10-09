// 首屏字节：apps/docs/dist/index.html 的入口脚本 + modulepreload 的 JS（与 apps/docs/test/build-lazy.test.ts 同一算法），逐个文件列出。
// 用法（工作树根，先 pnpm docs:build）：node <本文件>
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const dist = 'apps/docs/dist'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const files = new Set()
for (const m of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) files.add(m[1])
for (const m of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) files.add(m[1])
let total = 0
for (const f of files) {
  const size = statSync(join(dist, f.replace(/^\//, ''))).size
  total += size
  console.log(`${size}\t${f}`)
}
console.log(`合计 ${total} 字节（${files.size} 个文件）`)
