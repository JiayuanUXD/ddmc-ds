// SDK 楼层目录里「使用规则」一栏（BlockIndexEntry.rules）的取法。
//
// 以前这里把 rules.md 折叠空白后直接截前 300 个字：前 300 字几乎都是标题、「组件状态：draft」和 Figma 出处，
// 真正告诉 agent 什么时候该用、什么时候不该用的「什么时候用」「常见误用」两节在后面，被整段截掉了。
// 现在和仓库自己的 AI 生成（packages/page/src/ai/context.ts）用同一个 rulesExcerpt：
// 优先取这两节（每节最多 BLOCK_RULES_EXCERPT_LIMIT 字），两节都没有时才取一级标题后的第一段正文。
import { BLOCK_RULES_EXCERPT_LIMIT, rulesExcerpt } from '@ddmc-ds/page/ai'

/** 楼层清单（dist-manifest/blocks.json）里的一项：rules 是 rules.md 全文，source 是楼层所在目录 */
export interface ManifestBlockRules {
  rules?: string | null
  source?: string
}

export function sdkBlockRules(block: ManifestBlockRules): string {
  return rulesExcerpt(block.rules, block.source ?? '', BLOCK_RULES_EXCERPT_LIMIT)
}
