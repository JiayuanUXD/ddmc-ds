// 阶段 2 任务 7 修复轮 1（重要项 2）：`pickLatestCensusDirName` 是浏览器端挑选最新普查目录的核心
// 逻辑（没有 node:fs，靠 import.meta.glob 匹配到的文件路径当目录清单），排序规则必须与
// tools/figma/src/coverage.ts 的 `findLatestCensusDir`（CLI 版本，读真实目录）保持一致——那边已经
// 有一组针对"不同日期""同日期 REST 优先于代理""同日期两个代理目录取字典序更大的"的单元测试
// （tools/figma/test/coverage.test.ts 的 `describe('findLatestCensusDir')`），这里对浏览器版本
// 镜像同样的场景，用 glob key 的形状（"../../../../governance/census/<目录名>/coverage.json"）
// 而不是裸目录名调用，覆盖真实调用路径（内部还要经过 censusDirNameFromGlobKey 解析一次）。
import { describe, expect, it } from 'vitest'
import {
  acceptedExceptions, allDecisions, buildEvidenceIndex, latestAcceptedExceptions, pickLatestCensusDirName, type CoverageValue, type Decision,
} from '../src/data/coverage.js'
import { EXCEPTION_NOTES } from '../src/data/exception-notes.js'

function globKey(dirName: string): string {
  return `../../../../governance/census/${dirName}/coverage.json`
}

describe('pickLatestCensusDirName：浏览器端挑选最新普查目录（镜像 findLatestCensusDir 的排序规则）', () => {
  it('不同日期：按目录名里解析出的 YYYY-MM-DD 日期取最新，不是整串按字典序比较', () => {
    const keys = ['2026-09-24', '2026-09-26-proxy', '2026-09-25-proxy'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26-proxy')
  })

  it('同一天既有 REST 普查（无后缀）又有代理普查：优先选 REST', () => {
    const keys = ['2026-09-26-proxy', '2026-09-26'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26')
  })

  it('同一天有多个代理普查目录（比如手动重跑过一次留下的 -2）：日期相同时按目录名比较，取字典序更大的', () => {
    const keys = ['2026-09-26-proxy', '2026-09-26-proxy-2'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26-proxy-2')
  })

  it('日期不同时，晚的日期优先——不会因为「同日期 REST 优先」的规则就无视日期先后', () => {
    const keys = ['2026-09-26', '2026-09-27-proxy'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-27-proxy')
  })

  it('一份都没有匹配到时返回 null（浏览器端没有"目录不存在"这种 fs 错误，用空集合表达同样的状态）', () => {
    expect(pickLatestCensusDirName([])).toBeNull()
  })

  it('key 不匹配 governance/census/*/coverage.json 的形状时忽略，不会抛错', () => {
    const keys = ['../../../../governance/decisions/phase-2.json', globKey('2026-09-26')]
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26')
  })

  // 控制者说明（controller notes）：数字后缀要按数值比较，不是字典序——与
  // tools/figma/test/coverage.test.ts 的 findLatestCensusDir 镜像同一组场景。
  it('同一天有 10 个以上的代理普查目录：按数字大小比较后缀（-proxy-10 应该比 -proxy-9 新）', () => {
    const keys = ['2026-09-26-proxy-9', '2026-09-26-proxy-10'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26-proxy-10')
  })

  it('数字后缀比较对无编号的第一份目录同样成立（视为隐含的 -1）', () => {
    const keys = ['2026-09-26-proxy', '2026-09-26-proxy-2', '2026-09-26-proxy-10'].map(globKey)
    expect(pickLatestCensusDirName(keys)).toBe('2026-09-26-proxy-10')
  })
})

// final-fix-C（C4，I6）：一条例外后来被推翻（比如追认时改判 rejected），latestAcceptedExceptions
// 只看每个 id 最新一条决定，不能继续把已经被推翻的旧「accepted」算作生效例外。
describe('latestAcceptedExceptions：只认每个 id 最新一条决定', () => {
  const base = (over: Partial<Decision>): Decision => ({
    id: 'exception.x', phase: 2, kind: 'exception', ref: 'r',
    status: 'accepted', decidedAt: '2026-09-26', ...over,
  })

  it('只有一条 accepted 决定时正常算作生效例外', () => {
    expect(latestAcceptedExceptions([base({})]).map((d) => d.id)).toEqual(['exception.x'])
  })

  it('后来被推翻（最新一条是 rejected）时不再算生效例外，即使更早有一条 accepted', () => {
    const decisions: Decision[] = [
      base({ decidedAt: '2026-09-26' }),
      base({ status: 'rejected', decidedAt: '2026-09-27' }),
    ]
    expect(latestAcceptedExceptions(decisions)).toEqual([])
  })

  it('先被推翻、后来又被重新接受（最新一条是 accepted）时重新算作生效例外', () => {
    const decisions: Decision[] = [
      base({ decidedAt: '2026-09-26' }),
      base({ status: 'rejected', decidedAt: '2026-09-27' }),
      base({ status: 'accepted', decidedAt: '2026-09-28' }),
    ]
    expect(latestAcceptedExceptions(decisions).map((d) => d.id)).toEqual(['exception.x'])
  })

  it('非 exception 的 kind 不参与（即使 status 是 accepted）', () => {
    expect(latestAcceptedExceptions([base({ kind: 'scale' })])).toEqual([])
  })
})

// final-fix-D（D4，I4）：token 行的普查证据此前只归给 tokens[0]（即 token 字段），tokens[] 里排在
// 后面的并列候选（比如 color.icon.inverse、color.text.inverse 与排第一的 color.bg.card 同值）拿不到
// 任何证据展示；覆盖率共享接口 C（final-fix-C C2）已经把「同一优先档位内全部并列候选」放进
// tokens[]，文档站也要把它们都记进普查证据索引，不能只认第一个。
describe('buildEvidenceIndex：token 行的普查证据credit全部并列候选（tokens[]），不只是 tokens[0]', () => {
  const value = (over: Partial<CoverageValue>): CoverageValue => ({
    group: 'color', key: '#FFFFFF', count: 1, status: 'exact', samples: [], ...over,
  })

  it('tokens[] 有多个并列候选时，每一个都被记入证据索引（不只是排第一的 token 字段）', () => {
    const index = buildEvidenceIndex([
      value({ count: 47, token: 'color.bg.card', tokens: ['color.bg.card', 'color.icon.inverse', 'color.text.inverse'] }),
    ])
    expect(index.get('color.bg.card')?.count).toBe(47)
    expect(index.get('color.icon.inverse')?.count).toBe(47)
    expect(index.get('color.text.inverse')?.count).toBe(47)
  })

  it('同一个变量被多条取值记录命中时，次数累加、记录条目都保留', () => {
    const v1 = value({ key: '#FFFFFF', count: 47, token: 'color.bg.card', tokens: ['color.bg.card', 'color.icon.inverse'] })
    const v2 = value({ key: '#FAFAFC', count: 6, token: 'color.bg.card', tokens: ['color.bg.card', 'color.icon.inverse'] })
    const index = buildEvidenceIndex([v1, v2])
    expect(index.get('color.icon.inverse')).toEqual({ count: 53, entries: [v1, v2] })
  })

  it('没有 token/tokens 的记录（例外、未覆盖）不参与索引', () => {
    const index = buildEvidenceIndex([value({ status: 'uncovered', token: undefined, tokens: undefined })])
    expect(index.size).toBe(0)
  })

  it('只有 token 没有 tokens 字段时（向后兼容旧数据）仍按 token 归一条', () => {
    const index = buildEvidenceIndex([value({ token: 'color.bg.card', tokens: undefined, count: 5 })])
    expect(index.get('color.bg.card')?.count).toBe(5)
  })
})

// 解耦修复轮 1（评审 I-4）：治理记录里已接受例外的标题、摘要是历史原文（部分提到旧仓库名），原样保留、不改。
// 文档站只取结构化字段进模块（scripts/governance-decisions-plugin.ts），页面上的说明用文档站自己的数据。
describe('治理决定进文档站：只带结构化字段，说明用文档站自己的数据', () => {
  const LEGACY_NAME = new RegExp(['d', 'd', 'd', 's'].join(''), 'i')

  it('每条决定只有 id、阶段、种类、取值、状态、决定日期、证据位置这几个字段，没有标题、摘要、细节、备注原文', () => {
    expect(allDecisions.length).toBeGreaterThan(0)
    for (const d of allDecisions) {
      expect(Object.keys(d).sort(), d.id).toEqual(expect.arrayContaining(['id', 'kind', 'phase', 'status']))
      for (const field of ['title', 'summary', 'detail', 'note', 'digest', 'decidedBy']) expect(d, `${d.id} 不该带 ${field}`).not.toHaveProperty(field)
    }
    expect(LEGACY_NAME.test(JSON.stringify(allDecisions))).toBe(false)
  })

  it('每条生效例外都有文档站自己的一句中性说明（按例外 id 对应），说明里不出现旧仓库名', () => {
    expect(acceptedExceptions.length).toBeGreaterThan(0)
    for (const d of acceptedExceptions) {
      expect(EXCEPTION_NOTES[d.id], d.id).toBeTruthy()
      expect(LEGACY_NAME.test(EXCEPTION_NOTES[d.id]!), d.id).toBe(false)
    }
    // 说明表里不留已经不生效的例外（例外被推翻后要删掉对应说明）
    expect(Object.keys(EXCEPTION_NOTES).sort()).toEqual(acceptedExceptions.map((d) => d.id).sort())
  })
})
