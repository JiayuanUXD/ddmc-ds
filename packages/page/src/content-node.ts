// 页面内容加载（任务 9）：node 安全（只用 node:fs/node:path），从 `@ddmc-ds/page/core` 导出
// （src/core.ts），供 check-pages/manifest 这类纯 tsx 脚本使用，也是 PageView 预览/导出时
// ContentSource 的默认实现。
//
// 目录约定（共享接口 D）：<root>/mocks/*.json 每个文件是一个 $mock 顶层键（文件名去扩展名）；
// <root>/assets/** 是 $asset 引用的相对路径根。<root> 通常是仓库根目录下的 content/。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { isSafeAssetPath } from './refs.js'
import type { ContentSource } from './refs.js'

/**
 * 读取 <root>/mocks/*.json 拼成 mocks（键为文件名去掉 .json 后缀）；assetUrl 检查
 * <root>/assets/<path> 是否为一个存在的文件，存在则返回相对路径 "assets/<path>"，否则 undefined
 * （校验器/PageView 据此报 E_ASSET_MISSING，不在这里抛异常）。
 *
 * mocks/assets 目录任一不存在都不报错——一个还没建 content/ 目录的新包/测试夹具应该得到一个
 * "空但可用" 的 ContentSource，而不是在加载阶段就崩溃。
 *
 * assetUrl 的路径安全（任务 9 fix round 1 #1）：两层防护——`isSafeAssetPath` 先在字符串层面拒绝绝对路径与
 * 任意 `..` 段（`refs.ts`，与 `resolveRefs`/`validate.ts` 共用同一份规则）；resolve 后再确认落在
 * assets 目录内部，并且比较时带上尾部分隔符（`resolvedAssetsDir + sep`），避免 "assets-evil" 这类
 * 同前缀的兄弟目录被字符串前缀匹配误判为"在 assets 目录内"。
 */
export function loadContent(root: string): ContentSource {
  const mocksDir = join(root, 'mocks')
  const assetsDir = join(root, 'assets')
  const resolvedAssetsDir = resolve(assetsDir)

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
      if (!isSafeAssetPath(path)) return undefined
      const full = resolve(assetsDir, path)
      if (full !== resolvedAssetsDir && !full.startsWith(resolvedAssetsDir + sep)) return undefined
      if (!existsSync(full) || !statSync(full).isFile()) return undefined
      return `assets/${path}`
    },
  }
}
