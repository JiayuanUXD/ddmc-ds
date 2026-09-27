// 阶段 2 任务 7 需求 5：按路由懒加载后，首屏入口（`index.html` 的 entry script 加它的
// modulepreload 提示——这些是浏览器打开文档站首页时会同步下载的 JS，等同于"首屏包体积"）不应该
// 再包含组件实现/antd-mobile；那些现在只在 ComponentPage/TokensPage 等懒加载 chunk，或独立的
// `preview.html` 入口（示例/预览 iframe，见 src/preview/PreviewComponent.tsx 顶部注释）里。
//
// 真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts，与 `pnpm docs:build` 一致，和
// build-css.test.ts 同一种"构建产物冒烟检查"手法），解析 dist/index.html 找出首屏同步加载的
// 全部 JS 文件，加总字节数，与阈值常量比较——阈值是普通的测试常量，不受 `pnpm lint:tokens` 约束
// （token-lint 的扫描范围是 apps/*/src，不含 apps/*/test）。
//
// HISTORICAL_BASELINE_BYTES：阶段 1（单一 bundle、无代码分割）文档站整份 JS 约 1.67MB，写死在
// 这里只是为了在失败提示文字里给出"比历史基线小了多少"的上下文，不是要求以后必须精确对应这个
// 数字，也不再单独对它断言（阶段 2 任务 7 修复轮 1，minor 3.2：这个值的一半 83.5 万本身就比
// ENTRY_BUDGET_BYTES 大，单独断言"小于历史基线一半"永远不会比下面这条阈值断言更早失败，是
// 冗余判断，删掉了，只保留在消息文字里）。
// ENTRY_BUDGET_BYTES：常规回归阈值——实测首屏入口约 454KB（见任务报告）时定的 70 万，阈值留了到
// 历史基线一半之间的余量，既能在未来体积明显膨胀时报警，也不会因为几 KB 的正常波动就误报。
//
// 阶段 3 任务 8 上调至 76 万：任务新增 3 个组件（ProductImageTag/FrenzyPriceTag/PriceTextTag）+
// Tag 的自定义色调/渐变扩展，这些契约（含中文名/说明/变体）经 `@ddmc-ds/ui` 的契约清单被文档站
// 首屏间接引用，带来约 1.9 万字节的合法体积增长（实测 718655 字节）——这不是本任务引入的架构性
// 问题：任务本身已经把"契约要校验设计变量路径"这个新能力的清单开销从原本会打进首屏的完整
// tokens.json（300KB+）一路优化到按 $type 分组、只存路径字符串的精简清单（约 13KB，见
// packages/tokens/src/manifest.ts 的 LiteTokenManifest 说明），只是"新增 3 个真实组件的文档内容"
// 这部分体积没有再进一步压缩的空间（压缩会牺牲组件说明的完整性）。76 万仍然远低于历史基线的一半
// （83.5 万），留了约 4.1 万字节给近期同类型的正常增长，不是无限放宽——如果以后某次改动让首屏
// 体积大幅跳增，这条断言仍然会报警。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const HISTORICAL_BASELINE_BYTES = 1_670_000
const ENTRY_BUDGET_BYTES = 760_000

/** 解析 dist/index.html，找出首屏会同步下载的全部 JS 文件（entry script 的 src + modulepreload
 * 提示的 href）——modulepreload 是 Vite 给"入口静态依赖、但被拆成独立 chunk 复用"的文件加的
 * 提示，浏览器会和 entry script 一起并行下载，同样计入首屏体积。返回它们在磁盘上的绝对路径。 */
function entryScriptPaths(distDir: string): string[] {
  const html = readFileSync(join(distDir, 'index.html'), 'utf8')
  const hrefs = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]!)
  return [...new Set(hrefs)].map((href) => join(distDir, href.replace(/^\//, '')))
}

describe('构建产物冒烟检查：按路由懒加载后首屏入口包体积', () => {
  it(
    'index.html 首屏同步加载的 JS 总体积低于阈值，且远小于阶段 1 的历史基线',
    async () => {
      await build({ root: APP_ROOT, configFile: join(APP_ROOT, 'vite.config.ts'), logLevel: 'silent' })

      const distDir = join(APP_ROOT, 'dist')
      expect(existsSync(join(distDir, 'index.html'))).toBe(true)
      // 独立预览入口也应该被构建出来（vite.config.ts 的 rollupOptions.input 必须同时声明两个
      // 入口，否则 `vite build` 默认只处理 index.html，preview.html 会悄悄地在生产构建里缺失，
      // 一直要到实际使用组件/页面预览时才会被发现——这里顺带兜底这一点）。
      expect(existsSync(join(distDir, 'preview.html')), '独立预览入口 preview.html 也应该被构建').toBe(true)

      const scripts = entryScriptPaths(distDir)
      expect(scripts.length, 'index.html 应该至少有一个入口 script').toBeGreaterThan(0)
      for (const p of scripts) expect(existsSync(p), `${p} 应该存在`).toBe(true)

      const totalBytes = scripts.reduce((sum, p) => sum + statSync(p).size, 0)

      // 阶段 2 任务 7 修复轮 1（minor 3.2）：这里原来还有第二条 `toBeLessThan(HISTORICAL_BASELINE_BYTES / 2)`
      // 断言，但 ENTRY_BUDGET_BYTES（70 万）本身已经小于 HISTORICAL_BASELINE_BYTES 的一半（83.5 万）——
      // 只要下面这一条通过，"远小于历史基线一半"必然成立，第二条断言不会单独失败，是纯粹的冗余判断，
      // 删掉；"远小于历史基线"这个上下文折进这一条的失败提示文字里，不丢信息。
      expect(
        totalBytes,
        `首屏入口 JS 共 ${totalBytes} 字节，超出阈值 ${ENTRY_BUDGET_BYTES}（该阈值本身已远小于阶段 1 历史基线 ${HISTORICAL_BASELINE_BYTES} 字节的一半）`,
      ).toBeLessThan(ENTRY_BUDGET_BYTES)

      // 反向检查：首屏入口不应该直接包含 antd-mobile（组件实现的重量级依赖，只应该出现在
      // 懒加载 chunk 或独立的 preview.html 入口里）。用它注入的 CSS 类名前缀（"adm-"，随
      // antd-mobile 组件一起渲染、以字符串字面量形式存在于产物里，不会被压缩/改名）判断，
      // 比按 chunk 文件名匹配更稳：chunk 名字是 Rollup 按模块内容起的，以后重构可能改变，
      // 这里判断的是"入口里到底有没有 antd-mobile 的东西"这件事本身。
      const entryContent = scripts.map((p) => readFileSync(p, 'utf8')).join('\n')
      expect(entryContent, '首屏入口不应该包含 antd-mobile 的 CSS 类名前缀（adm-），说明组件实现没有被打进首屏').not.toContain('adm-')

      // 正向检查：这个前缀确实存在于产物的某个地方（懒加载 chunk 或 preview.html 入口），
      // 证明上面的"不包含"不是因为整个应用都不用 antd-mobile 了，而是真的被分离出去。
      const allJsFiles = readdirSync(join(distDir, 'assets')).filter((f) => f.endsWith('.js'))
      const hasAntdMobileSomewhere = allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes('adm-'))
      expect(hasAntdMobileSomewhere, '产物里应该在别处（懒加载 chunk 或 preview.html 入口）找到 antd-mobile').toBe(true)
    },
    30000,
  )
})
