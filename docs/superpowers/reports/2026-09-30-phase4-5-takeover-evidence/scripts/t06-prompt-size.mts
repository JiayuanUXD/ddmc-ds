// 接手 T6：量系统提示词字数与各节大小（只读，不调用大模型）。
// 用法（在仓库根目录先 pnpm manifest）：pnpm --filter @ddmc-ds/page exec tsx ../../docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t06-prompt-size.mts [清单目录]
import { loadAIContext } from '../../../../../packages/page/src/ai/context.ts'
import { SYSTEM_PROMPT_MAX_CHARS, buildSystemPrompt } from '../../../../../packages/page/src/ai/prompt.ts'

const ctx = loadAIContext(process.argv[2])
const p = buildSystemPrompt(ctx)
const heads = ['### 可用页面骨架', '### 可用业务楼层', '### 可用组件', '### 可用动作列表']
console.log(`系统提示词 ${p.length} 字，上限 SYSTEM_PROMPT_MAX_CHARS=${SYSTEM_PROMPT_MAX_CHARS}，余量 ${SYSTEM_PROMPT_MAX_CHARS - p.length}`)
for (let i = 0; i < heads.length; i++) {
  const start = p.indexOf(heads[i]!)
  const end = i + 1 < heads.length ? p.indexOf(heads[i + 1]!) : p.length
  console.log(`  ${heads[i]}：${end - start} 字`)
}
console.log(`楼层 ${Object.keys(ctx.blocks).length} 个（有参数定义 ${Object.values(ctx.blocks).filter((b) => b.propsSchema).length} 个，有使用规则摘要 ${Object.values(ctx.blocks).filter((b) => b.rulesExcerpt).length} 个）；组件 ${ctx.components.length} 个（有使用规则摘要 ${ctx.components.filter((c) => c.rulesExcerpt).length} 个）`)
console.log(`缺少的清单：${ctx.missingManifests?.join('、') ?? '无'}`)
