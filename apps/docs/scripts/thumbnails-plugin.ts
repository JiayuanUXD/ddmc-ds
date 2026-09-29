// 组件总览缩略图（方案 §5.1）：契约名 → 它第一个示例的截图基准图（相对仓库根）。路径规则与三个包的
// 截图完整性测试一致：packages/ui/test/screenshot-completeness.test.ts（antd 封装组件在
// screenshot-registry.ts 登记的文件里，其余在 components.test.tsx）、packages/biz 的 components.test.tsx、
// packages/blocks 的 blocks.test.tsx（骨架用 template-<注册表键> 前缀）。找不到图直接报错（方案 §13）。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { extractDemoSources } from './demo-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const THUMBNAILS_VIRTUAL_ID = 'virtual:ddmc-thumbnails'
const RESOLVED_ID = '\0' + THUMBNAILS_VIRTUAL_ID
const SCREENSHOT_SUFFIX = '-chromium-darwin.png'

export async function resolveThumbnailPaths(repoRoot: string): Promise<Record<string, string>> {
  const { all, templateKeyByName } = await loadNodeContracts()
  const registry = (await tsImport(pathToFileURL(join(repoRoot, 'packages/ui/test/screenshot-registry.ts')).href, import.meta.url)) as {
    ANTD_WRAPPER_SCREENSHOT_FILES: Record<string, string>
  }
  const result: Record<string, string> = {}
  for (const contract of all) {
    const kebab = contract.source.split('/').at(-1)!
    const demosFile = join(repoRoot, contract.source, `${kebab}.demos.tsx`)
    const [first] = extractDemoSources(readFileSync(demosFile, 'utf8'), demosFile)
    if (!first) throw new Error(`${contract.name} 没有示例，无法生成缩略图`)
    const templateKey = templateKeyByName.get(contract.name)
    const rel =
      contract.layer === 'ui'
        ? `packages/ui/test/browser/__screenshots__/${registry.ANTD_WRAPPER_SCREENSHOT_FILES[contract.name] ?? 'components.test.tsx'}/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
        : contract.layer === 'biz'
          ? `packages/biz/test/browser/__screenshots__/components.test.tsx/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
          : `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/${templateKey ? `template-${templateKey}` : kebab}-${first.name}${SCREENSHOT_SUFFIX}`
    if (!existsSync(join(repoRoot, rel))) throw new Error(`${contract.name} 的缩略图基准图不存在：${rel}`)
    result[contract.name] = rel
  }
  return result
}

export function thumbnailsPlugin(): Plugin {
  return {
    name: 'ddmc-docs-thumbnails',
    resolveId(id) {
      if (id === THUMBNAILS_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      return `export const thumbnailPaths = ${JSON.stringify(await resolveThumbnailPaths(REPO_ROOT))}\n`
    },
  }
}
