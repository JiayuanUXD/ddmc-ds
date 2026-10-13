// 文档站自身页面只用 docs-* 颜色（方案 §4）：语义颜色工具类与 var(--color-*) 在深色外壳里不会变色，
// 一旦混用就会出现"一半深一半浅"。src/preview/** 是 iframe 里的组件预览（组件暗黑模式 D5 起跟着外壳的深浅色，用组件自己的语义颜色），不在检查范围内。
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const SEMANTIC_COLOR_CLASS =
  /(?<![\w-])(?:text-(?:primary|secondary|tertiary|brand|inverse|disabled)|bg-(?:card|page|brand-subtle|brand|mask)|border-(?:default|subtle|brand)|icon-(?:primary|secondary|tertiary|brand|inverse))(?![\w-])/
const SEMANTIC_COLOR_VAR = /var\(--color-/

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (full !== join(SRC, 'preview')) sourceFiles(full, out)
    } else if (/\.(tsx?|css)$/.test(entry.name)) out.push(full)
  }
  return out
}

describe('文档站自身页面只用 docs-* 颜色（方案 §4）', () => {
  for (const file of sourceFiles(SRC)) {
    it(relative(SRC, file), () => {
      const hits = readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) => (SEMANTIC_COLOR_CLASS.test(line) || SEMANTIC_COLOR_VAR.test(line) ? [`${i + 1}: ${line.trim()}`] : []))
      expect(hits, '改用 docs-* 颜色类或 --docs-color-* 变量').toEqual([])
    })
  }
})
