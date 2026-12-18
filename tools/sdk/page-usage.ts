// 每个楼层被多少个页面配置用到。SDK 目录里随楼层一起给出，让 agent 知道哪些楼层有真实页面在用、哪些还没有页面验证过。
// 只是事实计数，不是成熟度评级：怎么分级由设计负责人定（优化清单 3.6）。

/** 递归收集一份页面配置里出现过的全部 `type` 字符串（页面插槽、浮层插槽里的楼层，以及骨架）。 */
export function collectTypes(node: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, into)
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'type' && typeof value === 'string') into.add(value)
      else collectTypes(value, into)
    }
  }
  return into
}

/** 页面配置里引用这个楼层或骨架用的名字：楼层写自己的契约名；骨架写注册名（`templates/<注册名>` 目录名，如 `primary`），不是契约名 `PrimaryTemplate`。 */
export function referenceName(block: { name: string; source?: string }): string {
  const match = /(?:^|\/)templates\/([^/]+)$/.exec(block.source ?? '')
  return match ? match[1]! : block.name
}

/** 楼层或骨架名 → 用到它的页面数（一个页面里用多次只算一次；没有页面用到的是 0）。键是契约名。 */
export function countPagesPerBlock(pages: Record<string, unknown>, blocks: Array<{ name: string; source?: string }>): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(blocks.map((b) => [b.name, 0]))
  const byReference = new Map(blocks.map((b) => [referenceName(b), b.name]))
  for (const config of Object.values(pages)) {
    for (const type of collectTypes(config)) {
      const name = byReference.get(type)
      if (name !== undefined) counts[name] = counts[name]! + 1
    }
  }
  return counts
}
