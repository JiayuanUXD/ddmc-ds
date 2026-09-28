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
// 阶段 3 任务 8 曾经上调至 76 万：任务新增 3 个组件（ProductImageTag/FrenzyPriceTag/PriceTextTag）+
// Tag 的自定义色调/渐变扩展，这些契约（含中文名/说明/变体）经 `@ddmc-ds/ui` 的契约清单被文档站
// 首屏间接引用，带来约 1.9 万字节的合法体积增长（实测 718655 字节）；当时把"契约要校验设计变量
// 路径"这个新能力的清单开销从原本会打进首屏的完整 tokens.json（300KB+）优化到按 $type 分组、只存
// 路径字符串的精简清单（约 13KB），但精简清单本身仍然经 `packages/ui/src/contract/token-ref.ts`
// 被打进了这份首屏产物——只是"小"，不是"没有"。
//
// Task 8 fix round 1 #2（ruling P3-R16）发现这正是问题所在：检查一个设计变量路径是否存在、`$type`
// 是否匹配，是写组件代码时的「授权时校验」，不该在浏览器运行时做，因此不该有任何形式的清单（哪怕
// 只有路径字符串）出现在运行时产物里。修复后 `token-ref.ts` 的 `tokenPathSchema` 只做语法校验、
// `resolveTokenVar` 只做纯字符串计算，两者都不再 import 任何清单；存在性/`$type` 校验移到 node 端
// （`@ddmc-ds/tokens/manifest` 的 `isTokenOfKind`，供 `check:pages` 与各包测试调用，不出现在任何
// 浏览器可执行产物里）。
//
// 移除清单依赖后实测首屏入口从 718655 字节降到 706039 字节，减少 12616 字节——与被移除的精简清单
// `tokens-lite.json`（约 13KB 原始文件体积）量级吻合，证明减少的确实是清单本身，不是别的东西被
// 意外摇掉。706039 没有完全回到 70 万以内（还差约 6039 字节）：这部分不是清单残留（本文件同目录的
// 一次性检查已经在实际构建产物里 grep 过 `byType`/`generatedAt`/`figmaPath` 等清单专属字段与
// `add-to-cart-bar.ai-badge-radius` 这个清单条目字符串，确认为 0），而是任务 8 新增 3 个组件
// （ProductImageTag/FrenzyPriceTag/PriceTextTag）+ Tag 的自定义色调/渐变契约字段本身的中文名/说明/
// 变体内容——这部分体积从任务 8 起就一直存在，与本轮修的"清单不该打进运行时"是两件独立的事，不必
// 也不应该为了凑一个整数阈值去删减真实组件的文档内容。
//
// ENTRY_BUDGET_BYTES 因此没有精确恢复到 70 万，而是定在 71 万：留了约 4000 字节给近期正常波动
// （字体加载 hash、依赖版本号等无关紧要的字节级抖动），但远低于任务 8 定的 76 万——那 6 万字节的
// 差额里，约 12616 字节是本轮修复删掉的清单本身，其余部分本来就不需要那么大的余量。
//
// 阶段 3 任务 9 上调至 71.6 万：新增 NoticeBar/Notification 两个组件的契约（中文名/说明/变体，
// 共 11 个变体）经 `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏入口从 706039 字节
// 增长到 712454 字节（+6415 字节），与任务 8 新增 3 个组件时的量级一致，是"新增真实组件的文档
// 内容"这一类合法体积增长，不是清单泄漏（本文件下方的 byType/generatedAt/figmaPath 等回归断言
// 已在本轮重新跑过，全部通过）。71.6 万在实测值上留了约 3500 字节余量，同样不是精确到字节的
// 整数凑数。
//
// 阶段 3 任务 10 上调至 72.1 万：新增 Dialog 组件的契约（6 个变体，含 actions 嵌套数组每个字段的
// 中文名+说明）经 `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏入口从 712454 字节增长到
// 716919 字节（+4465 字节），与任务 8/9 新增组件时的量级一致，是同一类"新增真实组件的文档内容"
// 合法体积增长（本文件下方的 byType/generatedAt/figmaPath 等回归断言已在本轮重新跑过，全部通过，
// 不是清单泄漏）。
//
// 同一批次（阶段 3 任务 10）随后新增 Menu 组件的契约（1 个变体），实测首屏入口从 716919 字节
// 继续增长到 718788 字节（+1869 字节），同一类合法体积增长，因此再次上调到 72.3 万：在最终实测值
// 718788 上留了约 4200 字节余量，延续之前几轮"留约 3500-4000 字节应对正常波动"的做法，同样不是
// 精确到字节的整数凑数。
//
// 阶段 3 任务 11 上调至 72.8 万：新增 TabBar/LocationBar 两个组件的契约（TabBar 的 items 是嵌套
// 数组，每个 tab 项 + 其 badge 子对象的每个字段都要中文名/说明，LocationBar 2 个变体）经
// `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏入口从 718788 字节增长到 724647 字节
// （+5859 字节），与任务 8/9/10 新增组件时的量级一致，是同一类"新增真实组件的文档内容"合法体积
// 增长（本文件下方的 byType/generatedAt/figmaPath 等回归断言已在本轮重新跑过，全部通过，不是清单
// 泄漏）。72.8 万在最终实测值 724647 上留了约 3350 字节余量，延续之前"留约 3500-4200 字节应对
// 正常波动"的做法，不是精确到字节的整数凑数。
//
// 阶段 3 任务 12 上调至 73.6 万：新增 Tabs/SegmentedFilter 两个组件的契约（Tabs 4 个变体、
// SegmentedFilter 3 个变体，含嵌套 items/value 对象每个字段的中文名/说明）经 `@ddmc-ds/ui` 的
// 契约清单被文档站首屏间接引用，实测首屏入口从 724647 字节增长到 732418 字节（+7771 字节），与
// 任务 8/9/10/11 新增组件时的量级一致，是同一类"新增真实组件的文档内容"合法体积增长（本文件下方
// 的 byType/generatedAt/figmaPath 等回归断言已在本轮重新跑过，全部通过，不是清单泄漏）。73.6 万
// 在最终实测值 732418 上留了约 3580 字节余量，延续之前"留约 3350-4200 字节应对正常波动"的做法，
// 不是精确到字节的整数凑数。
//
// 阶段 3 任务 13a（Input/TextArea）上调至 74.1 万：新增 Input/TextArea 两个组件的契约（Input 4 个
// 变体、TextArea 3 个变体）经 `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏入口从 732418
// 字节增长到 737039 字节（+4621 字节），与任务 8/9/10/11/12 新增组件时的量级一致，是同一类"新增
// 真实组件的文档内容"合法体积增长（本文件下方的 byType/generatedAt/figmaPath 等回归断言已在本轮
// 重新跑过，全部通过，不是清单泄漏）。74.1 万在最终实测值 737039 上留了约 3961 字节余量，延续之前
// "留约 3350-4200 字节应对正常波动"的做法，不是精确到字节的整数凑数。
//
// 阶段 3 任务 13a（Keyboard）上调至 74.4 万：新增 Keyboard 组件的契约（3 个变体）经
// `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏入口从 737039 字节增长到 740379 字节
// （+3340 字节），与前面几轮新增组件时的量级一致，是同一类"新增真实组件的文档内容"合法体积增长
// （本文件下方的 byType/generatedAt/figmaPath 等回归断言已在本轮重新跑过，全部通过，不是清单
// 泄漏）。74.4 万在实测值 740379 上留了约 3621 字节余量，延续之前"留约 3350-4200 字节应对正常
// 波动"的做法，不是精确到字节的整数凑数。
//
// 阶段 3 任务 13a（Dialog 切换到 Input）不需要上调：Dialog 的 input 示例改用 Input 组件后，实测
// 首屏入口从 740379 字节变为 740314 字节（-65 字节，移除了原来临时拼在示例里的内联样式代码，比
// 新增的 Input 引用本身更小——Input 模块已经因为自己的契约注册被打进首屏，这里只是多一条引用边，
// 不是新增一份模块体积），仍在 74.4 万以内，阈值不变。
//
// 阶段 3 任务 13b（Swiper、ImageViewer）上调至 74.8 万：新增 Swiper（2 个变体）、ImageViewer
// （2 个变体）两个 antd 封装组件的契约经 `@ddmc-ds/ui` 的契约清单被文档站首屏间接引用，实测首屏
// 入口从 740314 字节增长到 744193 字节（+3879 字节），与前面几轮新增组件时的量级一致，是同一类
// "新增真实组件的文档内容"合法体积增长——两个组件的实现本身（antd-mobile、CSS）只出现在按需加载
// 的 ComponentPage/预览 chunk，不在首屏（本文件下方的反向检查断言首屏不直接包含 antd-mobile，
// 本轮重新跑过，通过）。74.8 万在实测值 744193 上留了约 3807 字节余量，延续之前"留约 3350-4200
// 字节应对正常波动"的做法，不是精确到字节的整数凑数。
//
// 阶段 3 修复轮 Track A（跨组件 API 约定）上调至 75.2 万：本轮不新增组件，但改写了约 20 个 ui/biz/
// blocks 契约的回调/参数（onChange/onSelect/onIndexChange 等补上对象 payload 声明；Tabs/TabBar/
// SegmentedFilter/Input/TextArea 的 onChange 改为可选；CartButton 的 state 三态拆成 state 两态 +
// 独立 disabled；CartButton/NavBar/AddToCartBar/TabBar 的角标统一成 badge 对象；TabBar/Menu 新增
// ariaLabel、Stepper/QuantityControl 新增 itemLabel，均带中文名/说明），这些是 CONVENTIONS.md 明确
// 要求、经文档站契约清单间接引用的真实文档内容变化，不是清单或架构层面的膨胀。落地前先把本轮新增的
// 说明文字尽量收紧（去掉重复的"原名 X，CONVENTIONS.md §N：完整道理"这类在 rules.md/CONVENTIONS.md
// 里已经有的解释，contract 里只留一句话结论），把首屏入口从最初的 750297 字节压到 748574 字节
// （省下 1723 字节），仍比 74.8 万的阈值多 574 字节，因此在此基础上上调到 75.2 万——延续之前
// "留约 3350-4200 字节应对正常波动"的做法（748574 上留约 3426 字节），不是精确到字节的整数凑数。
// 本文件下方的 byType/generatedAt/figmaPath 等回归断言、反向检查（首屏不含 antd-mobile）均已在
// 本轮重新跑过，全部通过，不是清单泄漏；真正消除"契约被完整打进首屏"这个根因是阶段 3 修复轮 Track F
// （I2/I3：生成式导航索引、按 source 懒加载契约/示例/rules.md、componentMarkers 改用 *.meta.ts）
// 的职责，不在本轮范围内。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const HISTORICAL_BASELINE_BYTES = 1_670_000
const ENTRY_BUDGET_BYTES = 752_000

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
      expect(
        entryContent,
        '首屏入口不应该包含与首屏功能无关的清单条目路径字符串（add-to-cart-bar.ai-badge-radius），这曾经是清单被整份打进首屏的证据',
      ).not.toContain('add-to-cart-bar.ai-badge-radius')
    },
    30000,
  )
})
