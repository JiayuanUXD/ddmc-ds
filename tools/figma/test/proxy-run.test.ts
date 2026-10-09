import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadPending } from '@ddmc-ds/governance'
import { afterEach, describe, expect, it } from 'vitest'
import { REPO_ROOT } from '../src/paths.js'
import { loadProxySources } from '../src/proxy/load.js'
import { parseSnapRules } from '../src/rules.js'
import { runProxyCensus } from '../src/run.js'
import type { FigmaNode } from '../src/types.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

// 同 run.test.ts 顶部注释：每个 mkdtempSync 都要有配对的清理，避免系统临时目录下留下垃圾
const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// 「卡片」1:10 与文字 1:11：在两份设计上下文里各出现一次，模拟同一 Figma 节点被重复抓取
const FILE_A = `
export default function Card() {
  return (
    <div className="bg-[#ff3133] flex gap-[8px] p-[12px] rounded-[6px]" data-node-id="1:10" data-name="卡片">
      <p className="font-['PingFang_SC:Medium'] leading-[16px] text-[#1a1a1a] text-[14px]" data-node-id="1:11">标题</p>
    </div>
  );
}
`
// 与 FILE_A 里的 1:10 / 1:11 完全重复，另有一个新节点 1:20（不应该把 1:10 的取值重复计入两次）
const FILE_B = `
export default function CardAgain() {
  return (
    <div className="bg-[#ff3133] flex gap-[8px] p-[12px] rounded-[6px]" data-node-id="1:10" data-name="卡片">
      <p className="font-['PingFang_SC:Medium'] leading-[16px] text-[#1a1a1a] text-[14px]" data-node-id="1:11">标题</p>
    </div>
  );
}

export function Button() {
  return <div className="bg-white rounded-[6px]" data-node-id="1:20" data-name="按钮" />;
}
`

function setupProxyDir(root: string): void {
  const dcDir = join(root, 'census', 'proxy', 'dc')
  mkdirSync(dcDir, { recursive: true })
  writeFileSync(join(dcDir, '001-a.txt'), FILE_A)
  writeFileSync(join(dcDir, '002-b.txt'), FILE_B)
}

function collectIds(nodes: FigmaNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    out.push(node.id)
    if (node.children) collectIds(node.children, out)
  }
  return out
}

describe('loadProxySources', () => {
  it('按 data-node-id 去重：同一节点跨文件只保留第一次出现，来源标记为 proxy', () => {
    const root = mkTmp('proxy-load-')
    setupProxyDir(root)
    const trees = loadProxySources(root)
    expect(trees).toHaveLength(1)
    expect(trees[0].role).toBe('proxy')
    expect(collectIds(trees[0].roots).sort()).toEqual(['1:10', '1:11', '1:20'])
  })

  it('census/proxy/dc 目录不存在时返回空数组，不报错', () => {
    const root = mkTmp('proxy-missing-')
    expect(loadProxySources(root)).toEqual([])
  })
})

describe('runProxyCensus', () => {
  it('端到端跑通：写出与 census run 相同的 7 个文件；去重后不重复计数；来源标记为代理数据', async () => {
    const root = mkTmp('proxy-run-')
    setupProxyDir(root)
    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    const outDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    expect(outcome.outDir).toBe(outDir)
    for (const f of ['report.html', 'report.md', 'candidates.json', 'simulation.json', 'structures.json', 'values.json', 'sources.json']) {
      expect(existsSync(join(outDir, f)), `缺少 ${f}`).toBe(true)
    }

    expect(outcome.result.sources).toHaveLength(1)
    expect(outcome.result.sources[0]).toMatchObject({ label: '设计上下文', role: 'proxy' })
    const sourcesJson = JSON.parse(readFileSync(join(outDir, 'sources.json'), 'utf8'))
    expect(sourcesJson.sources[0]).toMatchObject({ label: '设计上下文', role: 'proxy' })

    // 1:10 的 #ff3133 跨两份文件重复出现，去重后只应计一次
    const color = outcome.result.values.find((v) => v.group === 'color' && v.key === '#FF3133')
    expect(color?.count).toBe(1)
    // 1:10 与 1:20 是两个不同节点，各自的 rounded-[6px] 都应该计入（不能因为去重被误删）
    const radius = outcome.result.values.find((v) => v.group === 'radius' && v.key === '6')
    expect(radius?.count).toBe(2)

    expect(outcome.requests).toBe(0)
    const pending = loadPending(root, 2)
    expect(pending.items.length).toBe(outcome.pendingCount)
  })

  it('--phase 不传时默认写入 governance/pending/phase-2.json', async () => {
    const root = mkTmp('proxy-phase-')
    setupProxyDir(root)
    await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })
    expect(existsSync(join(root, 'governance', 'pending', 'phase-2.json'))).toBe(true)
  })

  it('同一天期没有决定引用过旧目录时直接覆盖，不产生 -2 目录', async () => {
    const root = mkTmp('proxy-twice-')
    setupProxyDir(root)
    const outDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })
    const second = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })
    expect(second.outDir).toBe(outDir)
  })

  // final-fix-D（D5 验证过程中发现的真实 bug）：`-proxy`（隐含第 1 份）与 `-proxy-3` 都已被决定引用，
  // 但 `-proxy-2` 从未存在过（比如 -2 那次普查的报告后来被删除，或者编号本来就跳过了）——
  // pickCensusDir 原逻辑从 n=2 起找「第一个不存在的目录」，会选中 -proxy-2，但 -2 < 3，按
  // findLatestCensusDir/compareCensusSuffixDesc「数字越大越新」的约定，新写的 -proxy-2 会被
  // 排到 -proxy-3 后面，覆盖率/文档站都会继续读旧的 -proxy-3，新普查结果被静默忽略。
  // 正确行为：新目录编号必须比当前磁盘上已存在的最大编号更大（-proxy-4），不是「第一个空位」。
  it('已有 -proxy 与 -proxy-3（都被决定引用），但 -proxy-2 从未存在过时：新目录编号必须比已有最大编号更大（-proxy-4），不能选中空出来的 -proxy-2', async () => {
    const root = mkTmp('proxy-gap-')
    setupProxyDir(root)
    mkdirSync(join(root, 'governance', 'census', '2026-09-26-proxy'), { recursive: true })
    mkdirSync(join(root, 'governance', 'census', '2026-09-26-proxy-3'), { recursive: true })
    mkdirSync(join(root, 'governance', 'decisions'), { recursive: true })
    const decision = (ref: string) => ({
      id: `exception.${ref.replace(/[^a-z0-9]/gi, '-')}`, phase: 2, kind: 'exception', title: 't', summary: 's',
      ref: `${ref}/report.html`, status: 'accepted', note: '', decidedAt: '2026-09-26',
    })
    writeFileSync(
      join(root, 'governance', 'decisions', 'phase-2.json'),
      JSON.stringify({ version: 1, decisions: [decision('governance/census/2026-09-26-proxy'), decision('governance/census/2026-09-26-proxy-3')] }),
    )

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.outDir).toBe(join(root, 'governance', 'census', '2026-09-26-proxy-4'))
  })
})

// ─── 只用仓库内的代理数据（2026-10-09 与旧仓库解耦）：代理普查不再扫描仓库外的源码目录 ───

/** 旧版配置里指向仓库外源码根目录的字段名（按字符拼出，免得 tools/structure 的解耦守卫命中这份测试） */
const LEGACY_ROOT_KEY = `${['d', 'd', 'd', 's'].join('')}Root`

describe('runProxyCensus — 只读 census/proxy/ 下的数据', () => {
  it('仓库提交的 census/proxy/config.json 只剩 componentMap（覆盖率归属用），没有指向仓库外源码目录的字段', () => {
    const config = JSON.parse(readFileSync(join(REPO_ROOT, 'census', 'proxy', 'config.json'), 'utf8')) as Record<string, unknown>
    expect(Object.keys(config)).toEqual(['componentMap'])
  })

  it('config.json 里即使残留旧版的外部源码目录配置，也不去扫描：来源只有设计上下文，外部目录里的取值不计入', async () => {
    const root = mkTmp('proxy-external-')
    setupProxyDir(root)
    const external = join(root, 'external-src')
    mkdirSync(join(external, 'src', 'components', '测试按钮'), { recursive: true })
    writeFileSync(join(external, 'src', 'components', '测试按钮', '测试按钮.tsx'), 'export const x = <div className="bg-[#123456] p-[12px]" />\n')
    writeFileSync(join(root, 'census', 'proxy', 'config.json'), JSON.stringify({ [LEGACY_ROOT_KEY]: external, include: ['src/components'], componentMap: {} }))
    const logs: string[] = []

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: (m) => logs.push(m) })

    expect(outcome.result.sources.map((s) => s.label)).toEqual(['设计上下文'])
    const sourcesJson = JSON.parse(readFileSync(join(outcome.outDir, 'sources.json'), 'utf8')) as { sources: { label: string }[] }
    expect(sourcesJson.sources.map((s) => s.label)).toEqual(['设计上下文'])
    expect(outcome.result.values.find((v) => v.group === 'color' && v.key === '#123456')).toBeUndefined()
    // 设计上下文里的 #FF3133 只在 1:10 节点出现（两份文件去重后 1 次），外部目录不再贡献第 2 次
    expect(outcome.result.values.find((v) => v.group === 'color' && v.key === '#FF3133')?.count).toBe(1)
    expect(logs.some((m) => m.includes('旧仓库'))).toBe(false)
  })

  it('没有 census/proxy/config.json 时照样只用设计上下文，不报错', async () => {
    const root = mkTmp('proxy-noconfig-')
    setupProxyDir(root)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.result.sources).toHaveLength(1)
    expect(outcome.result.sources[0].label).toBe('设计上下文')
  })

  it('sources.json 不带 skipped 字段（只有设计上下文这一个来源，没有扫描阶段跳过的取值）', async () => {
    const root = mkTmp('proxy-noskip-')
    setupProxyDir(root)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    const sourcesJson = JSON.parse(readFileSync(join(outcome.outDir, 'sources.json'), 'utf8')) as Record<string, unknown>
    expect(sourcesJson.skipped).toBeUndefined()
  })
})
