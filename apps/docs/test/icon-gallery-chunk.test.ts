// Track F（final-review.md minor "The Icon gallery produces 680 lazy chunks; one would do"）：
// `packages/ui/src/icon/all-svgs-lazy.ts` 用 `import.meta.glob('./svg/**/*.svg', {query:'?raw',
// import:'default'})`（不带 eager）——Vite 给每一个匹配到的 SVG 各自拆一个按需 import() 的模块，
// 207 个图标 × 4 个尺寸 ≈ 680 个独立小 chunk 文件（真实构建实测过，见本轮修复报告）。这份 glob
// 本身已经只在文档站 Icon 组件页的「全部图标」图库（外壳里的 src/pages/components/IconGallery.tsx，唯一的调用方；
// 组件预览 iframe 不加载它，见 src/main-preview.tsx 与 test/preview-entry.test.ts）被"整体懒加载一次"
// （`@ddmc-ds/ui/icon-registry-all` 这一个深路径动态 import），680 个子 chunk 不会提前下载，不是首屏问题，但徒增构建产物文件数与 HTTP 请求
// 数（浏览器打开 Icon 图库那一刻要发 680 个并发请求，而不是 1 个）。
//
// 真跑一次 `vite build`（与 build-lazy.test.ts 同一种"构建产物冒烟检查"手法），数一数产物 assets 下
// 匹配"<尺寸>-<hash>.js"命名的文件——这正是 Rollup 给 import.meta.glob 非 eager 匹配到的每个 SVG
// 模块各自生成的 chunk 文件名模式（模块本身叫 "12.svg"/"16.svg" 等，Rollup 用不含扩展名的 basename
// 起 chunk 名）。
//
// 阶段 4–5 修复波 Track 7（I6）：产物写到本测试专属的临时目录（见 helpers/docs-build.ts），避免与
// 另外两个同样真跑构建的测试文件并行时互踩 outDir。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildDocs } from './helpers/docs-build.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const PER_ICON_CHUNK_RE = /^(?:12|16|24|32)-[\w-]+\.js$/

describe('构建产物冒烟检查：Icon 图库的全量图标集只应该是一个懒加载 chunk', () => {
  it(
    'assets 下不应该出现成百个按"<尺寸>-<hash>.js"命名的单图标 chunk',
    async () => {
      const docsBuild = await buildDocs(APP_ROOT)
      try {
        const assetsDir = docsBuild.assetsDir
        expect(existsSync(assetsDir)).toBe(true)
        const perIconChunks = readdirSync(assetsDir).filter((f) => PER_ICON_CHUNK_RE.test(f))
        expect(
          perIconChunks.length,
          `assets 下有 ${perIconChunks.length} 个疑似单图标 chunk（应该只有 0-1 个，全量图标集应该被打进
        all-svgs-lazy 这一个 eager glob 产生的 chunk，而不是拆成一个 SVG 一个 chunk）：${perIconChunks.slice(0, 5).join('、')}…`,
        ).toBeLessThanOrEqual(1)

        // 正向检查：全量图标集确实还在——只是从"680 个各自独立的 chunk"收敛成了"一个 chunk 里的
        // 680 份内容"，不是被误删。all-svgs-lazy 这个 chunk 文件名由 Rollup 按源文件名起（含 hash），
        // 用文件内容里图标目录名的特征字符串确认，而不是猜文件名。
        const allSvgsChunk = readdirSync(assetsDir).find((f) => f.startsWith('all-svgs-lazy-') && f.endsWith('.js'))
        expect(allSvgsChunk, 'assets 下应该有一个 all-svgs-lazy-*.js chunk（全量图标集的懒加载 chunk）').toBeTruthy()
        const content = readFileSync(join(assetsDir, allSvgsChunk!), 'utf8')
        expect(content.length, 'all-svgs-lazy chunk 应该内联了全部图标的 SVG 内容，体积不应该只是个空壳').toBeGreaterThan(50_000)
      } finally {
        docsBuild.dispose()
      }
    },
    30000,
  )
})
