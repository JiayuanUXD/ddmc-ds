// check-pages：校验 content/pages/*/page.json（阶段方案 §6，任务 9 需求 3）。
// 用真实注册表（@ddmc-ds/blocks/contracts 的 blockContracts/templateContracts）与真实内容
// （@ddmc-ds/page/node 的 loadContent）跑 validatePage，逐条打印「页面 id  编号  位置  说明（建议）」，
// 有 E_ 级别问题时退出码 1。
//
// 本脚本用纯 tsx/node 跑，不经过 Vite（裁决 1）：只导入 node 安全入口
// （@ddmc-ds/page/core、@ddmc-ds/page/node、@ddmc-ds/blocks/contracts），不导入任何包的主入口。
//
// 用法：pnpm check:pages [--root <content 目录>]（默认仓库根目录下的 content/）
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import type { ContractRegistry } from '@ddmc-ds/page/core'
import { isPlainObject, validatePage } from '@ddmc-ds/page/core'
import type { Issue } from '@ddmc-ds/page/core'
import { loadContent } from '@ddmc-ds/page/node'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'

/** packages/page/scripts/ 向上 3 层是仓库根目录（与 tools/figma/src/paths.ts 的约定一致） */
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

function parseArgs(argv: string[]): { root: string } {
  let root = join(REPO_ROOT, 'content')
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1] !== undefined) {
      root = argv[i + 1]!
      i++
    }
  }
  return { root }
}

interface PageFile {
  id: string
  file: string
}

/** content/pages/<id>/page.json：每个直接子目录若含 page.json 就算一个页面，id 取目录名 */
function findPageFiles(pagesDir: string): PageFile[] {
  if (!existsSync(pagesDir)) return []
  const out: PageFile[] = []
  for (const entry of readdirSync(pagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(pagesDir, entry.name, 'page.json')
    if (existsSync(file)) out.push({ id: entry.name, file })
  }
  return out.sort((a, b) => a.id.localeCompare(b.id))
}

function formatIssue(pageId: string, issue: Issue): string {
  const path = issue.path === '' ? '(根)' : issue.path
  const hint = issue.hint ? `（建议：${issue.hint}）` : ''
  return `${pageId}  ${issue.code}  ${path}  ${issue.message}${hint}`
}

/** 读 file 并 JSON.parse；格式错误时返回 null 而不是让原始的 SyntaxError 冒出去（任务 9 fix round 1 #3：
 * 一个页面的 JSON 写错了不该让整个 check-pages 崩溃、印一截 JS 堆栈，其余页面也应该继续检查）。 */
function readPageConfig(file: string, id: string, out: Output): unknown | null {
  const text = readFileSync(file, 'utf8')
  try {
    return JSON.parse(text)
  } catch (e) {
    out.log(`${id}  E_JSON  ${file}  页面配置不是合法的 JSON：${(e as Error).message}`)
    return null
  }
}

export function main(argv: string[], out: Output = console): number {
  try {
    const { root } = parseArgs(argv)
    const pageFiles = findPageFiles(join(root, 'pages'))

    if (pageFiles.length === 0) {
      out.log(`没有找到页面（${join(root, 'pages')}）。`)
      return 0
    }

    const registry: ContractRegistry = { blocks: blockContracts, templates: templateContracts }
    const content = loadContent(root)
    // E_TOKEN_PATH（阶段 3 修复轮 Track D，final-review.md I4）：check-pages 是纯 node 脚本，可以
    // 安全读取精简设计变量清单——与 `pnpm manifest` 读 `tokens.json` 的理由一样，这里读的是
    // `@ddmc-ds/tokens/manifest` 的 node 专属 `loadLiteTokenManifest`，不会牵连到任何浏览器 bundle
    // （`validate.ts` 本身仍然保持无 `node:fs`，见该文件 `validatePage` 的参数注释）。清单缺失
    // （忘记先 `pnpm tokens:build`）时的报错走下面统一的 catch，与 `pnpm manifest` 的失败模式一致。
    const tokenManifest = loadLiteTokenManifest()

    let errorCount = 0
    let warningCount = 0
    let pagesWithError = 0

    for (const { id, file } of pageFiles) {
      const config = readPageConfig(file, id, out)
      if (config === null) {
        errorCount++
        pagesWithError++
        continue
      }
      // E_PAGE_ID（final-fix D6）：page.json 的 id 字段必须与它所在的目录名一致——目录名是
      // content/pages/<id>/ 这份路径约定本身认定的 id，页面配置自己又声明了一遍，两者一旦对不上，
      // "这个页面到底是哪个 id" 会因为看的是文件系统还是页面 JSON 而给出不同答案（导出产物目录名、
      // $mock 引用里出现的路径都以目录名为准，manifest/文档站按 JSON 的 id 分组，一旦不一致会
      // 悄悄错位）。只在 id 字段确实是字符串且不一致时报错；不是字符串/缺失属于结构错误，
      // 交给下面的 validatePage 走 E_SCHEMA。
      const declaredId = isPlainObject(config) ? config.id : undefined
      if (typeof declaredId === 'string' && declaredId !== id) {
        out.log(`${id}  E_PAGE_ID  ${file}  页面配置里的 id「${declaredId}」与所在目录名「${id}」不一致，请改成一致（建议以目录名为准）`)
        errorCount++
        pagesWithError++
        continue
      }
      const issues = validatePage(config, registry, content, tokenManifest)
      if (issues.length === 0) continue
      let pageHasError = false
      for (const issue of issues) {
        out.log(formatIssue(id, issue))
        if (issue.level === 'error') {
          errorCount++
          pageHasError = true
        } else {
          warningCount++
        }
      }
      if (pageHasError) pagesWithError++
    }

    if (errorCount > 0) {
      out.error(`共 ${errorCount} 个错误、${warningCount} 个警告，涉及 ${pageFiles.length} 个页面中的 ${pagesWithError} 个。`)
      return 1
    }
    if (warningCount > 0) {
      out.log(`检查了 ${pageFiles.length} 个页面，没有错误，共 ${warningCount} 个警告。`)
      return 0
    }
    out.log(`检查了 ${pageFiles.length} 个页面，没有发现问题。`)
    return 0
  } catch (e) {
    out.error(`出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)))
}
