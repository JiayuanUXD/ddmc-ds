// 组件值分组（阶段 2 任务 7 修复轮 1，重要项 1 第 2 点）：155 个 tier: 'component' 的变量按路径
// 顶层分段（kebab-case 组件名，如 "add-to-cart-bar"）分组，每组尝试关联一个真实契约
// （@ddmc-ds/{ui,biz,blocks} 的 Contract，把 kebab 组件名转成 defineContract 要求的 PascalCase
// 后按 name 查找）——查到即为「已迁移」，组标题带上契约中文名，并能跳到组件页；查不到则是
// 「待迁移」，从组内变量的说明文字解析规划落地阶段号（形如"规划阶段 3 落地"/"阶段 4 落地"——
// 阶段 2 任务 5 批量登记这批普查证据时留下的统一措辞；build.ts 本身不校验这句话格式，纯人工
// 书写，解析失败时退化成不带阶段号的「待迁移」，不假设一定能解析出来）。
//
// 只依赖 data/contracts.ts（轻量的 node 安全入口，不含 antd-mobile）与 data/tokens.ts，供懒加载的
// 「组件值」类别页（ComponentTokens.tsx）使用；纯数据逻辑，不涉及渐染，单独用
// apps/docs/test/component-tokens.test.ts 做 node 单元测试。
import { allContracts } from './contracts.js'
import type { TokenEntry } from './tokens.js'
import { componentTokens } from './tokens.js'

function topSegment(path: string): string {
  return path.split('.')[0]!
}

/** kebab-case 组件名 → PascalCase 契约名（如 "add-to-cart-bar" → "AddToCartBar"），与
 * packages/ui/src/contract/define-contract.ts 里 `defineContract` 强制要求的 PascalCase 命名
 * 配对。 */
function kebabToPascal(kebab: string): string {
  return kebab
    .split('-')
    .filter(Boolean)
    .map((segment) => segment[0]!.toUpperCase() + segment.slice(1))
    .join('')
}

/** 形如"（规划）阶段 N 落地"——只认这个带"落地"的收尾措辞，不认组内每条变量说明开头都有的
 * "阶段 2 任务 5：按代理普查补充"（那个"阶段 2"是普查登记批次，不是规划迁移的目标阶段）。 */
const PHASE_NOTE_RE = /(?:规划)?阶段\s*([0-9]+)\s*落地/

/** 组内变量的说明文字里第一个能解析出的规划落地阶段号；没有任何一条能解析出时返回 undefined
 * （「待迁移」徽标退化成不带阶段号），不强求组内每条变量都重复这句话——真实数据里同一组件的
 * 多条变量通常只有一条会写这句收尾说明，其余只写普查出处。 */
function phaseNoteFrom(tokens: TokenEntry[]): string | undefined {
  for (const t of tokens) {
    const m = PHASE_NOTE_RE.exec(t.description ?? '')
    if (m) return m[1]
  }
  return undefined
}

export interface ComponentTokenGroup {
  /** kebab-case 组件名，如 "add-to-cart-bar"；这组变量路径的顶层分段本身。 */
  kebabName: string
  /** 关联到的真实契约名（PascalCase，如 "AddToCartBar"）；找不到说明这个组件还没有迁移到新组件库
   * （阶段 3/4），只是提前把普查证据登记成了组件值，供迁移时直接使用。 */
  contractName: string | undefined
  /** 契约的中文名（Contract.label）；只有 contractName 存在时才有值——「待迁移」组件在契约体系
   * 里还不存在，没有权威中文名可用（不用变量自己 label 里的中文前缀顶替，那只是普查登记时的
   * 描述性文字，不是组件的正式名称）。 */
  chineseLabel: string | undefined
  /** 未迁移组件的规划落地阶段号（如 "3"、"4"）；已迁移或解析不到都是 undefined。 */
  phaseNote: string | undefined
  /** 组内变量，按路径排序，输出稳定。 */
  tokens: TokenEntry[]
}

const contractsByName = new Map(allContracts.map((c) => [c.name, c] as const))

/** 按组件分组全部组件值（tier: 'component'），按 kebab 组件名的字母序排列，组内按变量路径排序。 */
export function componentTokenGroups(): ComponentTokenGroup[] {
  const byKebab = new Map<string, TokenEntry[]>()
  for (const t of componentTokens) {
    const kebab = topSegment(t.path)
    const list = byKebab.get(kebab) ?? []
    list.push(t)
    byKebab.set(kebab, list)
  }
  return [...byKebab.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([kebabName, tokens]) => {
      const contract = contractsByName.get(kebabToPascal(kebabName))
      return {
        kebabName,
        contractName: contract?.name,
        chineseLabel: contract?.label,
        phaseNote: contract ? undefined : phaseNoteFrom(tokens),
        tokens: [...tokens].sort((a, b) => a.path.localeCompare(b.path)),
      }
    })
}
