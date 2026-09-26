import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadPending } from '@ddmc-ds/governance'
import { afterEach, describe, expect, it } from 'vitest'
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

// ─── 旧仓库源码（ddds）来源：census/proxy/config.json 指向的目录不存在时的降级行为，以及两个来源都存在时的合并 ───

function setupDddsConfig(root: string, dddsRoot: string): void {
  const dir = join(root, 'census', 'proxy')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ dddsRoot, include: ['src/components'] }))
}

/** 与 FILE_A/FILE_B 里 1:10 节点相同的颜色（#FF3133），用来验证两个来源的取值按同一个键合并计数 */
function setupDddsSourceDir(root: string): string {
  const dddsRoot = join(root, 'ddds-copy')
  const compDir = join(dddsRoot, 'src', 'components', '测试按钮')
  mkdirSync(compDir, { recursive: true })
  writeFileSync(join(compDir, '测试按钮.tsx'), 'export const x = <div className="bg-[#FF3133] p-[12px]" />\n')
  return dddsRoot
}

describe('runProxyCensus — 旧仓库源码来源', () => {
  it('config.json 指向的 ddds 目录不存在时打印中文提示并跳过，只用设计上下文，不报错', async () => {
    const root = mkTmp('proxy-ddds-missing-')
    setupProxyDir(root)
    setupDddsConfig(root, join(root, '不存在的旧仓库'))
    const logs: string[] = []

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: (m) => logs.push(m) })

    expect(outcome.result.sources).toHaveLength(1)
    expect(outcome.result.sources[0]).toMatchObject({ label: '设计上下文', role: 'proxy' })
    expect(logs.some((m) => m.includes('找不到旧仓库源码目录') && m.includes('旧仓库源码'))).toBe(true)
  })

  it('没有 census/proxy/config.json 时同样降级为只用设计上下文，不报错', async () => {
    const root = mkTmp('proxy-ddds-noconfig-')
    setupProxyDir(root)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.result.sources).toHaveLength(1)
    expect(outcome.result.sources[0].label).toBe('设计上下文')
  })

  it('ddds 目录存在时，来源列出两个（均标 role: proxy），取值按同一个键与设计上下文合并计数', async () => {
    const root = mkTmp('proxy-ddds-present-')
    setupProxyDir(root)
    const dddsRoot = setupDddsSourceDir(root)
    setupDddsConfig(root, dddsRoot)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.result.sources.map((s) => s.label).sort()).toEqual(['旧仓库源码', '设计上下文'])
    expect(outcome.result.sources.every((s) => s.role === 'proxy')).toBe(true)

    const sourcesJson = JSON.parse(readFileSync(join(outcome.outDir, 'sources.json'), 'utf8')) as { sources: { label: string; role: string }[] }
    expect(sourcesJson.sources.map((s) => s.label).sort()).toEqual(['旧仓库源码', '设计上下文'])
    expect(sourcesJson.sources.every((s) => s.role === 'proxy')).toBe(true)

    // dc 的 1:10 节点与 ddds 的「测试按钮」都用了 #FF3133：dc 去重后计 1 次，ddds 计 1 次，合并后应为 2
    const color = outcome.result.values.find((v) => v.group === 'color' && v.key === '#FF3133')
    expect(color?.count).toBe(2)
  })

  // final-fix-B3（I5）：_draft 楼层与 iOS mockup 组件不是产品 UI，config.json 的 exclude 字段应该
  // 让它们整体跳出普查——即使它们的目录本身落在 include 范围内
  it('config.json 的 exclude 排除 _draft 楼层与 iOS mockup 组件，其中的取值不计入普查', async () => {
    const root = mkTmp('proxy-ddds-exclude-')
    setupProxyDir(root)
    const dddsRoot = join(root, 'ddds-copy')
    mkdirSync(join(dddsRoot, 'src', 'blocks', '_draft', '紧凑搜索栏'), { recursive: true })
    writeFileSync(join(dddsRoot, 'src', 'blocks', '_draft', '紧凑搜索栏', 'index.tsx'), 'export const x = <div className="bg-[#123456]" />\n')
    mkdirSync(join(dddsRoot, 'src', 'components', '状态栏'), { recursive: true })
    writeFileSync(join(dddsRoot, 'src', 'components', '状态栏', '状态栏.tsx'), 'export const y = <div className="bg-[#654321]" />\n')
    mkdirSync(join(dddsRoot, 'src', 'components', '测试按钮'), { recursive: true })
    writeFileSync(join(dddsRoot, 'src', 'components', '测试按钮', '测试按钮.tsx'), 'export const z = <div className="bg-[#FF3133]" />\n')
    mkdirSync(join(root, 'census', 'proxy'), { recursive: true })
    writeFileSync(
      join(root, 'census', 'proxy', 'config.json'),
      JSON.stringify({
        dddsRoot,
        include: ['src/components', 'src/blocks'],
        exclude: ['src/blocks/_draft', 'src/components/状态栏', 'src/components/HomeIndicator', 'src/components/键盘'],
      }),
    )

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.result.values.find((v) => v.group === 'color' && v.key === '#123456')).toBeUndefined()
    expect(outcome.result.values.find((v) => v.group === 'color' && v.key === '#654321')).toBeUndefined()
    expect(outcome.result.values.find((v) => v.group === 'color' && v.key === '#FF3133')).toBeDefined()
  })

  // final-fix-D（D5，C3 遗留）：ddds 源码里因模板字符串插值而无法解析的渐变（如
  // `linear-gradient(90deg, ${A}, ${B})`）此前只打日志、从不落地到任何文件——sources.json 现在
  // 应该把它们按（分组、原因）聚合记下来，供 coverage.ts 计入覆盖率分母。
  it('ddds 源码里因插值无法解析的渐变：不进入 values.json，但按原因聚合记进 sources.json 的 skipped 字段', async () => {
    const root = mkTmp('proxy-ddds-skip-')
    setupProxyDir(root)
    const dddsRoot = join(root, 'ddds-copy')
    const compDir = join(dddsRoot, 'src', 'components', '标题前标签')
    mkdirSync(compDir, { recursive: true })
    writeFileSync(
      join(compDir, '标题前标签.tsx'),
      "export const NEW = { background: `linear-gradient(90deg, ${NEW_FROM}, ${NEW_TO})` }\n" +
        "export const HOT = { background: `linear-gradient(90deg, ${HOT_FROM}, ${HOT_TO})` }\n",
    )
    setupDddsConfig(root, dddsRoot)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    expect(outcome.result.values.find((v) => v.group === 'gradient')).toBeUndefined()

    const sourcesJson = JSON.parse(readFileSync(join(outcome.outDir, 'sources.json'), 'utf8')) as {
      skipped?: { group: string; reason: string; count: number; samples: unknown[] }[]
    }
    expect(sourcesJson.skipped).toEqual([
      {
        group: 'gradient',
        reason: '渐变写法无法解析',
        count: 2,
        samples: expect.arrayContaining([expect.objectContaining({ nodeId: expect.stringContaining('标题前标签.tsx') })]),
      },
    ])
  })

  it('没有任何跳过项时，sources.json 不带 skipped 字段（空数组与字段缺失同义，不占文件体积）', async () => {
    const root = mkTmp('proxy-ddds-noskip-')
    setupProxyDir(root)
    const dddsRoot = setupDddsSourceDir(root)
    setupDddsConfig(root, dddsRoot)

    const outcome = await runProxyCensus({ root, date: '2026-09-26', rules, structure: { minOccurrences: 2, minNodes: 2 }, log: () => {} })

    const sourcesJson = JSON.parse(readFileSync(join(outcome.outDir, 'sources.json'), 'utf8')) as Record<string, unknown>
    expect(sourcesJson.skipped).toBeUndefined()
  })
})
