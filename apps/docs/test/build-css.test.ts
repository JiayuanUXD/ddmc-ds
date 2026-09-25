// fix round 1 item 2：构建产物 CSS 检查。docs.css 的 `@source` 曾经写错相对路径
// （`../../ui/src` 从 `apps/docs/src/` 解析到不存在的 `apps/ui/src`），导致 Tailwind 扫描不到
// packages/{ui,biz,blocks}/src 里的源码，页面预览因此渲染错误（图片未裁剪、锚点条掉到图片下面、
// 沉浸式状态栏/标题栏与 HomeIndicator 都跑到页面中间）。
//
// 实测发现：docs 自己的 `data/rules.ts` 用 `import.meta.glob(..., { query: '?raw' })` 把全部
// packages 的 `rules.md`/`*.contract.ts` 原始文本当字符串打进了 bundle（这些文件本身在 docs 正确
// 的 `@source '.'` 范围内）——不少 rules.md 里贴了真实代码片段做文档，Tailwind 的候选类扫描不区分
// "这是 JSX className" 还是"这只是文档里的一段引用文字"，于是 `.absolute`/`.aspect-square`/
// `.object-cover` 这类恰好被某篇 rules.md 提到过的类名，即使 `@source` 配置是错的也会意外出现在
// 产物里；而只存在于 .tsx 实现、从未被任何 rules.md 提及的类名（`.relative`、`.right-9`、
// `.z-sticky`……）才会真的缺失。用后者做断言才是这个 bug 的可靠信号，前者会漏报。
// 这里真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build` 完全一致），
// 检查产物 CSS 里确实包含这几个只出现在 packages 实现代码、不出现在任何文档字符串里的工具类规则。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))

describe('构建产物：docs.css 正确覆盖 packages/{ui,biz,blocks}/src 的 @source', () => {
  it('生成的 CSS 包含只在 packages 源码里用到的工具类规则', async () => {
    await build({ root: APP_ROOT, configFile: join(APP_ROOT, 'vite.config.ts'), logLevel: 'silent' })

    const assetsDir = join(APP_ROOT, 'dist', 'assets')
    expect(existsSync(assetsDir)).toBe(true)
    const cssFile = readdirSync(assetsDir).find((f) => f.endsWith('.css'))
    expect(cssFile, 'dist/assets 下应该有一个 .css 产物文件').toBeDefined()

    const css = readFileSync(join(assetsDir, cssFile!), 'utf8')
    // 三个类名都只出现在实现代码里（ProductGallery 的 `relative`/`right-9`、secondary 骨架的
    // `z-sticky`），没有任何 rules.md/contract 描述文字提到过，不会被「文档字符串意外扫描到」污染。
    for (const selector of ['.relative', '.right-9', '.z-sticky']) {
      const hasRule = css.includes(`${selector}{`) || css.includes(`${selector} {`) || css.includes(`${selector},`)
      expect(hasRule, `构建产物 CSS 应该包含 ${selector} 规则（只在 packages/{ui,blocks}/src 的实现代码里用到）`).toBe(true)
    }
  }, 30000)
})
