// 整体评审 Minor-9 / 整修 B 评审疑虑 4：第三方许可声明的生成逻辑挪到 tools/third-party-notices，导出应用经 package.json 依赖引用，
// 不再直接 import 另一个应用（apps/docs）的 scripts/。文档站原路径保留再导出，产物逐字节不变（哈希对比在 T16 证据 review-fixes/）。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as fromTools from '@ddmc-ds/third-party-notices'
import * as fromDocsPath from '../../docs/scripts/third-party-notices.js'

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8')

describe('第三方许可声明的生成逻辑在 tools/third-party-notices', () => {
  it('导出脚本从 @ddmc-ds/third-party-notices 引用，不再引用 apps/docs 的脚本', () => {
    const src = read('../scripts/export.ts')
    expect(src).toContain("from '@ddmc-ds/third-party-notices'")
    expect(src).not.toMatch(/from '[^']*docs\/scripts\/third-party-notices/)
  })

  it('导出应用的 package.json 声明了这个依赖', () => {
    const pkg = JSON.parse(read('../package.json')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    expect({ ...pkg.dependencies, ...pkg.devDependencies }['@ddmc-ds/third-party-notices']).toBe('workspace:*')
  })

  it('文档站原路径只是再导出：插件与常量是同一个对象', () => {
    expect(fromDocsPath.thirdPartyNoticesPlugin).toBe(fromTools.thirdPartyNoticesPlugin)
    expect(fromDocsPath.NOTICES_FILE_NAME).toBe(fromTools.NOTICES_FILE_NAME)
  })
})
