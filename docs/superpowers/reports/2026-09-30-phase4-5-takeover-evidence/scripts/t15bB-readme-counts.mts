// 接手整修 B 第 2 项：核对根 README「文档站」一节「栏目」段里的数字（组件详情页数、页面数、指南篇数）。
// 数法与文档站一致：
// - 组件详情页：apps/docs/scripts/contracts-node.ts 的 loadNodeContracts()——ui、biz、blocks 三个包 node 安全入口的 `contracts`
//   数组合并（文档站导航索引、/components/:name 详情页都来自它）；骨架与楼层同在 blocks 的 contracts 里，按 templateContracts 区分。
// - 页面：content/pages/ 下含 page.json 的直接子目录（与 check:pages、文档站页面导航一致）。
// - 指南：docs/guides/ 下的 .md/.mdx（apps/docs/scripts/guides-source.ts 的规则，文件集合必须等于 GUIDE_ORDER）。
// 用法（仓库根目录）：pnpm --filter @ddmc-ds/docs exec tsx ../../docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t15bB-readme-counts.mts
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadNodeContracts } from '../../../../../apps/docs/scripts/contracts-node.ts'
import { GUIDE_ORDER } from '../../../../../apps/docs/src/data/guides-order.ts'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { all, templateKeyByName } = await loadNodeContracts()
const by = (layer: string) => all.filter((c) => c.layer === layer)
const blocks = by('block').filter((c) => !templateKeyByName.has(c.name))
const templates = by('block').filter((c) => templateKeyByName.has(c.name))
console.log(`组件详情页（契约总数）：${all.length}`)
console.log(`  基础组件 ui：${by('ui').length}`)
console.log(`  业务组件 biz：${by('biz').length}`)
console.log(`  楼层：${blocks.length}`)
console.log(`  骨架：${templates.length}（${templates.map((c) => c.name).join('、')}）`)
console.log(`  名字不重复：${new Set(all.map((c) => c.name)).size === all.length}`)
const pagesDir = join(REPO_ROOT, 'content/pages')
const pages = readdirSync(pagesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(pagesDir, d.name, 'page.json'))).map((d) => d.name).sort()
console.log(`页面：${pages.length}（${pages.join('、')}）`)
const guides = readdirSync(join(REPO_ROOT, 'docs/guides')).filter((f) => /\.mdx?$/.test(f)).sort()
console.log(`指南：${guides.length}（${guides.join('、')}；GUIDE_ORDER ${GUIDE_ORDER.length} 篇）`)
