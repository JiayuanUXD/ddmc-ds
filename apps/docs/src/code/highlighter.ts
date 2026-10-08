// 代码语法高亮的高亮器（跟进计划 F5：设计负责人 2026-09-30 决定 D6，代为决定 R2）。这个模块只经 HighlightedCode.tsx（React.lazy 的动态 import() 目标）引入，
// 自己是一个按需 chunk：组件页、指南里第一次出现代码时才下载，不进首屏（test/build-lazy.test.ts 守着，并量它 gzip 后不超过 R2 的 200 KB）。
//
// 用的是 HeroUI 文档站同款的 Shiki（MIT，https://github.com/shikijs/shiki），细粒度引入：
// - shiki/core（不带全部语言与主题的打包入口）+ JavaScript 正则引擎（不下载 Oniguruma 的 WebAssembly）；
// - 只带文档站里实际出现的语言：示例代码与引入代码是 tsx，使用规则里有 tsx、ts、json，指南里有 json、bash，楼层用法片段是 json。
//   ts 借 tsx 的语法（tsx 是 ts 的超集，只为高亮再带一份 190 KB 的 typescript 语法不值得），bash/sh/shell 都是 shellscript 语法。
// - 配色用 CSS 变量主题（createCssVariablesTheme）：每个记号的颜色是 var(--docs-code-token-<类别>) 这样的占位，这里把它换成类别名，
//   由 HighlightedCode.tsx 渲染成 <span class="docs-code-token-<类别>">，颜色在样式表里取 docs.color.code-<类别>（styles/component-page.css），
//   深浅色跟着设计变量走，不在这里写颜色。
//
// 认不出的语言、高亮出错：返回 undefined，调用方照原样显示纯文本，不报错（补充说明裁定 4）。
import { createCssVariablesTheme, createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import json from 'shiki/langs/json.mjs'
import shellscript from 'shiki/langs/shellscript.mjs'
import tsx from 'shiki/langs/tsx.mjs'

/** 一个高亮分段：文字，与它的记号类别（keyword、string-expression…；正文色的没有类别） */
export interface CodeToken {
  content: string
  kind?: string
}

const THEME_NAME = 'ddmc-docs-code'
const VARIABLE_PREFIX = '--docs-code-'
/** 记号颜色 var(--docs-code-token-<类别>) → 类别 */
const TOKEN_VARIABLE = /^var\(--docs-code-token-([a-z-]+)\)$/

const highlighter = createHighlighterCoreSync({
  themes: [createCssVariablesTheme({ name: THEME_NAME, variablePrefix: VARIABLE_PREFIX, fontStyle: false })],
  langs: [tsx, json, shellscript],
  langAlias: { ts: 'tsx', typescript: 'tsx', bash: 'shellscript', sh: 'shellscript', shell: 'shellscript' },
  engine: createJavaScriptRegexEngine(),
})

/** 代码 → 按行的高亮分段（每行的分段拼起来就是那一行的原文）；认不出的语言或出错时 undefined */
export function highlight(code: string, language: string): CodeToken[][] | undefined {
  try {
    const lines = highlighter.codeToTokensBase(code, { lang: language, theme: THEME_NAME })
    return lines.map((line) => line.map((token) => ({ content: token.content, kind: TOKEN_VARIABLE.exec(token.color ?? '')?.[1] })))
  } catch {
    return undefined
  }
}
