// 阶段 1 的动态待确认项：暂定设计变量清单（tokens.provisional）。
// 与 rules.figmaWriteback、conventions.namingRevision 那两条固定文案不同，这一条的
// summary/detail 必须反映 packages/tokens 的真实构建产物——阶段 2 普查复核会不断改变
// provisional 的数量与名单，写死一份静态列表会很快过期。因此在这里单独放一个运行时
// 读取函数：每次 `pnpm governance seed --phase 1`（内部用 tsx 重新执行 cli.ts）都会重新
// 读一遍 packages/tokens/dist/tokens.json，取当时的真实数据。
//
// 找不到清单（比如还没跑过 pnpm tokens:build）或格式不对时抛中文错误：读取与校验统一交给
// `@ddmc-ds/tokens/manifest` 的 `loadTokenManifest()`（阶段 2 任务 4 需求 4），不再自己
// JSON.parse + 声明一份按需复制的 TokenManifest 类型——这里此前的报错文案与
// packages/page/scripts/manifest.ts 手写的版本凑巧一致，现在改成两边都调同一个函数，
// 不会再出现"同一种失败、仓库里两种提示"的情况。
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTokenManifest } from '@ddmc-ds/tokens/manifest'
import type { PendingItem } from './pending.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** packages/tokens 构建产物中设计变量清单的相对路径（相对仓库根目录） */
export const TOKENS_MANIFEST_REL = 'packages/tokens/dist/tokens.json'

/** 读取当前标记为 provisional: true 的设计变量路径，按字母序排列。
 * app 级别（文档站/导出查看器自用，阶段 2 任务 4 需求 1）不计入这份待确认名单——它们不对应任何
 * Figma 节点，不需要设计负责人逐条复核取值，即便源文件里仍标了 provisional: true。
 * 已弃用的变量（fix round 1 问题 4）同样不计入：它的取值就是替代变量的取值（构建期已校验两者
 * 一致，见 build.ts），替代变量本身该不该复核跟它是不是暂定无关，弃用变量没有必要再让设计负责人
 * 对同一个取值复核第二遍。 */
export function loadProvisionalPaths(root: string = REPO_ROOT): string[] {
  const manifest = loadTokenManifest(join(root, TOKENS_MANIFEST_REL))
  return manifest.tokens.filter((t) => t.provisional && t.tier !== 'app' && !t.deprecated).map((t) => t.path).sort()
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
