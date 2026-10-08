// 构建产物冒烟检查：真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build`
// 一致），确认产物 CSS 里有楼层/骨架实现代码用到的工具类规则。
//
// 注意：它抓不住 `@source` 路径写错。@tailwindcss/vite 除了按 `@source` 扫文件，还会从 Vite 模块图
// 收集候选类名，构建时 packages 源码都在模块图里，所以即使 `@source` 写错，构建产物也照样完整
// （阶段 1 Task 11 复核时实测：把 docs.css 还原成错误的 `@source '../../ui/src'` 后本测试仍然通过）。
// 路径本身的正确性由 packages/ui/test/css-sources.test.ts 直接校验。
//
// 阶段 2 任务 7（按路由懒加载，需求 5）之后，`dist/assets/` 下不再只有一个 .css 产物文件——
// Vite 默认按 chunk 拆分 CSS（`build.cssCodeSplit`，默认开启），ComponentPage/PreviewComponent
// 等懒加载路由各自的 CSS 落在各自的 chunk 文件里，不再和入口 chunk 的 CSS 合并成一个文件。
// 这里改成拼接全部 .css 产物文件的内容再检查——验证的还是同一件事（这些工具类/scoped CSS 确实进了
// 构建产物，没有被摇树摇掉），只是不再假设"只有一个 CSS 文件"。
//
// 阶段 4–5 修复波 Track 7（I6）：产物写到本测试专属的临时目录（见 helpers/docs-build.ts），避免与
// 另外两个同样真跑构建的测试文件并行时互踩 outDir。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))

/** 拼接产物 assets 下全部 .css 文件的内容；懒加载拆分后一个 chunk 一份 CSS，工具类可能落在任意一份里，
 * 检查时不该只挑其中一份（`readdirSync(...).find(...)` 在多个候选下挑到哪一份取决于文件系统的目录项
 * 顺序，不是"挑到入口那份"）。 */
function readAllCss(assetsDir: string): string {
  const cssFiles = readdirSync(assetsDir).filter((f) => f.endsWith('.css'))
  expect(cssFiles.length, 'assets 下应该至少有一个 .css 产物文件').toBeGreaterThan(0)
  return cssFiles.map((f) => readFileSync(join(assetsDir, f), 'utf8')).join('\n')
}

describe('构建产物冒烟检查：产物 CSS 含楼层与骨架用到的工具类', () => {
  it('生成的 CSS 包含只在 packages 源码里用到的工具类规则', async () => {
    const docsBuild = await buildDocs(APP_ROOT)
    try {
      const css = readAllCss(docsBuild.assetsDir)
      // ProductGallery 的 `relative`/`right-9`、secondary 骨架的 `z-sticky`
      for (const selector of ['.relative', '.right-9', '.z-sticky']) {
        const hasRule = css.includes(`${selector}{`) || css.includes(`${selector} {`) || css.includes(`${selector},`)
        expect(hasRule, `构建产物 CSS 应该包含 ${selector} 规则（只在 packages/{ui,blocks}/src 的实现代码里用到）`).toBe(true)
      }
    } finally {
      docsBuild.dispose()
    }
  }, 30000)

  // final-fix-C：@ddmc-ds/ui 加了 "sideEffects": ["**/*.css"]（而不是跟 biz/blocks/page 一样直接
  // false），就是为了保证 Sheet.tsx/Toast.tsx 里 `import './sheet.css'`/`import './toast.css'`
  // 这类没有绑定任何具名导入的纯副作用导入，在文档站的生产构建里也不会被当成"没人用就可以摇掉"。
  // 这两个是手写的 scoped CSS 文件（不是 Tailwind 工具类），不受上面那条测试注释里提到的
  // "@tailwindcss/vite 从模块图兜底扫描"影响——要么整份文件被打进产物，要么整份消失，直接找
  // 文件里独有的选择器文本即可。
  it('生成的 CSS 包含 sheet.css / toast.css 的覆盖规则，没有被摇树摇掉', async () => {
    const docsBuild = await buildDocs(APP_ROOT)
    try {
      const css = readAllCss(docsBuild.assetsDir)

      expect(css, 'sheet.css 的头部行选择器').toContain('.ddmc-sheet-header')
      expect(css, 'sheet.css 把 antd-mobile 的 Popup 覆盖成 position:absolute').toContain('.adm-popup.ddmc-sheet')
      expect(css, 'toast.css 的气泡覆盖选择器').toContain('.adm-toast-mask.ddmc-toast')
    } finally {
      docsBuild.dispose()
    }
  }, 30000)

  // 跟进计划 F3：文档站「只缩小汉字」的字体别名（@ddmc-ds/tokens 构建出的 docs-cjk-fonts.css，docs.css 引入）要进首屏 CSS——index.html 直接链接的样式表，
  // 不是哪个按需加载的 chunk：别名用的是本机字体（local()），没有网络请求，放在首屏，正文第一次绘制就是缩小后的汉字。
  it('首屏 CSS（index.html 链接的样式表）里有设计变量生成的全部中文别名 @font-face：层级、字重、size-adjust 一条不少，只用 local()', async () => {
    const generated = readFileSync(fileURLToPath(new URL('../../../packages/tokens/dist/docs-cjk-fonts.css', import.meta.url)), 'utf8')
    /** 一条 @font-face 的「层级 字重 size-adjust」，去掉引号与空白，压缩前后可比 */
    const faceKeys = (css: string) =>
      [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)]
        .map((m) => m[1]!.replace(/["'\s]/g, ''))
        .filter((body) => body.includes('font-family:ddmc-docs-cjk-'))
        .map((body) => ['font-family', 'font-weight', 'size-adjust'].map((prop) => new RegExp(`(?:^|;)${prop}:([^;]+)`).exec(body)?.[1]).join(' '))
    const expected = faceKeys(generated)
    expect(expected.length, '前提：设计变量生成了中文别名（14 个层级 × 3 个字重）').toBe(42)
    const docsBuild = await buildDocs(APP_ROOT)
    try {
      const html = readFileSync(join(docsBuild.outDir, 'index.html'), 'utf8')
      const hrefs = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"/g)].map((m) => m[1]!)
      expect(hrefs.length, 'index.html 至少链接一份样式表').toBeGreaterThan(0)
      const entryCss = hrefs.map((href) => readFileSync(join(docsBuild.outDir, href), 'utf8')).join('\n')
      expect(faceKeys(entryCss).sort()).toEqual([...expected].sort())
      const aliasFaces = [...entryCss.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!).filter((body) => body.includes('ddmc-docs-cjk-'))
      for (const body of aliasFaces) {
        expect(body, '别名只用本机字体，没有网络请求').not.toMatch(/url\(/)
        expect(body).toMatch(/unicode-range/)
      }
    } finally {
      docsBuild.dispose()
    }
  }, 30000)
})
