// 阶段 1 的动态待确认项：暂定设计变量清单（tokens.provisional）。
// 与 rules.figmaWriteback、conventions.namingRevision 那两条固定文案不同，这一条的
// summary/detail 必须反映 packages/tokens 的真实构建产物——阶段 2 普查复核会不断改变
// provisional 的数量与名单，写死一份静态列表会很快过期。因此在这里单独放一个运行时
// 读取函数：每次 `pnpm governance seed --phase 1`（内部用 tsx 重新执行 cli.ts）都会重新
// 读一遍 packages/tokens/dist/tokens.json，取当时的真实数据。
//
// 找不到清单（比如还没跑过 pnpm tokens:build）时抛中文错误，错误文案与
// packages/page/scripts/manifest.ts 的 loadTokenManifest 保持一致，避免同一种失败在
// 仓库里有两种不同的提示。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PendingItem } from './pending.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** packages/tokens 构建产物中设计变量清单的相对路径（相对仓库根目录） */
export const TOKENS_MANIFEST_REL = 'packages/tokens/dist/tokens.json'

// 只声明本文件用得到的字段；完整形状见 @ddmc-ds/tokens 的构建脚本与
// packages/page/scripts/manifest.ts 的 TokenEntry（那边同样是按需复制，不建立包依赖）。
interface TokenManifestEntry {
  path: string
  provisional: boolean
}
interface TokenManifest {
  tokens: TokenManifestEntry[]
}

function loadTokenManifest(root: string): TokenManifest {
  const file = join(root, TOKENS_MANIFEST_REL)
  if (!existsSync(file)) throw new Error(`找不到设计变量清单：${file}，请先运行 pnpm tokens:build`)
  return JSON.parse(readFileSync(file, 'utf8')) as TokenManifest
}

/** 读取当前标记为 provisional: true 的设计变量路径，按字母序排列 */
export function loadProvisionalPaths(root: string = REPO_ROOT): string[] {
  const manifest = loadTokenManifest(root)
  return manifest.tokens.filter((t) => t.provisional).map((t) => t.path).sort()
}

/** 构造阶段 1 的 tokens.provisional 待确认项：summary 写数量，detail 按行列出全部路径 */
export function buildTokensProvisionalItem(root: string = REPO_ROOT): PendingItem {
  const paths = loadProvisionalPaths(root)
  return {
    id: 'tokens.provisional',
    phase: 1,
    kind: 'scale',
    title: '暂定设计变量',
    summary:
      `阶段 0 的真实普查因等待设计负责人提供 Figma 令牌尚未执行（任务被阻塞），阶段 1 全部设计变量先取旧仓库 ddds 的值作为暂定值：` +
      `当前 packages/tokens 共 ${paths.length} 个设计变量标记为 provisional: true。阶段 2 用普查结果逐项复核取值后清除该标记；` +
      `因为组件只引用设计变量、不直接写值，复核不需要改动组件代码。完整名单见 detail。`,
    ref: TOKENS_MANIFEST_REL,
    detail: paths.join('\n'),
  }
}
