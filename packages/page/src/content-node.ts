// 页面内容加载（任务 9）：node 安全（只用 node:fs/node:path），从 `@ddmc-ds/page/core` 导出
// （src/core.ts），供 check-pages/manifest 这类纯 tsx 脚本使用，也是 PageView 预览/导出时
// ContentSource 的默认实现。
//
// 目录约定（共享接口 D）：<root>/mocks/*.json 每个文件是一个 $mock 顶层键（文件名去扩展名）；
// <root>/assets/** 是 $asset 引用的相对路径根。<root> 通常是仓库根目录下的 content/。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { ContentSource } from './refs.js'

/**
 * 读取 <root>/mocks/*.json 拼成 mocks（键为文件名去掉 .json 后缀）；assetUrl 检查
 * <root>/assets/<path> 是否为一个存在的文件，存在则返回相对路径 "assets/<path>"，否则 undefined
 * （校验器/PageView 据此报 E_ASSET_MISSING，不在这里抛异常）。
 *
 * mocks/assets 目录任一不存在都不报错——一个还没建 content/ 目录的新包/测试夹具应该得到一个
 * "空但可用" 的 ContentSource，而不是在加载阶段就崩溃。
 */
export function loadContent(root: string): ContentSource {
  const mocksDir = join(root, 'mocks')
  const assetsDir = join(root, 'assets')

  const mocks: Record<string, unknown> = {}
  if (existsSync(mocksDir)) {
    for (const entry of readdirSync(mocksDir)) {
      if (!entry.endsWith('.json')) continue
      const name = entry.slice(0, -'.json'.length)
      mocks[name] = JSON.parse(readFileSync(join(mocksDir, entry), 'utf8'))
    }
  }

  return {
    mocks,
    assetUrl: (path: string): string | undefined => {
      const full = join(assetsDir, path)
      if (!existsSync(full) || !statSync(full).isFile()) return undefined
      return `assets/${path}`
    },
  }
}
