// 「复制为 Markdown」（方案 §5.2，对应 HeroUI 的 Copy Markdown）：把组件说明拼成 Markdown，方便贴给 AI。纯函数。
import type { Contract, ContractCallback, ContractEvent } from '@ddmc-ds/ui/contracts'
import type { ZodRawShape } from 'zod'
import { statusLabel } from '../../data/status.js'
import { defaultText, describeType } from './props-format.js'
import type { PropsTableSchema } from './props-format.js'

type Layer = 'ui' | 'biz' | 'block'

export interface EventLike {
  name: string
  label: string
  description?: string
  payloadFields: string[]
}

export interface ComponentMarkdownInput {
  name: string
  label: string
  status: string
  summary: string
  layer: Layer
  props: PropsTableSchema
  callbacks: EventLike[]
  events: EventLike[]
  rulesMd?: string
}

export function importLine(name: string, layer: Layer): string | undefined {
  if (layer === 'ui') return `import { ${name} } from '@ddmc-ds/ui'`
  if (layer === 'biz') return `import { ${name} } from '@ddmc-ds/biz'`
  return undefined
}

/** Markdown 标题整体下降两级：使用规则被放在「## 使用规则」之下 */
export function demoteHeadings(markdown: string): string {
  return markdown.replace(/^(#{1,4}) /gm, (_, hashes: string) => `${hashes}## `)
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

export function buildComponentMarkdown(input: ComponentMarkdownInput): string {
  const lines: string[] = [`# ${input.label}（${input.name}）`, '', `状态：${statusLabel(input.status)}`, '', input.summary, '', '## 用法', '']
  const line = importLine(input.name, input.layer)
  if (line) lines.push('```tsx', line, '```', '')
  else lines.push(`在页面配置里写 \`"type": "${input.name}"\`，参数见下表。`, '')

  const props = Object.entries(input.props.properties ?? {})
  lines.push('## 参数', '')
  if (props.length === 0) lines.push('没有参数。', '')
  else {
    lines.push('| 参数 | 类型 | 默认值 | 说明 |', '|---|---|---|---|')
    for (const [key, prop] of props) {
      const note = [prop.label, prop.description].filter(Boolean).join('：')
      lines.push(`| ${cell(key)} | ${cell(describeType(prop))} | ${cell(defaultText(prop))} | ${cell(note)} |`)
    }
    lines.push('')
  }

  const tables: [string, EventLike[]][] = [
    ['回调', input.callbacks],
    ['事件', input.events],
  ]
  for (const [title, items] of tables) {
    if (items.length === 0) continue
    lines.push(`## ${title}`, '', '| 名称 | 中文名 | 载荷字段 | 说明 |', '|---|---|---|---|')
    for (const item of items) lines.push(`| ${cell(item.name)} | ${cell(item.label)} | ${cell(item.payloadFields.join('、') || '—')} | ${cell(item.description ?? '')} |`)
    lines.push('')
  }

  if (input.rulesMd) lines.push('## 使用规则', '', demoteHeadings(input.rulesMd).trim(), '')
  return lines.join('\n')
}

function eventLike(item: ContractCallback | ContractEvent): EventLike {
  return { name: item.name, label: item.label, description: item.description, payloadFields: item.payload ? Object.keys(item.payload.shape) : [] }
}

export function markdownInputFrom(
  nav: { name: string; label: string; status: string; summary: string; layer: Layer },
  detail: { contract: Contract<ZodRawShape> | undefined; rulesMd: string | undefined },
): ComponentMarkdownInput {
  return {
    name: nav.name,
    label: nav.label,
    status: nav.status,
    summary: nav.summary,
    layer: nav.layer,
    props: (detail.contract?.jsonSchema ?? {}) as PropsTableSchema,
    callbacks: (detail.contract?.callbacks ?? []).map(eventLike),
    events: (detail.contract?.events ?? []).map(eventLike),
    rulesMd: detail.rulesMd,
  }
}
