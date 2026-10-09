// 构建产物实测：首屏入口 JS 字节（与 apps/docs/test/build-lazy.test.ts 同一算法：index.html 的入口 script 加 modulepreload）、
// 总览页按需 chunk、产物里的图片（PNG）个数与总字节、样式表字节。
// 用法（先 pnpm docs:build）：node measure-dist.mjs <输出 JSON 路径>
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

// 仓库根按本文件的位置解析（docs/superpowers/reports/<证据目录>/scripts/ 往上五级），不写死工作树路径
const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const DIST = join(REPO_ROOT, 'apps/docs/dist')
const ASSETS = join(DIST, 'assets')
const [out] = process.argv.slice(2)

const html = readFileSync(join(DIST, 'index.html'), 'utf8')
const entry = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]))]
const entryBytes = entry.reduce((sum, href) => sum + statSync(join(DIST, href.slice(1))).size, 0)
const files = readdirSync(ASSETS)
const overview = files.filter((f) => /^ComponentsOverview-.+\.js$/.test(f)).map((f) => {
  const buf = readFileSync(join(ASSETS, f))
  return { file: f, bytes: buf.length, gzip: gzipSync(buf).length }
})
const pngs = files.filter((f) => f.endsWith('.png'))
const css = files.filter((f) => f.endsWith('.css')).map((f) => ({ file: f, bytes: statSync(join(ASSETS, f)).size }))
const result = {
  entryScripts: entry,
  entryBytes,
  overviewChunks: overview,
  pngCount: pngs.length,
  pngBytes: pngs.reduce((sum, f) => sum + statSync(join(ASSETS, f)).size, 0),
  baselinePngCount: pngs.filter((f) => /-chromium-darwin-/.test(f)).length,
  css,
}
writeFileSync(out, JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
