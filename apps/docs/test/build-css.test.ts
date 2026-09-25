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

  // final-fix-C：@ddmc-ds/ui 加了 "sideEffects": ["**/*.css"]（而不是跟 biz/blocks/page 一样直接
  // false），就是为了保证 Sheet.tsx/Toast.tsx 里 `import './sheet.css'`/`import './toast.css'`
  // 这类没有绑定任何具名导入的纯副作用导入，在文档站的生产构建里也不会被当成"没人用就可以摇掉"。
  // 这两个是手写的 scoped CSS 文件（不是 Tailwind 工具类），不受上面那条测试注释里提到的
  // "@tailwindcss/vite 从模块图兜底扫描"影响——要么整份文件被打进产物，要么整份消失，直接找
  // 文件里独有的选择器文本即可。
  it('生成的 CSS 包含 sheet.css / toast.css 的覆盖规则，没有被摇树摇掉', async () => {
    await build({ root: APP_ROOT, configFile: join(APP_ROOT, 'vite.config.ts'), logLevel: 'silent' })

    const assetsDir = join(APP_ROOT, 'dist', 'assets')
    const cssFile = readdirSync(assetsDir).find((f) => f.endsWith('.css'))
    expect(cssFile, 'dist/assets 下应该有一个 .css 产物文件').toBeDefined()
    const css = readFileSync(join(assetsDir, cssFile!), 'utf8')

    expect(css, 'sheet.css 的头部行选择器').toContain('.ddmc-sheet-header')
    expect(css, 'sheet.css 把 antd-mobile 的 Popup 覆盖成 position:absolute').toContain('.adm-popup.ddmc-sheet')
    expect(css, 'toast.css 的气泡覆盖选择器').toContain('.adm-toast-mask.ddmc-toast')
  }, 30000)
})
