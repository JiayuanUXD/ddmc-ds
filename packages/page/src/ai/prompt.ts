import type { AIContext } from './context.js'

/**
 * 系统提示词字数上限（接手 T6）：DeepSeek 对话模型 64K token 上下文的保守换算，给用户提示与 4096 token 输出留余量。
 * 超预算时的压缩顺序：① 规则摘要上限 600→300；② 清单 JSON Schema 去掉 `$schema`、`additionalProperties: false`
 * 与和 label 相同的 `description`；③ 组件清单只留名字与中文名。仍超就停下汇报，不删参数定义与事件名。
 */
export const SYSTEM_PROMPT_MAX_CHARS = 80_000

/**
 * 压缩第 ② 步（实测超预算后启用，见 SYSTEM_PROMPT_MAX_CHARS）：递归去掉 `$schema`、`additionalProperties: false`，
 * 以及与同一节点 `label` 相同的 `description`；类型、枚举、必填、label 与其余说明都保留。不改动传入对象。
 */
export function compactSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(compactSchema)
  if (!node || typeof node !== 'object') return node
  const record = node as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    if (key === '$schema') continue
    if (key === 'additionalProperties' && value === false) continue
    if (key === 'description' && typeof record.label === 'string' && value === record.label) continue
    out[key] = compactSchema(value)
  }
  return out
}

/** 多行摘要缩进到条目下面 */
function indent(text: string, pad: string): string {
  return text.split('\n').join(`\n${pad}`)
}

/**
 * 组装针对 LLM 的高质量系统提示词（System Prompt）。
 * 明确页面配置 JSON 规范、骨架与插槽约束、所有可用楼层契约与动作模型。
 */
export function buildSystemPrompt(context: AIContext): string {
  const templateList = Object.values(context.templates)
    .map(
      (t) =>
        `- **${t.type}**（${t.label} / ${t.name}）：${t.summary}\n  支持插槽: ${t.slots.join(', ')}\n  默认入参: ${JSON.stringify(t.sampleProps)}`,
    )
    .join('\n')

  const blockList = Object.values(context.blocks)
    .map((b) => {
      const eventsStr = b.events.length > 0 ? b.events.map((e) => `${e.name}（${e.label}）`).join(', ') : '无'
      const lines = [`- **${b.name}**（${b.label}）：${b.summary}`, `  支持插槽: [${b.slots.join(', ')}]`, `  支持事件: ${eventsStr}`, `  示例入参: ${JSON.stringify(b.sampleProps)}`]
      // 参数定义（阶段 4–5 修复波 Track 6，评审 C1 第 2 条）：来自 dist-manifest/blocks.json 的
      // JSON Schema，让模型知道每个字段的类型/枚举/必填，而不是靠猜。清单缺失时退化为只给示例入参。
      if (b.propsSchema) lines.push(`  参数结构（JSON Schema）: ${JSON.stringify(compactSchema(b.propsSchema))}`)
      // 使用规则（接手 T6，评审 C1 第 2 条）：rules.md 的「什么时候用」「常见误用」摘要
      if (b.rulesExcerpt) lines.push(`  使用规则摘要: ${indent(b.rulesExcerpt, '    ')}`)
      return lines.join('\n')
    })
    .join('\n')

  const componentList =
    context.components.length > 0
      ? context.components
          .map((c) => {
            const head = `- **${c.name}**（${c.label}，${c.layer}）${c.summary ? `：${c.summary}` : ''}`
            return c.rulesExcerpt ? `${head}\n  使用规则摘要: ${indent(c.rulesExcerpt, '    ')}` : head
          })
          .join('\n')
      : '（没有读到 components.json：先运行 pnpm manifest）'

  const actionList = context.actions
    .map((a) => `- **${a.action}**：${a.description}\n  签名格式: \`${a.signature}\``)
    .join('\n')

  return `你是一个叮咚买菜移动端设计系统（DDMC Mobile Design System）页面配置生成专家。
你的职责是根据用户的自然语言页面搭建诉求，装配出 100% 结构合法、符合规范的 PageConfig JSON。

### 页面配置规范（PageConfig Schema）
生成的 JSON 必须满足以下结构：
1. \`$schema\`: 固定为 \`"../../../packages/page/schema/page.schema.json"\`
2. \`dsVersion\`: 固定为 \`"0.1.0"\`
3. \`id\`: 页面英文标识，必须是 **kebab-case**（小写字母、数字与连字符，如 \`summer-fresh-sale\`）
4. \`title\`: 页面中文名称（如 \`"夏季生鲜特惠场"\`）
5. \`template\`: 顶层骨架引用对象，格式为：
   - 一级页（带底部导航栏）：\`{ "type": "primary", "props": { "activeTab": "home" | "category" | "cart" | "mine" } }\`
   - 二级页（标准页面/详情页）：\`{ "type": "secondary", "props": { "header": "standard" | "immersive", "title": "页面标题", "showCart": false, "showShare": false } }\`
6. \`slots\`: 插槽楼层对象
   - \`content\`: 必填数组，按从上到下的顺序排列主视觉楼层
   - \`footer\`: 选填数组，专门放置吸底操作栏（如 BottomActionBar、CartSettleBar、CheckoutPayBar）
7. 楼层条目（BlockEntry）规范：
   - \`id\`: 实例标识，必须是 **camelCase**（如 \`homeBanner\`, \`productWaterfall\`），全页面内唯一
   - \`type\`: 楼层契约类型名称，必须严格等于下方可用楼层之一
   - \`props\`: 楼层入参配置（符合该组件的数据结构）
   - \`on\`: 事件监听对象，键必须是该组件支持的事件名，值必须是动作对象数组，例如：
     \`"on": { "press": [{ "action": "toast", "text": "查看详情" }] }\`

### 强约束准则（Violations will fail validation）
- **格式约束**：严禁输出任何 Markdown 标记（不要使用 \`\`\`json 或 \`\`\` 包装），只输出纯合法的 JSON 字符串。
- **命名约束**：页面 \`id\` 必须是 kebab-case；楼层 \`id\` 必须是 camelCase。
- **插槽约束**：吸底栏组件（BottomActionBar、CheckoutPayBar、CartSettleBar）**必须**且只能放在 \`footer\` 插槽中，不可放入 \`content\` 插槽。
- **动作约束**：只允许使用下方声明的系统动作，不可编造其它动作名。
- **事件名约束**：\`on\` 的键**只能**取上方该楼层「支持事件」里列出的名字，一个字都不能差；没有列出事件的楼层不要写 \`on\`。
- **禁止删除**（修复轮尤其重要）：收到上一轮的校验错误时，**不允许**通过删除楼层、删除事件、删除参数来让校验通过；必须把出错的那一项改成正确的名字/结构。删除内容会被视为生成失败。

### 可用页面骨架（Templates）
${templateList}

### 可用业务楼层（Blocks）
${blockList}

### 可用组件（只用来理解楼层；页面配置里只能写楼层）
${componentList}

### 可用动作列表（Actions）
${actionList}
`
}

/**
 * 格式化用户输入需求（阶段 4–5 修复波 Track 6）：`errors` 非空时把上一轮校验错误逐条带回，
 * 并要求模型"改对、不许删"（评审 C1 第 3、4 条）。
 */
export function buildUserPrompt(
  requirement: string,
  options?: { id?: string; title?: string; templateType?: 'primary' | 'secondary' },
  errors?: string[],
): string {
  const idHint = options?.id ? `\n指定页面 ID: ${options.id}` : ''
  const titleHint = options?.title ? `\n指定页面标题: ${options.title}` : ''
  const templateHint = options?.templateType ? `\n指定骨架类型: ${options.templateType}` : ''
  const base = `请根据以下业务需求生成页面配置 JSON：\n${requirement}${idHint}${titleHint}${templateHint}`
  if (!errors || errors.length === 0) return base
  return `${base}

### 上一轮生成的配置没有通过结构校验，请逐条修正后重新输出完整 JSON
${errors.join('\n')}

要求：
- 逐条改对上面每一个问题（事件名对照该楼层「支持事件」清单，楼层类型对照可用楼层清单，参数按 JSON Schema 补齐）；
- 完整输出修正后的整份页面 JSON，不要只输出 diff；
- 不要通过删除楼层/事件/参数来绕过校验。`
}
