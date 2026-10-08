// 接手 T9：为 content/assets 下每件图片找 ddds 出处与渲染位置的候选（只读 ~/App/ddds），输出 JSON 供人工逐条核对后写进 content/assets/PROVENANCE.json。
// 用法：node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t09-provenance-candidates.mjs > 候选.json（在仓库根目录运行）
// 规则：按 MD5 在 ddds 的 src/ 与 mocks/ 里找逐字节相同的文件（source 取第一个非 _archive 的）；
// src/ 下的文件找「import X from '…/文件名'」，再找 X 第一次被用到的行（{X}、: X、X,）作为 renderedAt；
// mocks/ 下的文件找 mocks/*.json 里引用它的行。找不到渲染行就写 null，留给人工判断。
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, relative, sep } from 'node:path'

const DDDS = join(homedir(), 'App/ddds')
const ASSETS = 'content/assets'
const IMAGE = /\.(png|jpe?g|svg|webp)$/i

function walk(dir, filter) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full, filter))
    else if (filter(full)) out.push(full)
  }
  return out
}
const md5 = (file) => createHash('md5').update(readFileSync(file)).digest('hex')
const posix = (p) => p.split(sep).join('/')

const dddsImages = [...walk(join(DDDS, 'src'), (f) => IMAGE.test(f)), ...walk(join(DDDS, 'mocks'), (f) => IMAGE.test(f))]
const byHash = new Map()
for (const f of dddsImages) {
  const h = md5(f)
  if (!byHash.has(h)) byHash.set(h, [])
  byHash.get(h).push(posix(relative(DDDS, f)))
}
const codeFiles = walk(join(DDDS, 'src'), (f) => /\.(tsx?|json)$/.test(f) && !f.includes('__tests__'))
const mockFiles = walk(join(DDDS, 'mocks'), (f) => f.endsWith('.json'))

function renderedAt(source) {
  if (source.startsWith('mocks/')) {
    for (const f of mockFiles) {
      const lines = readFileSync(f, 'utf8').split('\n')
      const i = lines.findIndex((l) => l.includes(source))
      if (i >= 0) return `${posix(relative(DDDS, f))}:${i + 1}`
    }
    return null
  }
  const base = source.split('/').pop()
  for (const f of codeFiles) {
    const lines = readFileSync(f, 'utf8').split('\n')
    const imp = lines.findIndex((l) => /^import\s+\S+\s+from\s+['"].*['"]/.test(l) && l.includes(`/${base}'`))
    if (imp < 0) continue
    const name = lines[imp].match(/^import\s+(\S+)\s+from/)[1]
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const use = lines.findIndex((l, i) => i !== imp && new RegExp(`[{:\\s,(]${esc}[}\\s,)]`).test(l))
    return use >= 0 ? `${posix(relative(DDDS, f))}:${use + 1}` : `${posix(relative(DDDS, f))}:${imp + 1}（只导入）`
  }
  return null
}

const out = {}
for (const f of walk(ASSETS, (x) => IMAGE.test(x)).sort()) {
  const key = posix(relative(ASSETS, f))
  const matches = byHash.get(md5(f)) ?? []
  const source = matches.find((m) => !m.includes('/_archive/')) ?? matches[0] ?? null
  out[key] = { matches, source, renderedAt: source ? renderedAt(source) : null }
}
console.log(JSON.stringify(out, null, 2))
