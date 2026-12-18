// 「复制为 Markdown」（方案 §5.2，对应 HeroUI 的 Copy Markdown）：把组件说明拼成 Markdown，方便贴给 AI。纯函数。
import type { Contract, ContractCallback, ContractEvent } from '@ddmc-ds/ui/contracts'
import type { BlockUsage } from 'virtual:ddmc-block-usage'
import type { ZodRawShape } from 'zod'
import { statusLabel } from '../../data/status.js'
import { defaultText, describeType, isRequired } from './props-format.js'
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
  /** 骨架：layer 仍是 block，但写在页面配置的 template 字段里（页面顶层，或浮层的 overlays.<名>.template），不是插槽里的楼层 type */
  isTemplate?: boolean
  /** 楼层、骨架在 content/pages 里的真实用法（构建期索引），页面「用法」一节用的是同一份；没有页面在用就没有 */
  usage?: BlockUsage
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

/** Markdown 标题整体下降两级（最多到六级）：使用规则被放在「## 使用规则」之下。围栏代码块（``` 或 ~~~）里 # 开头的行是代码，不动。 */
export function demoteHeadings(markdown: string): string {
  let fence: string | undefined
  return markdown
    .split('\n')
    .map((line) => {
      const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
      if (fence !== undefined) {
        // 闭合围栏：同一种符号、个数不少于开头的，后面只能有空白
        if (marker && marker[0] === fence[0] && marker.length >= fence.length && /^ {0,3}(?:`+|~+)\s*$/.test(line)) fence = undefined
        return line
      }
      if (marker) {
        fence = marker
        return line
      }
      return line.replace(/^#{1,6}(?=[ \t]|$)/, (hashes) => '#'.repeat(Math.min(hashes.length + 2, 6)))
    })
    .join('\n')
}

/**
 * 去掉使用规则里的「## 组件状态…」一节。这一节是给人和审核用的过程记录（为什么还是草稿、哪些证据核对过、满足什么条件转稳定，
 * 常带接手轮次、评审编号和不入库的报告路径），贴给 AI 只会挤占篇幅、还会被当成设计要求；
 * 组件是不是草稿，上面「状态：…」一行已经说了。文档站页面上的使用规则不走这里，仍然完整显示。
 * 只认二级标题（`## 组件状态`），到下一个一级或二级标题为止；围栏代码块里的 # 行是代码，不当标题。
 */
export function stripStatusSection(markdown: string): string {
  const out: string[] = []
  let fence: string | undefined
  let skipping = false
  for (const line of markdown.split('\n')) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence !== undefined) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && /^ {0,3}(?:`+|~+)\s*$/.test(line)) fence = undefined
      if (!skipping) out.push(line)
      continue
    }
    if (marker) {
      fence = marker
      if (!skipping) out.push(line)
      continue
    }
    const heading = /^(#{1,2})(?=[ \t]|$)[ \t]*(.*)$/.exec(line)
    if (heading) skipping = heading[1] === '##' && heading[2]!.startsWith('组件状态')
    if (!skipping) out.push(line)
  }
  return out.join('\n')
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

/** 真实用例写在页面配置的哪里：照用例实际所在的位置说。页面顶层的 template 是页面自己的骨架，浮层的 overlays.<名>.template 是浮层自己的骨架（如 sheet），写错地方整页就变成了浮层 */
function placeOf(where: BlockUsage['where']): string {
  switch (where.kind) {
    case 'page-template':
      return '页面配置顶层的 `template` 字段'
    case 'overlay-template':
      return `页面配置的 \`overlays.${where.overlay}.template\` 字段（浮层自己的骨架）`
    case 'block':
      return '页面配置的插槽（`slots`）'
  }
}

/** 「用法」一节的正文：ui、biz 是引入代码；楼层、骨架有真实用例就给页面配置里的那一段、它写在哪里和出处，没有就按层给写法提示。 */
function usageLines(input: ComponentMarkdownInput): string[] {
  const line = importLine(input.name, input.layer)
  if (line) return ['```tsx', line, '```', '']
  if (input.usage) return [`在${placeOf(input.usage.where)}里这样写：`, '', '```json', input.usage.snippet, '```', '', `出处：\`${input.usage.file}\``, '']
  // 骨架的注册名（primary、secondary……）在构建期才有，这里拿不到，不编造；没有用例就不知道它在哪一处，两处都说
  if (input.isTemplate) {
    return ['骨架不是楼层：写在页面配置的 `template` 字段里（页面顶层的 `template`，或浮层的 `overlays.<名>.template`），形如 `"template": { "type": "<骨架的注册名>", "props": { … } }`，参数见下表。', '']
  }
  return [`在页面配置里写 \`"type": "${input.name}"\`，参数见下表。`, '']
}

export function buildComponentMarkdown(input: ComponentMarkdownInput): string {
  const lines: string[] = [`# ${input.label}（${input.name}）`, '', `状态：${statusLabel(input.status)}`, '', input.summary, '', '## 用法', '', ...usageLines(input)]

  const props = Object.entries(input.props.properties ?? {})
  lines.push('## 参数', '')
  if (props.length === 0) lines.push('没有参数。', '')
  else {
    lines.push('| 参数 | 类型 | 默认值 | 说明 |', '|---|---|---|---|')
    for (const [key, prop] of props) {
      const label = `${prop.label ?? ''}${isRequired(input.props, key) ? '（必填）' : ''}`
      const note = [label, prop.description].filter(Boolean).join('：')
      // 枚举写全（full）：贴给 AI 的说明要列出每个合法取值（如 Squircle 的 radius 有 28 个），不能像页面上的参数表那样缩写（最终评审 C1）
      lines.push(`| ${cell(key)} | ${cell(describeType(prop, { full: true }))} | ${cell(defaultText(prop))} | ${cell(note)} |`)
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

  if (input.rulesMd) lines.push('## 使用规则', '', demoteHeadings(stripStatusSection(input.rulesMd)).trim(), '')
  return lines.join('\n')
}

function eventLike(item: ContractCallback | ContractEvent): EventLike {
  return { name: item.name, label: item.label, description: item.description, payloadFields: item.payload ? Object.keys(item.payload.shape) : [] }
}

export function markdownInputFrom(
  nav: { name: string; label: string; status: string; summary: string; layer: Layer },
  detail: { contract: Contract<ZodRawShape> | undefined; rulesMd: string | undefined; usage?: BlockUsage },
  options: { isTemplate?: boolean } = {},
): ComponentMarkdownInput {
  return {
    name: nav.name,
    label: nav.label,
    status: nav.status,
    summary: nav.summary,
    layer: nav.layer,
    isTemplate: options.isTemplate,
    usage: detail.usage,
    props: (detail.contract?.jsonSchema ?? {}) as PropsTableSchema,
    callbacks: (detail.contract?.callbacks ?? []).map(eventLike),
    events: (detail.contract?.events ?? []).map(eventLike),
    rulesMd: detail.rulesMd,
  }
}
