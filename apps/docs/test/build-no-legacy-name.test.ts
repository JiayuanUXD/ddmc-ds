// 解耦修复轮 1（评审 I-4）：文档站的构建产物里不再出现旧仓库名。
// 治理记录（governance/decisions/*.json）里已接受例外的标题、摘要是历史原文，原样保留、不改；文档站只取结构化
// 字段（见 scripts/governance-decisions-plugin.ts），页面上的说明用文档站自己的数据（src/data/exception-notes.ts）。
// 这里真跑一次生产构建（与 `pnpm docs:build` 同一份 vite.config.ts，输出到临时目录），逐个读产物里的文本文件。
// 内联图片/字体的 base64 里偶然拼出这四个字母不算（判定：命中处前后都是连续 200 个以上的 base64 字符）。
// 测试环境下构建（NODE_ENV=test）会把源文件的绝对路径写进 JSX 调试信息；检出目录本身的名字不属于仓库内容，
// 比对前先把仓库根目录的绝对路径换成占位符（`pnpm docs:build` 的正式产物里没有这些路径）。
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
// 旧仓库名按字符拼出来，免得 tools/structure 的解耦守卫命中这份测试
const NAME_RE = new RegExp(['d', 'd', 'd', 's'].join(''), 'gi')
const TEXT_EXT = /\.(?:js|mjs|css|html|json|txt|svg|map)$/
const BASE64_CHAR = /[A-Za-z0-9+/=]/

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

/** 命中处前后各数一段连续的 base64 字符；两边加起来超过 200 个就当作内联资源里的偶然组合 */
function insideBase64(text: string, index: number, length: number): boolean {
  let start = index
  while (start > 0 && BASE64_CHAR.test(text[start - 1]!)) start--
  let end = index + length
  while (end < text.length && BASE64_CHAR.test(text[end]!)) end++
  return end - start >= 200
}

describe('文档站构建产物不出现旧仓库名', () => {
  it('dist 里的 js/css/html/json/txt/svg 文件都不含旧仓库名（内联资源 base64 里的偶然组合除外）', async () => {
    const docsBuild = await buildDocs(APP_ROOT)
    try {
      const files = walk(docsBuild.outDir).filter((f) => TEXT_EXT.test(f))
      expect(files.length, '产物里应该有文本文件').toBeGreaterThan(10)
      const offenders: string[] = []
      for (const file of files) {
        const text = readFileSync(file, 'utf8').split(REPO_ROOT).join('<仓库根>/')
        for (const m of text.matchAll(NAME_RE)) {
          if (insideBase64(text, m.index!, m[0].length)) continue
          offenders.push(`${relative(docsBuild.outDir, file)}: …${text.slice(Math.max(0, m.index! - 40), m.index! + 40)}…`)
        }
      }
      expect(offenders.slice(0, 20), `共 ${offenders.length} 处`).toEqual([])
    } finally {
      docsBuild.dispose()
    }
  }, 120000)
})
