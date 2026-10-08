// 接手 T3：模拟 Q5 的推荐做法 A——`pnpm governance resolve exception.insufficient-attribution-evidence --phase 2
// --status modified`——对覆盖率的影响。只在内存里计算，不写任何文件（不调用 runCoverage，不改治理 JSON）：
// 用与 `pnpm tokens:coverage` 相同的函数（buildCoverageReport、acceptedExceptionKeysFrom）算两遍，
// 一遍用仓库里现有的全部决定，一遍在末尾追加一条假设的 modified 决定。
//
// 用法（在仓库根目录）：pnpm --filter @ddmc-ds/figma-tools exec tsx <本脚本的绝对路径> <仓库根目录的绝对路径>
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.argv[2]
if (!ROOT) {
  console.error('用法：tsx t03-q5-coverage-sim.mts <仓库根目录的绝对路径>')
  process.exit(2)
}
const cov = await import(join(ROOT, 'tools/figma/src/coverage.ts'))
const gov = await import(join(ROOT, 'tools/governance/src/pending.ts'))
const man = await import(join(ROOT, 'packages/tokens/src/manifest.ts'))
const rulesMod = await import(join(ROOT, 'tools/figma/src/rules.ts'))

const censusName = cov.findLatestCensusDir(join(ROOT, 'governance/census'))
const censusDir = join(ROOT, 'governance/census', censusName)
const values = JSON.parse(readFileSync(join(censusDir, 'values.json'), 'utf8'))
const sources = existsSync(join(censusDir, 'sources.json')) ? JSON.parse(readFileSync(join(censusDir, 'sources.json'), 'utf8')) : {}
const manifest = man.loadTokenManifest(join(ROOT, 'packages/tokens/dist/tokens.json'))
const figmaComposite = cov.loadFigmaComposite(join(ROOT, 'packages/tokens/dist/figma/composite.json'))
const componentMap = cov.loadComponentMap(ROOT)
const rules = rulesMod.loadSnapRules(join(ROOT, 'tools/figma/snap-rules.json'))
const all = [0, 1, 2, 3, 4, 5].flatMap((p: number) => gov.loadDecisions(ROOT, p).decisions)

function report(decisions: unknown[]) {
  const exceptionKeys = cov.acceptedExceptionKeysFrom(decisions)
  return cov.buildCoverageReport({ census: censusName, values, manifest, figmaComposite, exceptionKeys, rules, componentMap, skipped: sources.skipped })
}
const ID = 'exception.insufficient-attribution-evidence'
const latest = gov.latestDecisionsById(all).get(ID)
console.log(`普查目录：${censusName}`)
console.log(`${ID} 当前最新决定：status=${latest.status}，decidedBy=${latest.decidedBy}，values=${JSON.stringify(latest.values)}`)
const now = report(all)
const after = report([...all, { ...latest, status: 'modified', note: '（模拟，不入库）', decidedAt: '2026-09-30', decidedBy: 'Claude Code（设计负责人授权）' }])
const fmt = (r: any) =>
  `总体 ${(r.total.ratio * 100).toFixed(1)}%（${r.total.covered}/${r.total.occurrences}）；例外层 ${r.byTier.exception}；` +
  `color ${r.byCategory.color.covered}/${r.byCategory.color.occurrences}；gradient ${r.byCategory.gradient.covered}/${r.byCategory.gradient.occurrences}`
console.log(`现状（最新决定 accepted）：${fmt(now)}`)
console.log(`模拟 Q5-A（最新决定改为 modified）：${fmt(after)}`)
for (const v of latest.values) {
  const a = now.values.find((x: any) => x.group === v.group && x.key === v.key)
  const b = after.values.find((x: any) => x.group === v.group && x.key === v.key)
  console.log(`  ${v.group} ${v.key}：现状 ${a?.status}${a?.token ? `（${a.token}）` : ''} → 模拟 ${b?.status}${b?.token ? `（${b.token}）` : ''}`)
}
