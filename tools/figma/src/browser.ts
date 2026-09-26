// 浏览器安全的纯函数/类型模块（阶段 3 任务 4 需求 4）：覆盖率报告的共享接口 C 类型、普查目录
// 选择算法——这些此前在 apps/docs/src/data/coverage.ts 里各自复制了一份（一份给 node 侧
// coverage.ts 用，一份给浏览器侧文档站用），现在只在这里定义一次，两侧都从这里 import。
//
// 本文件（以及它能到达的整个模块图）不能出现任何 `node:*` 说明符，也不能出现裸的
// `fs`/`path`/`os`/`child_process`/`crypto`/`url` 等 node 内置模块——tools/figma/test/
// browser.test.ts 用静态扫描断言这一点，改了这个文件或它的依赖之后如果不小心引入了 node 内置
// 模块，那个测试会先失败。
//
// 依赖方向（tools/structure 规则）：这份模块被 apps/docs 消费，方向是 tools → apps，与架构方案
// §3.2「tokens ← ui ← biz ← blocks ← page ← apps」里"apps 不受限，可以依赖任何层"一致；
// tools/structure/src/dependency.ts 的依赖方向检查只扫 packages/{tokens,ui,biz,blocks,page}，
// 不涉及 apps 或 tools，这里不会触发任何检查失败。
// package.json 通过 "./browser" 这个显式 exports 子路径暴露本文件，docs 侧改用
// `@ddmc-ds/figma-tools/browser` 导入，不再各自维护一份副本（删掉 apps/docs/src/data/coverage.ts
// 里原来复制的类型定义与目录选择逻辑）。

// ── 共享接口 C：覆盖率报告（与 coverage.ts 里的同名类型是同一份定义，coverage.ts 从这里
// re-export，不再自己声明——node 侧、浏览器侧的读者都从各自习惯的入口拿到同一份类型） ──────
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
  /** 命中或归并到的设计变量路径；等于 tokens[0]；例外与未覆盖没有这个字段（向后兼容既有读者，
   * 新读者应该看 tokens） */
  token?: string
  /** final-fix-C（C2）：与 token 并列的全部候选变量路径（同一优先档位内取值/差距都相同的变量，
   * 比如多个变量恰好取相同的颜色/像素值）；例外与未覆盖没有这个字段 */
  tokens?: string[]
  /** 颜色 ΔE2000 或尺寸差（px）；精确命中为 0，例外/未覆盖没有这个字段 */
  distance?: number
  samples: CoverageValueSample[]
}

/** final-fix-C（C3，I5 data）：已覆盖出现次数按「凭什么覆盖」拆分——语义变量、阶段 1 就已经存在的
 * 组件层变量、阶段 2 新增（含还没落地组件实现的「未来组件」）的组件层变量、已登记例外。四档之和
 * 等于 total.covered。 */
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
  /** final-fix-C（C3）：排除「阶段 2 新增组件层变量」credit 的出现次数后的覆盖率 */
  coverageWithoutPhase2Components: number
  values: CoverageValue[]
}

// ── 普查目录选择：governance/census/ 下取「最新」一个（纯函数版本，只接收目录名数组，不读
// 文件系统）；node 侧的 findLatestCensusDir（coverage.ts）在真的读了目录列表之后调用这个函数
// 挑出最新的一个，浏览器侧的 apps/docs 用 import.meta.glob 匹配到的路径当作目录清单的等价物，
// 提取出名字后同样调用这个函数——排序算法只有这一份 ───────────────────────
// fix round 1（Important，coverage.ts 原有说明搬到这里）：不能把整个目录名当字符串直接降序
// 比较——'2026-09-26-proxy' 会排在 '2026-09-26' 前面（多出的 '-proxy' 让它在字典序上「更大」），
// 但两者其实是同一天。规则改成：
// 1. 先比较解析出的 YYYY-MM-DD 日期，日期新的赢；
// 2. 日期相同时，无后缀的（REST 普查）赢；
// 3. 日期相同且都有后缀（如两次代理普查 -proxy、-proxy-2）时，按后缀里数字大小降序（数字越大
//    越新），不是按字典序。后缀里没有数字（如 '-proxy' 本身，相当于隐含的第 1 份）与带数字的
//    比较时，按 1 处理。前缀（数字之前的部分）不同时说明不是同一批次的编号序列，退回字典序。
export interface ParsedCensusDirName {
  name: string
  date: string
  suffix: string
}

export function parseCensusDirName(name: string): ParsedCensusDirName | null {
  const m = /^(\d{4}-\d{2}-\d{2})(-.*)?$/.exec(name)
  return m ? { name, date: m[1]!, suffix: m[2] ?? '' } : null
}

/** 后缀里的「前缀 + 末尾数字」，如 '-proxy-10' → { base: '-proxy', n: 10 }；没有末尾数字的
 * （如 '-proxy'）视为 n=1（与 run.ts pickCensusDir 里「无编号即第一份，从 -2 开始编号」的约定一致） */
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

/** 从一批目录名（不保证都是合法的普查目录名，可能混有 `.gitkeep` 之类无关条目）里挑出最新的一个；
 * 一个合法的都没有时返回 null（node 侧的 findLatestCensusDir 据此决定是否要抛"没有普查目录"的
 * 中文错误——那是 fs 场景特有的错误处理，不属于这个纯函数）。 */
export function pickLatestCensusDirName(names: string[]): string | null {
  const parsed = names.map(parseCensusDirName).filter((p): p is ParsedCensusDirName => p !== null)
  if (parsed.length === 0) return null
  parsed.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    if ((a.suffix === '') !== (b.suffix === '')) return a.suffix === '' ? -1 : 1
    return compareCensusSuffixDesc(a.suffix, b.suffix)
  })
  return parsed[0]!.name
}
