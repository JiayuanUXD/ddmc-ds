// 构建产物冒烟检查：首屏（index.html 同步加载的 JS）体积与结构。
//
// 真跑一次 `vite build`（复用 apps/docs 自己的 vite.config.ts），解析 dist/index.html 找出首屏
// 同步加载的全部 JS 文件，做两件事：
//   (a) 结构化检查（Track F，final-review.md I2/PARK-1，取代此前单纯的字节预算）：首屏入口不应该
//       包含 `defineContract`——这个字符串只会因为某个 `<kebab>.contract.ts` 的 `defineContract()`
//       调用触发它自己模块里的中文报错字符串（如"不是 PascalCase"）被打进产物才会出现，是"契约的
//       完整 zod props schema 构造机制混进了首屏"的证据。data/contracts.ts 现在从一份由
//       apps/docs/scripts/nav-index-plugin.ts 生成的轻量导航索引（虚拟模块，只含 name/label/
//       layer/status/summary/source）取数据，不再直接 import `@ddmc-ds/{ui,biz,blocks}/contracts`
//       ——真正跑一遍 `defineContract()` 只发生在这个插件的 Node 端计算里，产物里不会留下这套机制
//       本身。ComponentPage/PreviewComponent 需要的完整契约改从 data/component-loaders.ts 按
//       `source` 懒加载，同样不在首屏。
//   (b) 字节预算（真实 shell 体积 + 小余量）：结构检查保证"契约系统不该在的地方不出现"，字节预算
//       兜底"就算换一种方式把类似体积的东西塞回来，也要拦住"——两者互补，不是二选一。
//
// ENTRY_BUDGET_BYTES 的由来：Track F 把 data/contracts.ts 改成生成式导航索引、
// ComponentPage/preview 改成按 source 懒加载契约/示例/rules.md 之后，实测首屏入口从
// 752301 字节（该轮修复开始前，此前 8 轮"新增组件/新约定"每次几千字节的正常累积，历史明细见
// git blame）降到 663390 字节——降低的部分正是不再需要为导航栏把全部 39+10 个契约的完整 zod
// props schema（含每个参数的中文 label/description）都构造一遍。
//
// 阶段 4–5 修复波 Track 7（I6）：51b8613 把预算从 668000 悄悄上调到 710000、并删掉了下面那段
// "不应该再出现实测值悄悄涨回 70 万+"的告警。按告警的思路排查到了两个真实的架构性回归，都修掉
// 之后实测 593507 字节，于是把预算**下调**为 600000（实测 + 约 6.5 KB 余量，延续本文件"预算 =
// 实测 + 一点余量"的一贯做法）：
//   (1) `apps/docs/src/data/content.ts` 的 `content/assets/**` eager `?url` glob（阶段 4–5 为
//       离线化搬入 153 个本地资产后）+104 KB，全部落进外壳首屏。asset URL 表只有
//       `preview.html` 这个独立入口需要，已拆到 `apps/docs/src/data/content-source.ts`；下面的
//       结构化检查同时盯住这一点（首屏入口不应该出现 `content/assets` 的 glob key）。
//   (2) 同一模块 import `@ddmc-ds/page/core` 的 `pageConfigSchema`（zod 完整校验机制）+101 KB ——
//       外壳只需要页面 id/标题。改成只 import 类型 + 手写的浅层检查，完整校验留给懒加载的页面预览。
// 往后如果因为新增组件/新约定导致 summary/label 这类轻量文本自然增长，超出了这点余量，按同样的
// 方式重新实测、小幅上调、并在这里补一行说明——但不应该再出现"实测值悄悄涨回 70 万+"这种量级的
// 增长：那意味着又有类似"整份契约混进首屏"的架构性回归，需要按 (a) 的思路排查根因，而不是先
// 无脑上调阈值。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { generateManifest, missingManifestFiles, REQUIRED_MANIFEST_FILES } from './global-setup.js'
import { buildDocs } from './helpers/docs-build.js'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const MANIFEST_DIR = fileURLToPath(new URL('../../../dist-manifest/', import.meta.url))
const ENTRY_BUDGET_BYTES = 600_000
/** 语法高亮的按需 chunk（连同它静态引入、首屏里没有的 chunk）gzip 后的上限：跟进计划 R2——Shiki 超过 200 KB 就改用 Prism */
const HIGHLIGHT_CHUNK_GZIP_LIMIT = 200 * 1024

/** 一个 chunk 连同它静态引入的 chunk（递归；首屏入口里已有的不算）：按需加载它时浏览器要下载的全部 JS */
function chunkClosure(assetsDir: string, start: string, exclude: ReadonlySet<string>): string[] {
  const seen = new Set<string>()
  const visit = (file: string) => {
    if (seen.has(file) || exclude.has(file)) return
    seen.add(file)
    const text = readFileSync(join(assetsDir, file), 'utf8')
    for (const m of text.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) visit(m[1]!)
  }
  visit(start)
  return [...seen]
}

/** 解析产物 index.html，找出首屏会同步下载的全部 JS 文件（entry script 的 src + modulepreload
 * 提示的 href）——modulepreload 是 Vite 给"入口静态依赖、但被拆成独立 chunk 复用"的文件加的
 * 提示，浏览器会和 entry script 一起并行下载，同样计入首屏体积。返回它们在磁盘上的绝对路径。 */
function entryScriptPaths(distDir: string): string[] {
  const html = readFileSync(join(distDir, 'index.html'), 'utf8')
  const hrefs = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]!)
  return [...new Set(hrefs)].map((href) => join(distDir, href.replace(/^\//, '')))
}

describe('构建产物冒烟检查：按路由懒加载后首屏入口的结构与体积', () => {
  it(
    '首屏不包含 defineContract（契约构造机制），JS 总体积低于阈值',
    async () => {
      const docsBuild = await buildDocs(APP_ROOT)
      try {
        const distDir = docsBuild.outDir
        expect(existsSync(join(distDir, 'index.html'))).toBe(true)
        // 独立预览入口也应该被构建出来（vite.config.ts 的 rollupOptions.input 必须同时声明两个
        // 入口，否则 `vite build` 默认只处理 index.html，preview.html 会悄悄地在生产构建里缺失，
        // 一直要到实际使用组件/页面预览时才会被发现——这里顺带兜底这一点）。
        expect(existsSync(join(distDir, 'preview.html')), '独立预览入口 preview.html 也应该被构建').toBe(true)

        const scripts = entryScriptPaths(distDir)
        expect(scripts.length, 'index.html 应该至少有一个入口 script').toBeGreaterThan(0)
        for (const p of scripts) expect(existsSync(p), `${p} 应该存在`).toBe(true)

        const entryContent = scripts.map((p) => readFileSync(p, 'utf8')).join('\n')

        // (a) 结构化检查——见本文件顶部注释。"defineContract" 只会作为 define-contract.ts 自己的
        // 中文报错字符串（如 `defineContract：组件 "${def.name}" 不是 PascalCase…`）出现，这些是
        // 字符串字面量，压缩不会改写内容；只要这个函数没有被首屏的模块图触达，它的源码（含这些字符串）
        // 就不会被打进产物。
        expect(entryContent, '首屏不应该包含 defineContract——契约的完整 zod props schema 构造机制不应该混进导航栏依赖的代码路径').not.toContain(
          'defineContract',
        )

        // (b) 字节预算——见本文件顶部注释的由来说明。
        const totalBytes = scripts.reduce((sum, p) => sum + statSync(p).size, 0)
        expect(totalBytes, `首屏入口 JS 共 ${totalBytes} 字节，超出阈值 ${ENTRY_BUDGET_BYTES}`).toBeLessThan(ENTRY_BUDGET_BYTES)

        // 反向检查：首屏入口不应该直接包含 antd-mobile（组件实现的重量级依赖，只应该出现在
        // 懒加载 chunk 或独立的 preview.html 入口里）。用它注入的 CSS 类名前缀（"adm-"，随
        // antd-mobile 组件一起渲染、以字符串字面量形式存在于产物里，不会被压缩/改名）判断，
        // 比按 chunk 文件名匹配更稳：chunk 名字是 Rollup 按模块内容起的，以后重构可能改变，
        // 这里判断的是"入口里到底有没有 antd-mobile 的东西"这件事本身。
        expect(entryContent, '首屏入口不应该包含 antd-mobile 的 CSS 类名前缀（adm-），说明组件实现没有被打进首屏').not.toContain('adm-')

        // 正向检查：这个前缀确实存在于产物的某个地方（懒加载 chunk 或 preview.html 入口），
        // 证明上面的"不包含"不是因为整个应用都不用 antd-mobile 了，而是真的被分离出去。
        const allJsFiles = readdirSync(join(distDir, 'assets')).filter((f) => f.endsWith('.js'))
        const hasAntdMobileSomewhere = allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes('adm-'))
        expect(hasAntdMobileSomewhere, '产物里应该在别处（懒加载 chunk 或 preview.html 入口）找到 antd-mobile').toBe(true)

        // Task 8 fix round 1 #2（ruling P3-R16）的回归防护：首屏入口不应该包含设计变量清单——不管是
        // 完整清单（`tokens.json`）还是精简清单（`tokens-lite.json`）的结构专属字段（`byType`/
        // `generatedAt`/`figmaPath`，三者都不会作为普通业务代码里的标识符出现），也不应该出现一个与
        // 首屏任何真实功能都无关的清单条目路径字符串（`add-to-cart-bar.ai-badge-radius`——`Tag`/
        // `PromoBar` 等首屏会用到的组件都不引用这个变量，它只应该出现在读取过清单的场景，例如懒加载的
        // TokensPage）。只测这一处否定，不测"清单在懒加载 chunk 里确实存在"的正向对照：TokensPage 是
        // 文档站自己已有的既定功能，不是本次修复引入的行为，正向证据见 apps/docs/src/data/tokens.ts
        // 顶部注释与 apps/docs 已有的其它测试。
        expect(entryContent, '首屏入口不应该包含设计变量清单的结构字段（byType），说明清单没有被打进首屏').not.toContain('byType')
        expect(entryContent, '首屏入口不应该包含设计变量清单的结构字段（generatedAt）').not.toContain('generatedAt')
        expect(entryContent, '首屏入口不应该包含只有完整清单才有的字段（figmaPath）').not.toContain('figmaPath')

        // 阶段 4–5 修复波 Track 7（I6）：`content/assets/**` 的 eager `?url` glob key（形如
        // "../../../../content/assets/…"）只应该出现在 preview.html 这个独立入口的产物里。它曾经
        // 因为和 pageSummaries 挤在同一个模块而整体落进外壳首屏（搬入 153 个本地资产后实测 +104 KB）。
        //
        // HeroUI 外壳（任务 11）：标记从 'content/assets' 改成带相对路径前缀的 glob 键本身（与下面 mocks、pages
        // 两个标记同一写法，见裁决 P12），并补上正向对照。原因：「写页面配置」指南正文写着 `content/assets/`，
        // 随按需加载的 page-config chunk 进了产物，不带前缀的写法在产物里总能找到，没法做正向对照；带前缀的
        // glob 键只在 data/content-source.ts 所在的 chunk（preview.html 入口）里。断言的意图不变：首屏入口里
        // 没有资源地址表。
        const ASSETS_GLOB_KEY = '../../../../content/assets/'
        expect(
          entryContent,
          '首屏入口不应该包含 content/assets 的 glob key——asset URL 表只有 preview.html 入口需要，见 data/content-source.ts',
        ).not.toContain(ASSETS_GLOB_KEY)
        // 继承自 main 的宽写法也保留（最终评审 R2）：首屏入口里连 content/assets 这几个字都不该有（今天是 0 处），断言不比原来弱。
        // 它没有正向对照（指南正文也写着 content/assets/，产物里总能找到），正向对照由上面带前缀的 glob 键负责
        expect(entryContent, '首屏入口不应该出现 content/assets（继承自 main 的宽断言）').not.toContain('content/assets')
        expect(
          allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes(ASSETS_GLOB_KEY)),
          `产物里应该有 chunk 含 ${ASSETS_GLOB_KEY}（data/content-source.ts 的 glob 键，preview.html 入口需要），否则上面的否定断言是空转`,
        ).toBe(true)
        expect(
          entryContent,
          '首屏入口不应该包含与首屏功能无关的清单条目路径字符串（add-to-cart-bar.ai-badge-radius），这曾经是清单被整份打进首屏的证据',
        ).not.toContain('add-to-cart-bar.ai-badge-radius')

        // HeroUI 外壳（docs/superpowers/plans/2026-09-29-docs-heroui-shell.md 任务 4；标记写法按裁决 P12）：
        // 外壳改用构建期页面索引（data/pages.ts）后，data/content.ts（页面配置）与 data/content-source.ts
        // （mock 数据、资源地址）都不应再出现在首屏入口里。按它们的 import.meta.glob 键判断：Vite 把 eager
        // glob 展开成逐个文件的键（如 '../../../../content/pages/home/page.json'、
        // '../../../../content/mocks/home.json'），键名作为字符串原样留在产物里。
        //
        // 标记必须带 '../../../../' 这段相对路径前缀，不能只查 'content/mocks/'、'content/pages/'：
        // - 任务 4 复审发现，CouponList、PriceEstimate 的 rules.md 正文写着 `content/mocks/coupon.json`，
        //   会随 rules-*.js 按需 chunk 进产物，不带前缀的正向对照因此永远为真，否定断言就可能空转；
        // - 任务 10 的指南正文也会提到 content/pages 与 content/mocks；构建期楼层用法索引
        //   （virtual:ddmc-block-usage）里的出处也写成 'content/pages/<id>/page.json'。
        // 这些写法都不带前缀；带前缀的 glob 键只出现在 content.ts、content-source.ts 所在的 chunk 里。
        //
        // 正向对照把 mocks 与 pages 分开断言：main 把 mock 与资源表拆到了 content-source.ts（只有
        // preview.html 入口引用），页面配置留在 content.ts（页面预览的按需 chunk 与 preview.html 入口
        // 引用），两者可能不在同一个 chunk 里。
        const MOCKS_GLOB_KEY = '../../../../content/mocks/'
        const PAGES_GLOB_KEY = '../../../../content/pages/'
        expect(entryContent, '首屏入口不应该包含 data/content-source.ts 的 mock 数据（glob 键）').not.toContain(MOCKS_GLOB_KEY)
        expect(entryContent, '首屏入口不应该包含 data/content.ts 的页面配置（glob 键）').not.toContain(PAGES_GLOB_KEY)
        expect(
          allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes(MOCKS_GLOB_KEY)),
          `产物里应该有 chunk 含 ${MOCKS_GLOB_KEY}（data/content-source.ts 的 glob 键，preview.html 入口需要），否则上面的否定断言是空转`,
        ).toBe(true)
        expect(
          allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes(PAGES_GLOB_KEY)),
          `产物里应该有 chunk 含 ${PAGES_GLOB_KEY}（data/content.ts 的 glob 键，页面预览需要），否则上面的否定断言是空转`,
        ).toBe(true)

        // 组件总览缩略图（任务 7 修复轮 1，评审 I1）：缩略图是按需的总览页用 ?url&no-inline 引入的独立文件。
        // (1) 不进首屏；(2) 不能被 Vite 内联成 base64 塞进 chunk——默认 4 KB 以下的图会被内联，曾让总览页 chunk 涨到
        // 366 kB，其中约 240 KB 是没有任何卡片显示的内联图；(3) 缩略图确实作为独立文件进了产物。
        // 设计负责人 2026-10-09 第二次调整起，缩略图不再是各包的截图基准图，而是 pnpm docs:thumbnails 生成、提交在 src/thumbnails/ 的透明缩略图
        // （每个契约一张 <契约名>.webp，无损 WebP，见 data/thumbnails.ts；内联检查因此也查 data:image/webp）：按它的 glob 键 '../thumbnails/' 找 chunk（不按 chunk 文件名找：文件名是 Rollup 按模块起的），
        // 每个契约的缩略图都要作为带哈希的独立文件进产物；截图基准图不再进产物（原来 glob 了全部 265 张，约 3.7 MB，只有 95 张被卡片引用）。
        // 原来的宽断言（首屏入口里没有基准图后缀）保留，它没有正向对照了。
        const BASELINE_SUFFIX = '-chromium-darwin.png'
        expect(entryContent, '首屏入口不应该包含缩略图基准图的路径——总览页按需加载').not.toContain(BASELINE_SUFFIX)
        const THUMBNAIL_GLOB_KEY = '../thumbnails/'
        expect(entryContent, `首屏入口不应该包含缩略图（glob 键 ${THUMBNAIL_GLOB_KEY}）——总览页按需加载`).not.toContain(THUMBNAIL_GLOB_KEY)
        const thumbnailChunks = allJsFiles.filter((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes(THUMBNAIL_GLOB_KEY))
        expect(thumbnailChunks.length, `产物里应该有 chunk 含 ${THUMBNAIL_GLOB_KEY}（总览页），否则上下两条否定断言是空转`).toBeGreaterThan(0)
        for (const f of thumbnailChunks) {
          const text = readFileSync(join(distDir, 'assets', f), 'utf8')
          expect(text, `${f} 里不应该有内联的 PNG（data:image/png）——缩略图要用 ?url&no-inline 引入，见 data/thumbnails.ts`).not.toContain('data:image/png')
          expect(text, `${f} 里不应该有内联的 WebP（data:image/webp）——缩略图要用 ?url&no-inline 引入，见 data/thumbnails.ts`).not.toContain('data:image/webp')
        }
        // 按内容核对（不按文件名）：内容完全相同的两张（AddToCartBar 与 BottomActionBar）Vite 只输出一个文件
        const assetFiles = readdirSync(join(distDir, 'assets'))
        const emitted = new Set(assetFiles.filter((f) => f.endsWith('.webp')).map((f) => readFileSync(join(distDir, 'assets', f)).toString('base64')))
        const thumbnailNames = Object.keys(JSON.parse(readFileSync(join(APP_ROOT, 'src/thumbnails/manifest.json'), 'utf8')) as Record<string, unknown>)
        expect(thumbnailNames.length, '前提：缩略图清单不是空的').toBeGreaterThan(0)
        for (const name of thumbnailNames) {
          const source = readFileSync(join(APP_ROOT, 'src/thumbnails', `${name}.webp`)).toString('base64')
          expect(emitted.has(source), `${name} 的缩略图应该作为带哈希的独立文件进产物`).toBe(true)
        }
        expect(assetFiles.filter((f) => /-chromium-darwin-.+\.png$/.test(f)), '各包的截图基准图不应该再进产物').toEqual([])

        // HeroUI 外壳（任务 11，方案 §9）：按需加载的新模块都不应该出现在首屏入口里。判断依据是这些模块的字符串内容，
        // 压缩不会改写它们（对象键、函数名会被压缩，所以不用它们）：
        // - 搜索索引里设计变量的链接前缀（virtual:ddmc-search-index，第一次打开搜索弹窗才加载）；
        // - 「写页面配置」指南正文里的一句话（docs/guides/page-config.mdx「动作」一节，每篇指南是单独的按需 chunk）。
        //   这句话只在正文里，不是标题，所以不会随指南列表或搜索索引出现；改写这句话时要同步改这里，否则正向对照会失败；
        // - 页面配置引用写法 $mock（楼层用法片段 virtual:ddmc-block-usage 与页面引擎都含有）；
        // - 叮咚图标的 SVG 源码 <svg（组件预览与图标图库用的 Icon 数据，按需加载）。外壳自己的图标（跟进计划 F2：lucide-react、@gravity-ui/icons）
        //   不是 SVG 源码，是包里的 createElement 调用，只打进用到的那几个，随外壳一起进首屏，预算里已经算着；
        // - 示例代码里的 JSX 源码写法 onPress={() => {}}（?demo-source 截取的代码文本，随组件详情按需加载；编译后的 JSX
        //   是函数调用，产物里不会有这种写法，所以它只可能来自截取的代码）。方案 §9 列了「示例代码」，任务 3 把这一条
        //   留给了这里。
        // 每条都附正向对照：dist 里别处确实有它。
        const markers: [string, string][] = [
          ['/tokens/color#token-color.', '搜索索引'],
          ['一共 8 种', 'MDX 指南正文'],
          ['$mock', '楼层用法片段'],
          ['<svg', '图标 SVG'],
          ['onPress={() => {}}', '示例代码'],
          // 跟进计划 F5（R2，补充说明裁定 3）：语法高亮（Shiki 与它的 tsx 语法）只在组件页与指南用到时按需加载。标记是 tsx 语法的 scopeName，
          // 只在语法定义里出现
          ['source.tsx', '语法高亮（Shiki 的 tsx 语法）'],
        ]
        const everyJs = allJsFiles.map((f) => readFileSync(join(distDir, 'assets', f), 'utf8'))
        for (const [marker, what] of markers) {
          expect(entryContent, `首屏入口不应该包含${what}（标记 ${marker}）`).not.toContain(marker)
          expect(everyJs.some((text) => text.includes(marker)), `产物里别处应该能找到${what}（标记 ${marker}，正向对照）`).toBe(true)
        }

        // 语法高亮的按需 chunk：只有一个（Shiki 核心、JavaScript 正则引擎、用到的语法都在里面或它静态引入的 chunk 里），gzip 后不超过 R2 的 200 KB
        const highlightChunks = allJsFiles.filter((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes('source.tsx'))
        expect(highlightChunks, '带 tsx 语法的 chunk 只有一个').toHaveLength(1)
        const entryFiles = new Set(scripts.map((p) => p.split('/').at(-1)!))
        const closure = chunkClosure(join(distDir, 'assets'), highlightChunks[0]!, entryFiles)
        const gzipBytes = closure.reduce((sum, f) => sum + gzipSync(readFileSync(join(distDir, 'assets', f))).length, 0)
        expect(gzipBytes, `语法高亮按需加载 ${closure.join('、')}，gzip 后共 ${gzipBytes} 字节`).toBeLessThanOrEqual(HIGHLIGHT_CHUNK_GZIP_LIMIT)
      } finally {
        docsBuild.dispose()
      }
    },
    30000,
  )
})

// 清单瘦身（跟进计划 F6，补充说明裁定 3；来自接手分支 T6 评审）：dist-manifest/{components,blocks}.json 的每个条目有 rules（rules.md 全文）、
// propsSchema、variants 等很多字段，文档站只用 name、label、layer 与 tokens（「用到的设计变量」与设计变量页的「使用它的组件与楼层」，
// src/data/manifest.ts）。整份读进来时按需加载的清单 chunk 约 0.90 MB（T6 加 rules 之前约 0.39 MB）。使用规则正文另有出处（各组件的 rules.md
// 按 ?raw 按需加载），清单里的不用。这里钉住：清单所在的 chunk 里没有任何条目的 rules 正文，也没有 propsSchema、variants 字段；
// 正向对照：每个条目的中文名都在（清单确实读进来了）。
describe('构建产物：文档站读的清单只带用到的字段', () => {
  it(
    '清单所在的 chunk 不含 rules 全文与 propsSchema、variants，条目的中文名都在',
    async () => {
      if (missingManifestFiles(MANIFEST_DIR).length > 0) generateManifest(MANIFEST_DIR)
      const entries = REQUIRED_MANIFEST_FILES.flatMap(
        (name) => JSON.parse(readFileSync(join(MANIFEST_DIR, name), 'utf8')) as { name: string; label: string; rules?: string }[],
      )
      const withRules = entries.filter((entry) => typeof entry.rules === 'string' && entry.rules.length > 0)
      expect(withRules.length, '前提：清单条目带着 rules 全文').toBeGreaterThan(0)
      const docsBuild = await buildDocs(APP_ROOT)
      try {
        const assetsDir = docsBuild.assetsDir
        const manifestChunks = readdirSync(assetsDir)
          .filter((f) => f.endsWith('.js'))
          .filter((f) => readFileSync(join(assetsDir, f), 'utf8').includes('dist-manifest/components.json'))
        expect(manifestChunks, '读清单（glob 键 dist-manifest/components.json）的 chunk 只有一个').toHaveLength(1)
        const text = readFileSync(join(assetsDir, manifestChunks[0]!), 'utf8')
        // 断言写成布尔值：chunk 有几百 KB，失败时不把整段内容打进日志
        for (const entry of entries) expect(text.includes(entry.label), `${entry.name} 的中文名应该在清单 chunk 里（正向对照）`).toBe(true)
        for (const entry of withRules) {
          // rules 里一行足够长、不含引号与反斜杠（这几个字符进产物时会被转义）的正文，作为这份 rules 的标记
          const line = entry.rules!.split('\n').find((l) => l.trim().length >= 12 && !/['"`\\]/.test(l))
          if (line === undefined) continue
          expect(text.includes(line), `清单 chunk 里不应该有 ${entry.name} 的 rules 正文（${line.trim()}）`).toBe(false)
        }
        expect(/propsSchema"?:/.test(text), '清单 chunk 里不应该有 propsSchema 字段').toBe(false)
        expect(/variants"?:/.test(text), '清单 chunk 里不应该有 variants 字段').toBe(false)
      } finally {
        docsBuild.dispose()
      }
    },
    30000,
  )
})
