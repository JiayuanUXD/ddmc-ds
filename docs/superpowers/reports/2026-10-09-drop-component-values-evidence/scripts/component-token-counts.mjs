// 组件值统计：tier: component 的条数、分组数、没有同名契约的分组、不在任何组件/楼层使用清单里的条目。
// 用法（工作树根）：node <本文件> [dist-manifest 目录，默认 dist-manifest]
// 读 packages/tokens/dist/tokens.json 与 dist-manifest/{components,blocks}.json（先跑 pnpm manifest）。
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const manifestDir = process.argv[2] ?? 'dist-manifest'
const tokens = JSON.parse(readFileSync('packages/tokens/dist/tokens.json', 'utf8')).tokens
const comp = tokens.filter((t) => t.tier === 'component')
const groups = [...new Set(comp.map((t) => t.path.split('.')[0]))].sort()
const pascal = (k) => k.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('')
const entries = ['components.json', 'blocks.json'].flatMap((f) => JSON.parse(readFileSync(join(manifestDir, f), 'utf8')))
const names = new Set(entries.map((e) => e.name))
const used = new Set(entries.flatMap((e) => e.tokens.map((t) => t.path)))
const tiers = {}
for (const t of tokens) tiers[t.tier] = (tiers[t.tier] ?? 0) + 1
console.log(`设计变量总数 ${tokens.length}；按层级 ${JSON.stringify(tiers)}`)
console.log(`组件值 ${comp.length} 条、${groups.length} 组；其中已弃用 ${comp.filter((t) => t.deprecated).length} 条`)
console.log(`component/*.json 文件 ${readdirSync('packages/tokens/src/component').filter((f) => f.endsWith('.json')).length} 个`)
const orphanGroups = groups.filter((g) => !names.has(pascal(g)))
console.log(`没有同名契约的分组 ${orphanGroups.length} 个：${orphanGroups.join('、')}`)
const unused = comp.filter((t) => !used.has(t.path)).map((t) => t.path)
console.log(`不在任何组件/楼层使用清单（components.json、blocks.json 的 tokens）里的组件值 ${unused.length} 条：`)
for (const p of unused) console.log(`  ${p}`)
