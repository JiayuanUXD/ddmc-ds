// final-fix-C（M10）：待确认项/决定的内容摘要——此前各处（tools/figma/src/pending-items.ts 的候选阶梯、
// 手工撰写的例外决定）都是 sha1(detail) 取前 12 位十六进制，只看 detail，不看 values；例外类
// （kind: 'exception'）真正登记的取值在 values 字段（detail 只是给人看的文字罗列），只改 values
// 而 detail 文案没同步变化时，旧算法算出的 digest 不会变——merge/漂移检测因此会误判「内容没变」。
// 这里把 values 也编码进摘要输入：JSON.stringify 后追加在 detail 后面，两者任一变化摘要都会变。
// 没有 values 的项（scale/component/rule/convention）行为与之前完全一致（等价于只摘要 detail）。
import { createHash } from 'node:crypto'
import type { PendingItem } from './pending.js'

export function computeItemDigest(item: Pick<PendingItem, 'detail' | 'values'>): string {
  const payload = (item.detail ?? '') + (item.values ? JSON.stringify(item.values) : '')
  return createHash('sha1').update(payload).digest('hex').slice(0, 12)
}
