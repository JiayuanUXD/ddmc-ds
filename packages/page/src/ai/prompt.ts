import { poolSchemas, encodeSchemaKeys, SCHEMA_KEY_CODES, SCHEMA_TYPE_CODES, SCHEMA_BOUND_CODES } from './schema-pool.js'
import { assetDir } from './assets.js'
import type { AIContext } from './context.js'

/**
 * 系统提示词字数上限（接手 T6 原定 80,000，按 DeepSeek 64K 上下文保守换算；2026-11-25 设计负责人确认方案 B，
 * 随 App 全链路页面与楼层扩充上调至 200,000，按 128K+ 上下文模型预留用户提示与输出余量）。
 * 超预算时的压缩顺序：① 规则摘要上限 600→300；② 清单 JSON Schema 去掉 `$schema`、`additionalProperties: false`
 * 与和 label 相同的 `description`；③ 组件清单只留名字与中文名；④ 示例入参里的 `data:` URI（内嵌 SVG 占位图）换成短标记
 * `SAMPLE_IMAGE_MARKER`，并在提示词里写明图片一律写 `{"$asset": "…"}`（接手 T9 修复轮 1 主会话批准；只作用于提示词，
 * 不改契约数据、清单与文档站）。仍超就停下汇报，不删参数定义与事件名。
 */
export const SYSTEM_PROMPT_MAX_CHARS = 200_000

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

/**
 * 把「带默认值的参数」从 JSON Schema 的 `required` 里拿掉，其余原样保留，不改动传入对象。
 *
 * 为什么：契约的 JSON Schema 是 zod 的**输出** schema，带 `.default()` 的字段在输出里一定有值，所以也被列进 `required`；
 * 可页面配置里这些字段完全可以不传（校验时由 zod 补上默认值）。结果是 agent 被告知一堆「必填」，其实没有一个必须写：
 * 2026-12-03 盘点 97 个楼层的 396 个顶层必填项里有 259 个（65%）带默认值，`CartAmountDetail` 列了 13 个必填，实际只有 `thumbs` 一个。
 * 为了满足「必填」，模型只能编造金额、文案之类的值。文档站的参数表早就这样处理（`isRequired`：在 required 里且没有默认值才算必填）。
 * 递归处理嵌套对象、数组元素与 anyOf；某个对象拿掉后 `required` 变空就整个去掉这个键。
 */
export function dropDefaultedRequired(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(dropDefaultedRequired)
  if (!node || typeof node !== 'object') return node
  const record = node as Record<string, unknown>
  const properties = record.properties
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    if (key === 'required' && Array.isArray(value) && properties && typeof properties === 'object') {
      const props = properties as Record<string, unknown>
      const kept = value.filter((name) => {
        const prop = typeof name === 'string' ? props[name] : undefined
        return !(prop && typeof prop === 'object' && 'default' in (prop as Record<string, unknown>))
      })
      if (kept.length > 0) out[key] = kept
      continue
    }
    out[key] = dropDefaultedRequired(value)
  }
  return out
}

/** 压缩第 ④ 步：示例入参里内嵌占位图（data: URI）的替换标记 */
export const SAMPLE_IMAGE_MARKER = '<示例图片>'

/**
 * 压缩第 ④ 步（接手 T9 修复轮 1）：序列化示例入参，字符串值以 `data:` 开头的（placeholderImage 生成的内嵌 SVG，每张约 450 字）
 * 换成 `SAMPLE_IMAGE_MARKER`。不改动传入对象。
 */
export function stringifySampleProps(props: unknown): string {
  return JSON.stringify(props, (_key, value) => (typeof value === 'string' && value.startsWith('data:') ? SAMPLE_IMAGE_MARKER : value))
}

/** 「可用图片」一节的使用规则（接手 T15 修复；测试钉住原文） */
export const ASSET_CATALOG_RULE =
  '图片只能从这里选，写成 {"$asset": "<路径>"}；没有合适的图就不传可选图片字段（必填的图片字段选内容最接近的一张）。不要编造路径，也不要省略目录。'

/** subject 为空的图片在清单里的写法 */
export const DECORATIVE_ASSET_LABEL = '装饰图'

/**
 * 「可用图片」一节（接手 T15 修复）：按目录分组，每组一个 `#### <目录>/` 小标题，每件一行 `- <路径>｜<内容>`。
 * 清单来自 `context.assets`（构建上下文时从 PROVENANCE.json 读取），这里不写任何具体路径。
 */
export function formatAssetCatalog(context: AIContext): string {
  if (context.assets.length === 0) {
    return '（没有读到 content/assets/PROVENANCE.json：当前没有可用图片，不要写 $asset，可选图片字段不传）'
  }
  const groups = new Map<string, string[]>()
  for (const asset of context.assets) {
    const dir = assetDir(asset.path)
    const lines = groups.get(dir) ?? []
    lines.push(`- ${asset.path}｜${asset.subject ?? DECORATIVE_ASSET_LABEL}`)
    groups.set(dir, lines)
  }
  const body = [...groups.entries()].map(([dir, lines]) => `#### ${dir ? `${dir}/` : '（根目录）'}\n${lines.join('\n')}`).join('\n')
  return `${ASSET_CATALOG_RULE}\n${body}`
}

/**
 * 事件绑定规则 P9（接手整修 B，T15 修复报告疑虑 2：真实生成的页面里有只弹 toast 的绑定，如「已加入购物车」「签到成功，积分 +5」）。
 * 测试钉住原文；校验侧对应 validate.ts 的 E_TOAST_ONLY。
 */
export const EVENT_BINDING_RULE =
  '每条事件绑定至少要有一个真实动作：navigate（跳到下方「可跳转的页面」里的页面 id；没有对应页面时写中文页名，如 "搜索结果页"）、' +
  'openOverlay（打开本页 overlays 里声明的浮层）、set / increment / toggle（改本页 vars 里声明的变量）或 setState。' +
  'toast 只能作为真实动作的附带提示，而且不能宣称没有发生的结果（没有真的改变量就不许写「已加入购物车」「签到成功」之类）；只弹 toast 的绑定会报 E_TOAST_ONLY。' +
  '没有去向的事件不绑定（on 里不写这个事件，楼层会渲染成不可交互）。'

/** 「可跳转的页面」一节（接手整修 B）：来自 `context.pages`（构建上下文时读内容目录的 pages/），这里不写任何具体页面 id */
export function formatPageCatalog(context: AIContext): string {
  if (context.pages.length === 0) return '（内容目录里还没有页面：navigate.to 写中文页名）'
  return context.pages.map((p) => `- \`${p.id}\`${p.title ? `（${p.title}）` : ''}`).join('\n')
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
        `- **${t.type}**（${t.label} / ${t.name}）：${t.summary}\n  支持插槽: ${t.slots.join(', ')}\n  默认入参: ${stringifySampleProps(t.sampleProps)}`,
    )
    .join('\n')

  const pooled = poolSchemas(Object.fromEntries(Object.values(context.blocks).filter(b => b.propsSchema).map(b => [b.name, compactSchema(dropDefaultedRequired(b.propsSchema))])))
  const blockList = Object.values(context.blocks)
    .map((b) => {
      const eventsStr = b.events.length > 0 ? b.events.map((e) => `${e.name}（${e.label}）`).join(', ') : '无'
      const lines = [`- **${b.name}**（${b.label}）：${b.summary}`, `  支持插槽: [${b.slots.join(', ')}]`, `  支持事件: ${eventsStr}`]
      // 参数定义（阶段 4–5 修复波 Track 6，评审 C1 第 2 条）：来自 dist-manifest/blocks.json 的
      // JSON Schema，让模型知道每个字段的类型/枚举/必填，而不是靠猜。清单缺失时退化为只给示例入参。
      if (b.propsSchema) lines.push(`  参数结构（JSON Schema）: ${JSON.stringify(encodeSchemaKeys(pooled.schemas[b.name]))}`)
      else lines.push(`  示例入参: ${stringifySampleProps(b.sampleProps)}`)
      // 使用规则（接手 T6，评审 C1 第 2 条）：rules.md 的「什么时候用」「常见误用」摘要
      if (b.rulesExcerpt) lines.push(`  使用规则摘要: ${indent(b.rulesExcerpt, '    ')}`)
      return lines.join('\n')
    })
    .join('\n')

  const componentList =
    context.components.length > 0
      ? context.components
          // 压缩第 ③ 步（接手 T8 启用：T7 遗留小项给 CouponList/CartHeader 补事件与字段后，提示词 80,036 字超出上限）：
          // 组件清单只留名字与中文名；组件只用来理解楼层，楼层的参数定义、事件名与使用规则摘要都不受影响
          .map((c) => `- **${c.name}**（${c.label}）`)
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
   - 图片：页面配置里图片一律写 \`{"$asset": "…"}\`（\`content/assets/\` 下的相对路径，**只能**取下方「可用图片」清单里的路径）；下方示例入参里的 \`"${SAMPLE_IMAGE_MARKER}"\` 只表示这里放一张图，不要照抄
   - \`on\`: 事件监听对象，键必须是该组件支持的事件名，值必须是动作对象数组（规则见下方「事件绑定规则」），例如：
     \`"on": { "<事件名>": [{ "action": "navigate", "to": "<页面 id>" }] }\`

### 强约束准则（Violations will fail validation）
- **格式约束**：严禁输出任何 Markdown 标记（不要使用 \`\`\`json 或 \`\`\` 包装），只输出纯合法的 JSON 字符串。
- **命名约束**：页面 \`id\` 必须是 kebab-case；楼层 \`id\` 必须是 camelCase。
- **插槽约束**：吸底栏组件（BottomActionBar、CheckoutPayBar、CartSettleBar）**必须**且只能放在 \`footer\` 插槽中，不可放入 \`content\` 插槽。
- **动作约束**：只允许使用下方声明的系统动作，不可编造其它动作名。
- **事件名约束**：\`on\` 的键**只能**取上方该楼层「支持事件」里列出的名字，一个字都不能差；没有列出事件的楼层不要写 \`on\`。
- **禁止删除**（修复轮尤其重要）：收到上一轮的校验错误时，**不允许**通过删除楼层、删除事件、删除参数来让校验通过；必须把出错的那一项改成正确的名字/结构。删除内容会被视为生成失败。唯一的例外是 E_TOAST_ONLY：这条绑定确实没有去向时，可以只删掉 on 里的这一个事件（楼层与参数保留）。
- **事件绑定规则（P9）**：${EVENT_BINDING_RULE}

### 可用页面骨架（Templates）
${templateList}

### 共享参数定义（JSON Schema $defs）
为避免重复，参数结构使用无损编码：短键按 ${JSON.stringify(SCHEMA_KEY_CODES)} 还原，边界键按 ${JSON.stringify(SCHEMA_BOUND_CODES)} 还原；边界值 +safe/-safe 分别表示 ±9007199254740991；type 的短值按 ${JSON.stringify(SCHEMA_TYPE_CODES)} 还原；以 ~~ 开头的键去掉一个 ~。所有 #/$defs/ 引用按下表递归展开（包括 properties 映射中的引用）后才是完整 JSON Schema。只压缩传输写法，字段、必填、枚举、默认值与说明全部保留：
${JSON.stringify(encodeSchemaKeys(pooled.definitions))}

### 可用业务楼层（Blocks）
${blockList}

### 可用组件（只用来理解楼层；页面配置里只能写楼层）
${componentList}

### 可用动作列表（Actions）
${actionList}

### 可跳转的页面（navigate.to 优先写这里的 id）
${formatPageCatalog(context)}

### 可用图片（content/assets）
${formatAssetCatalog(context)}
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
- 逐条改对上面每一个问题（事件名对照该楼层「支持事件」清单，楼层类型对照可用楼层清单，参数按 JSON Schema 补齐，图片路径从「可用图片」清单或该条给出的候选里选；E_TOAST_ONLY 给这条绑定补一个真实动作，确实没有去向就只删掉这一个事件）；
- 完整输出修正后的整份页面 JSON，不要只输出 diff；
- 不要通过删除楼层/事件/参数来绕过校验。`
}
