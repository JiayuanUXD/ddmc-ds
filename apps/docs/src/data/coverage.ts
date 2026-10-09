// 普查与覆盖（阶段 2 任务 7 需求 4）：读取 governance/census/<日期>/coverage.json（共享接口 C，
// tools/figma 的 `pnpm tokens:coverage` 产物）与 governance/decisions/*.json（已提交的治理决定，
// 包含 kind: 'exception' 的登记例外）。两者都在 apps/docs 自己目录之外，用 `import.meta.glob`
// 读取（vite.config.ts/vitest.config.ts 的 `server.fs.allow` 已放行仓库根目录；治理决定只带结构化字段进模块，见
// scripts/governance-decisions-plugin.ts），匹配不到文件时
// 得到空对象而不是报错——文档站在没运行过 `pnpm census proxy && pnpm tokens:coverage` 时也能
// 正常构建/展示，只是提示先运行它，与 data/manifest.ts 对 dist-manifest/ 的容错方式一致。
//
// 阶段 3 任务 4 需求 4：共享接口 C 的类型形状、普查目录选择算法改从 `@ddmc-ds/figma-tools/browser`
// 复用——那是 tools/figma 显式暴露的浏览器安全子路径（package.json 的 "./browser"，模块图不含
// node:*/fs/path，见 tools/figma/test/browser.test.ts 的静态扫描断言），不再在这里各自重新声明/
// 实现一份。依赖方向：apps 不受限，可以依赖任何层（tools/structure/src/dependency.ts 的检查只扫
// packages/{tokens,ui,biz,blocks,page}，不涉及 apps，见该文件顶部注释），这里从 tools/* 导入是
// 合法的方向，不是耦合。
import { pickLatestCensusDirName as pickLatestName } from '@ddmc-ds/figma-tools/browser'
import type {
  CoverageByTier, CoverageCategory, CoverageReport, CoverageStat, CoverageStatus, CoverageValue, CoverageValueSample,
} from '@ddmc-ds/figma-tools/browser'

export type { CoverageByTier, CoverageCategory, CoverageReport, CoverageStat, CoverageStatus, CoverageValue, CoverageValueSample }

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

/** glob 匹配到的 key 形如 "../../../../governance/census/2026-09-26-proxy/coverage.json"；
 * 取 "census/" 之后、"/coverage.json" 之前的那一段作为目录名——这一步是浏览器侧特有的（glob key
 * 的形状只有这里才有），提取出目录名之后交给 `@ddmc-ds/figma-tools/browser` 的
 * `pickLatestCensusDirName` 挑最新的一个，排序算法不再在这里维护第二份。 */
function censusDirNameFromGlobKey(key: string): string | null {
  const m = /governance\/census\/([^/]+)\/coverage\.json$/.exec(key)
  return m ? m[1]! : null
}

/** 挑最新的普查目录：先把 glob key 转成目录名，再委托给共享的纯函数排序（日期新的在前；日期相同
 * 时无后缀的 REST 普查优先于带后缀的代理普查；都带后缀时按后缀里的数字大小倒序，不是字典序）。
 * 浏览器端没有 node:fs 的 readdirSync，用 import.meta.glob 匹配到的文件路径当作目录清单的等价物。
 *
 * 阶段 2 任务 7 修复轮 1（重要项 2）：导出供单元测试直接调用，见 apps/docs/test/coverage.test.ts；
 * 阶段 3 任务 4 需求 4：函数签名（接收 glob key 数组）保持不变，内部改成委托，调用方/测试都不用改。 */
export function pickLatestCensusDirName(keys: string[]): string | null {
  const names = keys.map(censusDirNameFromGlobKey).filter((n): n is string => n !== null)
  return pickLatestName(names)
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

/** 文档站看到的治理决定：只有结构化字段。标题、摘要、细节、备注是治理记录里的历史原文，加载时就去掉了
 * （scripts/governance-decisions-plugin.ts，解耦修复轮 1，评审 I-4），页面上的说明用 data/exception-notes.ts。 */
export interface Decision {
  id: string
  phase: number
  kind: 'scale' | 'component' | 'rule' | 'convention' | 'exception'
  ref: string
  values?: DecisionValueRef[]
  status: 'accepted' | 'rejected' | 'modified'
  decidedAt: string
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
