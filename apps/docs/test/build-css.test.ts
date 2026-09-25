// 构建产物冒烟检查：真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build`
// 一致），确认产物 CSS 里有楼层/骨架实现代码用到的工具类规则。
//
// 注意：它抓不住 `@source` 路径写错。@tailwindcss/vite 除了按 `@source` 扫文件，还会从 Vite 模块图
// 收集候选类名，构建时 packages 源码都在模块图里，所以即使 `@source` 写错，构建产物也照样完整
// （阶段 1 Task 11 复核时实测：把 docs.css 还原成错误的 `@source '../../ui/src'` 后本测试仍然通过）。
// 路径本身的正确性由 packages/ui/test/css-sources.test.ts 直接校验。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))

describe('构建产物冒烟检查：产物 CSS 含楼层与骨架用到的工具类', () => {
  it('生成的 CSS 包含只在 packages 源码里用到的工具类规则', async () => {
    await build({ root: APP_ROOT, configFile: join(APP_ROOT, 'vite.config.ts'), logLevel: 'silent' })

    const assetsDir = join(APP_ROOT, 'dist', 'assets')
    expect(existsSync(assetsDir)).toBe(true)
    const cssFile = readdirSync(assetsDir).find((f) => f.endsWith('.css'))
    expect(cssFile, 'dist/assets 下应该有一个 .css 产物文件').toBeDefined()

    const css = readFileSync(join(assetsDir, cssFile!), 'utf8')
    // ProductGallery 的 `relative`/`right-9`、secondary 骨架的 `z-sticky`
    for (const selector of ['.relative', '.right-9', '.z-sticky']) {
      const hasRule = css.includes(`${selector}{`) || css.includes(`${selector} {`) || css.includes(`${selector},`)
      expect(hasRule, `构建产物 CSS 应该包含 ${selector} 规则（只在 packages/{ui,blocks}/src 的实现代码里用到）`).toBe(true)
    }
  }, 30000)
})
