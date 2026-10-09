// 治理决定进文档站时只带结构化字段（解耦修复轮 1，评审 I-4）。
// src/data/coverage.ts 用 `import.meta.glob` 读 governance/decisions/*.json：不处理的话整份 JSON（含标题、摘要、
// 细节、备注原文）都会打进构建产物。那些原文属于历史记录，有的还提到已经没有关系的旧仓库，原样保留在
// governance/ 里、不改（治理 JSON 只经 CLI 追加）；文档站只需要 id、阶段、种类、取值、状态、决定日期、证据位置，
// 页面上的说明改用文档站自己的数据（src/data/exception-notes.ts）。这里在加载这些文件时把其余字段去掉，
// 交给 Vite 自带的 JSON 插件的仍是一份合法 JSON。vite.config.ts 与 vitest.config.ts 都经 docs-plugins.ts 接入。
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

/** 文档站用到的决定字段；其余字段（title、summary、detail、note、digest、decidedBy）不进模块 */
export const DOCS_DECISION_FIELDS = ['id', 'phase', 'kind', 'values', 'status', 'decidedAt', 'ref'] as const

const DECISIONS_FILE_RE = /[\\/]governance[\\/]decisions[\\/][^\\/]+\.json$/

export function pickDecisionFields(decision: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(DOCS_DECISION_FIELDS.filter((k) => k in decision).map((k) => [k, decision[k]]))
}

export function governanceDecisionsPlugin(): Plugin {
  return {
    name: 'ddmc-docs:governance-decisions',
    enforce: 'pre',
    load(id) {
      const file = id.split('?')[0]!
      if (!DECISIONS_FILE_RE.test(file)) return null
      const data = JSON.parse(readFileSync(file, 'utf8')) as { version: number; decisions: Record<string, unknown>[] }
      return JSON.stringify({ version: data.version, decisions: data.decisions.map(pickDecisionFields) })
    },
  }
}
