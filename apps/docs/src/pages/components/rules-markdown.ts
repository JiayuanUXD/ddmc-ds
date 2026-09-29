// 使用规则（rules.md）渲染：放在「使用规则」二级标题之下，所以文档里的一级标题降为三级、二级降为四级，
// 以此类推（最多到六级）。三级标题会进入本页目录。
import { Marked } from 'marked'

const rulesMarked = new Marked({
  renderer: {
    heading({ tokens, depth }) {
      const level = Math.min(depth + 2, 6)
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`
    },
  },
})

export function renderRulesMarkdown(markdown: string): string {
  return rulesMarked.parse(markdown, { async: false })
}
