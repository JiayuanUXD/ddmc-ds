// 构建产物冒烟检查：预览入口（preview.html）一次加载完，没有按需加载本站自己的 chunk。
//
// 为什么要守住（任务 9b）：预览 iframe 排队加载（src/hooks/usePreviewLoadSlot.ts），名额在 iframe 的 load 事件时让给下一个。
// load 事件要等页面静态引入的整个模块图都下载、执行完才触发，所以只要预览应用的模块图全是静态引入，「load 了」就等于「这个预览
// 的请求都结束了」。一旦预览入口里出现 React.lazy 或动态 import()，那部分请求发生在 load 之后，名额早已让出，同时进行的请求就
// 不再受队列约束——几个预览一起加载时又会撑爆浏览器对一个渲染进程同时进行的请求数的上限（net::ERR_INSUFFICIENT_RESOURCES）。
// 曾经的例子：Icon 的示例预览在 load 之后按需加载全量图标（生产构建多一个 583 KB 的 chunk，开发服务器上多 828 个请求）。
//
// 真跑一次 `vite build`，读产物 preview.html 一开始就加载的全部 JS（入口 script 与 modulepreload），查里面有没有按需加载本站
// chunk 的动态 import：Rolldown 把它写成 import(`./<chunk>-<hash>.js`)。规则要求括号里整个是以 .js 结尾的相对路径字面量，
// 不算这两种：react-router 内部 `import(e.module)` 这类取变量的写法（预览里不会执行到）；测试环境（NODE_ENV=test）的 React
// 开发版报错文案里的示例代码 `lazy(() => import('./MyComponent'))`（字符串，不是代码）。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
/** 按需加载本站另一个 chunk：import(`./xxx-hash.js`)（Rolldown 用反引号，单双引号也认） */
const LOCAL_DYNAMIC_IMPORT = /import\(\s*["'`]\.\/[^"'`\s]+\.js["'`]\s*\)/

/** 一个 HTML 入口一开始就加载的全部 JS（入口 script 的 src + modulepreload 的 href），返回它们的内容 */
function upfrontScripts(distDir: string, htmlFile: string): Map<string, string> {
  const html = readFileSync(join(distDir, htmlFile), 'utf8')
  const hrefs = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]!))]
  return new Map(hrefs.map((href) => [href, readFileSync(join(distDir, href.replace(/^\//, '')), 'utf8')]))
}

describe('构建产物冒烟检查：预览入口没有按需加载', () => {
  it(
    'preview.html 一开始就加载的 JS 里没有按需 import() 本站的 chunk（iframe 的 load 等于预览加载完）',
    async () => {
      const docsBuild = await buildDocs(APP_ROOT)
      try {
        const preview = upfrontScripts(docsBuild.outDir, 'preview.html')
        expect(preview.size, 'preview.html 应该有入口 script').toBeGreaterThan(0)
        const offenders = [...preview].filter(([, code]) => LOCAL_DYNAMIC_IMPORT.test(code)).map(([href]) => href)
        expect(offenders, '这些文件里有按需加载（React.lazy / 动态 import）：预览排队以 load 为「加载完」，按需加载的请求不受约束').toEqual([])

        // 对照：外壳（index.html）的路由是 React.lazy 按需加载的，同一条规则在它的入口里认得出来，上面的否定断言不是空转
        const shell = upfrontScripts(docsBuild.outDir, 'index.html')
        expect(
          [...shell.values()].some((code) => LOCAL_DYNAMIC_IMPORT.test(code)),
          '外壳入口里应该认得出按需加载的路由（import("./…")），否则这条规则认不出 Rolldown 的写法',
        ).toBe(true)
      } finally {
        docsBuild.dispose()
      }
    },
    30000,
  )
})
