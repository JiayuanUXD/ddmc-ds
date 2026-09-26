// 普查与覆盖（阶段 2 任务 7 需求 4）：读取 governance/census/<日期>/coverage.json（共享接口 C，
// tools/figma 的 `pnpm tokens:coverage` 产物）与 governance/decisions/*.json（已提交的治理决定，
// 包含 kind: 'exception' 的登记例外）。两者都在 apps/docs 自己目录之外，用 `import.meta.glob`
// 读取（vite.config.ts/vitest.config.ts 的 `server.fs.allow` 已放行仓库根目录），匹配不到文件时
// 得到空对象而不是报错——文档站在没运行过 `pnpm census proxy && pnpm tokens:coverage` 时也能
// 正常构建/展示，只是提示先运行它，与 data/manifest.ts 对 dist-manifest/ 的容错方式一致。
//
// 这里不从 `@ddmc-ds/governance`/`tools/figma` 导入任何类型或函数——那两个是 node 侧的 tools/*
// 包，依赖方向只能反过来（tools/* 可以读 apps/*，apps/* 不能读 tools/*，见全局约束）。共享接口 C
// 的形状、`findLatestCensusDir` 的排序算法都在这里按说明各自重新声明/实现一份，两侧各自维护但
// 描述的是同一份约定，不是耦合。

// ── 共享接口 C：覆盖率报告 ────────────────────────────────────
export type CoverageCategory = 'color' | 'gradient' | 'typography' | 'spacing' | 'radius' | 'stroke' | 'shadow' | 'opacity' | 'blur'
export type CoverageStatus = 'exact' | 'snapped' | 'exception' | 'uncovered'

export interface CoverageStat {
  occurrences: number
  covered: number
  ratio: number
}

export interface CoverageValueSample {
  source: string
  ref: string
}

export interface CoverageValue {
  group: string
  key: string
  count: number
  status: CoverageStatus
  /** 命中或归并到的设计变量路径；等于 tokens[0]；例外与未覆盖没有这个字段 */
  token?: string
  /** final-fix-C（C2）：与 token 并列的全部候选变量路径；例外与未覆盖没有这个字段 */
  tokens?: string[]
  /** 颜色 ΔE2000 或尺寸差（px）；精确命中为 0，例外/未覆盖没有这个字段 */
  distance?: number
  samples: CoverageValueSample[]
}

/** final-fix-C（C3）：已覆盖出现次数按归属层级拆分，见 tools/figma/src/coverage.ts 的同名类型说明 */
export interface CoverageByTier {
  semantic: number
  componentPhase1: number
  componentPhase2: number
  exception: number
}

export interface CoverageReport {
  generatedAt: string
  census: string
  total: CoverageStat
  byCategory: Record<CoverageCategory, CoverageStat>
  byTier: CoverageByTier
  coverageWithoutPhase2Components: number
  values: CoverageValue[]
}

/** 覆盖率分类的中文名，顺序即展示顺序（与阶段方案 §3「按类别（颜色、文字、间距、圆角、阴影、
 * 透明度、模糊）」一致，补上共享接口 C 里另外两个类别渐变、描边宽度） */
export const CATEGORY_LABELS: Record<CoverageCategory, string> = {
  color: '颜色',
  gradient: '渐变',
  typography: '文字',
  spacing: '间距',
  radius: '圆角',
  stroke: '描边宽度',
  shadow: '阴影',
  opacity: '透明度',
  blur: '模糊',
}

/** 未覆盖取值列表按 group（普查内部分组，不是覆盖率分类）展示时用的中文名——group 值是
 * ScaleGroup（tools/figma/src/types.ts），比 CoverageCategory 多一档 `size.strokeWeight`
 * （对应覆盖率分类里的 `stroke`），其余同名。真实 coverage.json 的 `values[]` 只会出现这 9 种
 * group（size.width/size.height/smoothing 三种在覆盖率命令里被跳过，从不写进 values），
 * 但类型上仍按 string 兜底，未知分组显示分组原文而不是报错。 */
const GROUP_LABELS: Record<string, string> = {
  color: '颜色',
  gradient: '渐变',
  typography: '文字',
  spacing: '间距',
  radius: '圆角',
  'size.strokeWeight': '描边宽度',
  shadow: '阴影',
  opacity: '透明度',
  blur: '模糊',
}

export function groupLabel(group: string): string {
  return GROUP_LABELS[group] ?? group
}

// ── 选出最新普查目录的 coverage.json ──────────────────────────────
const coverageModules = import.meta.glob('../../../../governance/census/*/coverage.json', {
  eager: true,
  import: 'default',
}) as Record<string, CoverageReport>

interface ParsedCensusDirName {
  name: string
  date: string
  suffix: string
}

function parseCensusDirName(name: string): ParsedCensusDirName | null {
  const m = /^(\d{4}-\d{2}-\d{2})(-.*)?$/.exec(name)
  return m ? { name, date: m[1]!, suffix: m[2] ?? '' } : null
}

/** glob 匹配到的 key 形如 "../../../../governance/census/2026-09-26-proxy/coverage.json"；
 * 取 "census/" 之后、"/coverage.json" 之前的那一段作为目录名。 */
function censusDirNameFromGlobKey(key: string): string | null {
  const m = /governance\/census\/([^/]+)\/coverage\.json$/.exec(key)
  return m ? m[1]! : null
}

/** 后缀里的「前缀 + 末尾数字」，如 '-proxy-10' → { base: '-proxy', n: 10 }；没有末尾数字的
 * （如 '-proxy'）视为 n=1——与 tools/figma/src/coverage.ts 的 parseSuffixOrdinal/
 * compareCensusSuffixDesc 是同一套算法的镜像实现（两侧各自维护，见文件顶部说明），控制者说明
 * （controller notes）要求两处都做数字感知的排序，不能按字典序（否则 '-proxy-10' 会排在
 * '-proxy-9' 前面）。 */
function parseSuffixOrdinal(suffix: string): { base: string; n: number } {
  const m = /^(.*)-(\d+)$/.exec(suffix)
  return m ? { base: m[1]!, n: Number(m[2]) } : { base: suffix, n: 1 }
}

/** 降序比较两个后缀：同一编号序列（前缀相同）按数字大小，数字大的排前面；前缀不同退回字典序降序 */
export function compareCensusSuffixDesc(a: string, b: string): number {
  const pa = parseSuffixOrdinal(a)
  const pb = parseSuffixOrdinal(b)
  if (pa.base === pb.base) return pb.n - pa.n
  return a < b ? 1 : a > b ? -1 : 0
}

/** 挑最新的普查目录：算法与 tools/figma/src/coverage.ts 的 findLatestCensusDir 一致——日期新的
 * 在前；日期相同时无后缀（REST 普查）优先于带后缀（如 -proxy，代理普查）；都带后缀时按后缀里的
 * 数字大小倒序（compareCensusSuffixDesc）。浏览器端没有 node:fs 的 readdirSync，改用
 * import.meta.glob 匹配到的文件路径当作目录清单的等价物。
 *
 * 阶段 2 任务 7 修复轮 1（重要项 2）：导出供单元测试直接调用，镜像 tools/figma/test/coverage.test.ts
 * 里 `findLatestCensusDir` 的那组场景（不同日期/同日期 REST 优先/同日期两个代理目录取字典序更大的）
 * ——此前只能靠"真的在 governance/census/ 下摆几个目录再跑整个应用"才能间接验证这段排序逻辑，
 * 现在直接传构造好的 glob key 数组即可，见 apps/docs/test/coverage.test.ts。 */
export function pickLatestCensusDirName(keys: string[]): string | null {
  const parsed = keys
    .map(censusDirNameFromGlobKey)
    .filter((n): n is string => n !== null)
    .map(parseCensusDirName)
    .filter((p): p is ParsedCensusDirName => p !== null)
  if (parsed.length === 0) return null
  parsed.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    if ((a.suffix === '') !== (b.suffix === '')) return a.suffix === '' ? -1 : 1
    return compareCensusSuffixDesc(a.suffix, b.suffix)
  })
  return parsed[0]!.name
}

const coverageKeys = Object.keys(coverageModules)
const latestCensusDirName = pickLatestCensusDirName(coverageKeys)
const latestCoverageKey = latestCensusDirName ? coverageKeys.find((k) => censusDirNameFromGlobKey(k) === latestCensusDirName) : undefined

/** 最新一份覆盖率报告；一份都没有（还没运行过 `pnpm census proxy && pnpm tokens:coverage`）时是
 * undefined，调用方据此展示提示文案。 */
export const latestCoverage: CoverageReport | undefined = latestCoverageKey ? coverageModules[latestCoverageKey] : undefined

// ── 按设计变量路径反查普查证据（阶段 2 任务 7 需求 2「普查证据」） ──────────────────────
export interface TokenCensusEvidence {
  /** 命中/归并/例外到这个变量的取值出现次数总和（同一变量可能被多条 group+key 命中，如多个
   * 相近像素值都归并到同一档间距） */
  count: number
  /** 命中这个变量的每一条普查取值记录，保留 status/samples 等完整信息 */
  entries: CoverageValue[]
}

/**
 * final-fix-D（D4，I4）：从覆盖率报告的 values[] 构建「设计变量路径 → 普查证据」索引——纯函数，
 * 不读模块级的 latestCoverage，方便直接用构造好的夹具测试（同 pickLatestCensusDirName/
 * latestAcceptedExceptions 的写法：纯函数做逻辑，模块级 const 用真实数据包一层给生产代码用）。
 *
 * final-fix-D 修复点：此前只把 v.token（等于 tokens[0]）记进索引，共享接口 C（final-fix-C C2，
 * ruling P2-R9）里 tokens[] 列出的其它并列候选（同一优先档位内取值/差距都相同的变量，如
 * `color.icon.inverse`/`color.text.inverse` 与排第一的 `color.bg.card` 同值）拿不到任何普查证据
 * 展示——这些变量在 tokens[] 里地位相同，理应都被记一次证据。`v.tokens` 缺失时（向后兼容旧数据，
 * 或本来就没有 tokens 字段的例外/未覆盖记录）退回只看 `v.token`。
 */
export function buildEvidenceIndex(values: CoverageValue[]): Map<string, TokenCensusEvidence> {
  const map = new Map<string, TokenCensusEvidence>()
  for (const v of values) {
    const candidates = v.tokens ?? (v.token ? [v.token] : [])
    for (const path of candidates) {
      const cur = map.get(path) ?? { count: 0, entries: [] }
      cur.count += v.count
      cur.entries.push(v)
      map.set(path, cur)
    }
  }
  return map
}

let evidenceIndexCache: Map<string, TokenCensusEvidence> | null = null

function evidenceIndex(): Map<string, TokenCensusEvidence> {
  if (!evidenceIndexCache) evidenceIndexCache = buildEvidenceIndex(latestCoverage?.values ?? [])
  return evidenceIndexCache
}

/** 某个设计变量的普查证据；没有普查数据或这个变量从未被任何取值命中都返回 undefined。 */
export function censusEvidenceFor(tokenPath: string): TokenCensusEvidence | undefined {
  return evidenceIndex().get(tokenPath)
}

// ── 已登记的治理决定（governance/decisions/*.json） ──────────────────────────────
export interface DecisionValueRef {
  group: string
  key: string
}

export interface Decision {
  id: string
  phase: number
  kind: 'scale' | 'component' | 'rule' | 'convention' | 'exception'
  title: string
  summary: string
  ref: string
  digest?: string
  detail?: string
  values?: DecisionValueRef[]
  status: 'accepted' | 'rejected' | 'modified'
  note: string
  decidedAt: string
  decidedBy?: string
}

interface DecisionFile {
  version: 1
  decisions: Decision[]
}

const decisionModules = import.meta.glob('../../../../governance/decisions/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, DecisionFile>

/** 全部阶段的治理决定合并成一份，按 id 排序；`.gitkeep` 之类的非 JSON 文件本来就不会被这个
 * glob 模式匹配到，不需要额外过滤。 */
export const allDecisions: Decision[] = Object.values(decisionModules)
  .flatMap((f) => f.decisions)
  .sort((a, b) => a.id.localeCompare(b.id))

/**
 * final-fix-C（C4，I6）：只看每个 id 最新（决策文件里最后）一条决定——同一个 id 可能有多条决定
 * （比如「主会话（代为决定）」先登记的例外，后来被设计负责人推翻或修改），只有最新那条决定的
 * status 仍是 accepted 才算生效例外；旧的 accepted 被更晚的决定推翻后不再展示。与
 * tools/governance/src/pending.ts 的 latestDecisionsById 是同一个概念在这个包里的镜像实现
 * （apps/docs 不能依赖 tools/*，见文件顶部说明）。
 */
export function latestAcceptedExceptions(decisions: Decision[]): Decision[] {
  const latest = new Map<string, Decision>()
  for (const d of decisions) latest.set(d.id, d)
  return [...latest.values()].filter((d) => d.kind === 'exception' && d.status === 'accepted')
}

/** 已登记且仍然生效的例外：「普查与覆盖」页展示这些，呼应覆盖率里的 exception 状态取值——一条
 * 例外可以覆盖多条取值记录，展示时按登记条目为单位，不按取值记录展开（否则一条例外说明会重复
 * 出现很多遍）。 */
export const acceptedExceptions: Decision[] = latestAcceptedExceptions(allDecisions)
