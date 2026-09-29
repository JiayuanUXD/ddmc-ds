// 使用规则（rules.md）渲染（裁决 P27）：放在「使用规则」二级标题之下，所以
// - 开头的一级标题是文档标题（如「按钮（Button）使用规则」），与这个二级标题重复，去掉；
// - 二级标题降为三级、三级降为四级，更深的依次下降一级，最多到六级；不在开头的一级标题当二级处理；
// - 每个标题按出现顺序带一个 id：rules-1、rules-2……（每次渲染都从 1 开始），三、四级标题进本页目录（layout/Toc.tsx）。
// 都在 marked 的 token 流上做，不用文本正则。
import { Marked, walkTokens } from 'marked'
import type { Tokens } from 'marked'

type RulesHeading = Tokens.Heading & { rulesId?: string }

const rulesMarked = new Marked({
  hooks: {
    // 这一次渲染的整份 token 在这里处理：编号是这个函数里的局部变量，每次调用都从头数。Marked 实例是模块级共享的，
    // 编号不能放在实例外面的闭包里，否则会在不同组件、不同次渲染之间一路累加下去
    processAllTokens(tokens) {
      const first = tokens.findIndex((token) => token.type !== 'space')
      const lead = tokens[first]
      if (lead?.type === 'heading' && (lead as Tokens.Heading).depth === 1) tokens.splice(first, 1)
      let serial = 0
      walkTokens(tokens, (token) => {
        if (token.type !== 'heading') return
        const heading = token as RulesHeading
        heading.depth = Math.min(Math.max(heading.depth, 2) + 1, 6)
        serial += 1
        heading.rulesId = `rules-${serial}`
      })
      return tokens
    },
  },
  renderer: {
    heading(token) {
      const { tokens, depth, rulesId } = token as RulesHeading
      return `<h${depth} id="${rulesId}">${this.parser.parseInline(tokens)}</h${depth}>\n`
    },
  },
})

export function renderRulesMarkdown(markdown: string): string {
  return rulesMarked.parse(markdown, { async: false })
}
