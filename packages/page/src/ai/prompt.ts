import type { AIContext } from './context.js'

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
      return `- **${b.name}**（${b.label}）：${b.summary}\n  可用插槽: [${b.slots.join(', ')}]\n  支持事件: ${eventsStr}`
    })
    .join('\n')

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

### 可用页面骨架（Templates）
${templateList}

### 可用业务楼层（Blocks）
${blockList}

### 可用动作列表（Actions）
${actionList}
`
}

/**
 * 格式化用户输入需求
 */
export function buildUserPrompt(requirement: string, options?: { id?: string; title?: string }): string {
  const idHint = options?.id ? `\n指定页面 ID: ${options.id}` : ''
  const titleHint = options?.title ? `\n指定页面标题: ${options.title}` : ''
  return `请根据以下业务需求生成页面配置 JSON：\n${requirement}${idHint}${titleHint}`
}
