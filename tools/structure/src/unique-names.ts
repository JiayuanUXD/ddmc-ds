// E1(c)：契约名（组件/楼层/骨架）在 ui/biz/blocks 三个包之间必须全局唯一——文档站路由、清单
// （components.json/blocks.json）、页面校验器都按契约名当键，撞名会互相覆盖或指向错的契约。
import type { Violation } from './file-set.js'

export interface NamedContract {
  name: string
  /** 契约来自哪个包，仅用于生成更好读的报错信息 */
  source: string
}

/** 找出重复出现（≥ 2 次）的契约名，每个重复名生成一条 Violation，报出全部来源包 */
export function checkUniqueNames(contracts: NamedContract[]): Violation[] {
  const bySource = new Map<string, string[]>()
  for (const c of contracts) {
    const list = bySource.get(c.name) ?? []
    list.push(c.source)
    bySource.set(c.name, list)
  }
  const violations: Violation[] = []
  for (const [name, sources] of bySource) {
    if (sources.length > 1) {
      violations.push({ dir: name, message: `契约名 "${name}" 重复出现在：${sources.join('、')}` })
    }
  }
  return violations
}
