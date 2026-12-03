// 文档站的 Vitest 配置：四个 project。
// - "unit"（node）：跑真实 `vite build`（fix round 1 item 2 的「构建产物 CSS」检查），不碰浏览器。
//   与 ui/biz/blocks/page 的 "unit" project 一样展开 `uiVitestPreset`：test/blur-scale.test.ts 在
//   node 里 SSR 渲染 BlurScale，经 TokenRow 间接 import 了 `@ddmc-ds/ui` 主入口（含 antd-mobile），
//   不展开时 Node 直接 require antd-mobile 的 CJS 入口、把它引用的 .css 当 JS 解析，报 SyntaxError
//   （原因见 packages/ui/vitest-preset.ts 顶部注释）。
// - "browser"：复用 `@ddmc-ds/ui/vitest-preset` 的 `uiBrowserProject`，setupFiles 加载文档站自己的
//   `docs.css`（不是 `@ddmc-ds/ui/styles.css`）——fix round 1 之前这里直接用 ui 的样式表，测试完全
//   绕开了 docs.css 自己的 `@source` 配置，`docs.css` 的 `@source` 路径写错也测不出来。
//   任务 9b 起它也接真实的 `docsIconSubsetPlugin`（与 vite.config.ts 相同的子集），测试里的预览应用与开发服务器加载同样多的
//   模块，见 plainBrowserProject 的注释。跟进计划 F2 起它还有一个 globalSetup（test/global-setup.ts）：用例开始前重新生成 dist-manifest/
//   （每次都生成，0.3 秒；F2 评审 M4 之前是「不在才生成」），干净检出上不用先手动 `pnpm manifest`，旧的清单也不会被照单全收。
// - "icon-safety-net" / "icon-safety-net-counterproof"（阶段 3 任务 4 fix round 1 item 2）：与
//   "browser" 同一套预设，各自的 Vite 流水线里接入真实的 `docsIconSubsetPlugin`——前者传入
//   真实的 `collectDocsIconNames()` 结果（渲染文档站会展示的全部示例/页面，断言零个
//   `data-ddmc-icon-missing`，见 test/icon-safety-net.test.tsx 顶部注释：这是给文档站补的、
//   apps/export/test/export.test.ts 的等价物），后者传入"真实子集去掉一个已知会用到的图标"
//   （证明前者的断言不是环境凑巧一直全绿，见 test/icon-safety-net-counterproof.test.tsx）。两者
//   传给插件的 iconNames 不同，必须是各自独立的 Vite 开发服务器/project，不能靠同一个 "browser"
//   project 在不同测试之间切换插件配置——Vite 插件是每个 project 固定一份的，不是按测试文件动态换。
//   两个文件都特意放在 `test/` 顶层而不是 `test/browser/` 下："browser" project 的 include 是
//   `test/browser/**/*.test.tsx`，放在别处才不会被它捡到。任务 9b 起 "browser" 接的是与安全网相同的真实子集，
//   安全网被它捡到只是重复跑一遍；反证那条被它捡到则会失败——"browser" 的子集里有反证特意去掉的 Cart。
//   （这两个 project 可以并进 "browser"，评审决定暂不合并，配置保持四个 project。）
// 并发与顺序（浏览器测试偶发超时的排查，见合并请求）：「第一个整页加载 /components/Button 的用例」（surface-layers、preview-theme、theme、
// pages-overview 各文件的第一条）在 CI 上机器忙时偶发 `Test timed out in 15000ms` / `Matcher did not succeed in time`。同一页面单独、冷启动
// 加载只要约 0.65 秒；整套并行时这一条要 5～9 秒，CPU 一抢就到 15 秒以上。原因是 CPU 超订，不是页面变重（!18 前后：单独冷启动都是 0.6～1.6 秒，
// 去掉 unit 以后第一个用例都是 5～6 秒）：
// - Vitest 浏览器模式默认开「核数 − 1」个标签页（14 核机器上 13 个），13 个标签页同时冷加载整个应用（每个约 250 个模块），谁排在最前谁的第一个用例承担冷启动
//   （vitest 把上次慢的文件排在最前，所以总是那几个文件）；
// - node 的 "unit" project 同时也开 13 个 worker，里面好几条是真实 `vite build`（build-css、component-markdown、build-lazy 每条 22～35 秒），在同一时间窗吃满 CPU；
//   CI 里 docs 还和 export 同时开始。
// 处理：unit 排在浏览器类 project 之后（sequence.groupOrder），浏览器类 project 同时打开的标签页限制为 BROWSER_MAX_WORKERS。不改任何超时与断言。
// （同一 groupOrder 的 project 的 maxWorkers 必须相同，所以四个浏览器类 project 都带同一个值，test/test-concurrency.test.ts 守着。）
// 实测（14 核 Apple 芯片 Mac，docs 与 export 同时跑，4 个文件里最慢的第一个用例）：
// - 不加压：现状 7.9～9.1 秒 → 4.3～4.9 秒；docs 整套 39～41 秒 → 48～49 秒（export 反而快约 4 秒）；
// - 14 个空转进程加压（负载约 100）：现状 11.9～14.1 秒（逼近上限）→ 7.1～11.0 秒；
// - 24 个空转进程加压：现状两轮都挂（16.5～17.9 秒，4～6 条超时）→ 4 个标签页 7.3～11.0 秒、没有第一个用例超时（5 轮）。
// 「预热开发服务器」（server.warmup）试过，没有效果（瓶颈在 CPU 争抢，不在服务器转换），没有采用。复现办法：起 14～24 个空转进程
// （`( while :; do :; done ) &`）后在本目录跑 `pnpm exec vitest run`，同时在 apps/export 里跑 `pnpm test`，对照改动前后。
// `server.fs.allow` 必须包含仓库根目录——文档站的数据模块用 `import.meta.glob` 读取 apps/docs 之外的
// content/、packages/*/src/**/rules.md，测试跑的开发服务器默认只放行项目自身目录。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import { uiBrowserProject, uiVitestPreset } from '@ddmc-ds/ui/vitest-preset'
import { docsDataPlugins } from './scripts/docs-plugins.js'
import { collectDocsIconNames, docsIconSubsetPlugin } from './scripts/icon-subset.js'
import { SHIKI_OPTIMIZE_DEPS } from './scripts/optimize-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
/** 浏览器类 project 同时打开的标签页数（当前单预览约 1,524 个模块请求、峰值 701 并发，多标签页共用渲染进程会超 Chromium 1,350 请求上限）；test/test-concurrency.test.ts 守着 */
const BROWSER_MAX_WORKERS = 1
/** 组件页的「设计变量」一节读 dist-manifest/（git 忽略的构建产物）：在这个 project 的用例开始前重新生成，见文件里的说明 */
const MANIFEST_GLOBAL_SETUP = fileURLToPath(new URL('./test/global-setup.ts', import.meta.url))

// 与 vite.config.ts 同一个真实子集（渲染文档站会展示的全部实现/示例/content 用到的图标名）——
// icon-safety-net 系列的两个 project 都从这份结果派生，不是各自重新扫描一遍。
const DOCS_ICON_NAMES = collectDocsIconNames(REPO_ROOT)

// 文档站额外用到 marked/react-router，以及图标包 lucide-react、@gravity-ui/icons（跟进计划 F2；预设的默认列表里都没有）：不预先声明会在测试运行中途才发现
// 这几个依赖需要预打包，触发一次重载（"Vite unexpectedly reloaded a test"），偶发导致收尾卡住。图标包每个图标一个模块（lucide-react 一千八百多个、Gravity UI
// 近八百个），预打包后各是一个文件。
// 跟进计划 F5 起还有语法高亮的 Shiki（只在按需 chunk code/HighlightedCode.tsx 里用到）：不预先声明的话，第一个渲染代码的用例才发现它，
// Vite 重新预打包、页面上出现两份 React，按需页面报「Cannot read properties of null (reading 'useContext')」（实测）。
// Shiki 的列表与 vite.config.ts（开发服务器）共用 scripts/optimize-deps.ts 的同一份（F5 评审 Minor 2）。
const EXTRA_OPTIMIZE_DEPS = ['marked', 'react-router', 'lucide-react', '@gravity-ui/icons', ...SHIKI_OPTIMIZE_DEPS]

/** 每个 project 必须各自调用一次 `uiBrowserProject`，不能像 "browser" project 原来那样共用同一个
 * 预设对象再展开——`browser.instances`（`[{ browser: 'chromium' }]`）是这份返回值里的一个嵌套对象，
 * spread（`...preset`/`...preset.test`）只做一层浅拷贝，多个 project 复用同一个预设对象时，这个
 * 嵌套的 instances 数组其实是同一个引用；Vitest 解析浏览器 project 时会给每个 instance 原地补上
 * 一个按所属 project 名派生的显示名（"<project 名> (<browser>)"），三个 project 共享同一个
 * instance 对象时，后两个 project 会读到第一个 project 已经写上去的名字，报重复定义（实测确认，
 * 不是查文档推断）。每次都新 new 一份 `uiBrowserProject()` 的返回值，从根上避免这个共享引用。 */
function browserPreset() {
  const preset = uiBrowserProject({ setupFiles: ['./src/docs.css'] })
  return { ...preset, test: { ...preset.test, maxWorkers: BROWSER_MAX_WORKERS } }
}

/** 原有的 "browser" project：调用一次 browserPreset() 拿自己专属的一份预设（不与别的 project 共用同一个预设对象，
 * 原因见 browserPreset 上面的注释）。
 *
 * 任务 9b：接上与 vite.config.ts 相同的文档站图标子集插件（真实子集 DOCS_ICON_NAMES），让测试里的预览应用与开发服务器、生产构建
 * 加载同样的东西。没接的时候 raw-svgs.ts 是全量 glob，测试里每个预览应用多请求 620 个图标模块（1,562 个请求，开发服务器上是 940 个），
 * 组件页的两个预览一起加载就可能超过浏览器对一个渲染进程同时进行的请求数上限（实测 1,350），超出的请求直接失败
 * （net::ERR_INSUFFICIENT_RESOURCES），预览应用不启动——等真实预览渲染的用例因此约一成失败。test/test-env-parity.test.ts 守着这一点。 */
function plainBrowserProject() {
  const preset = browserPreset()
  return {
    server: { fs: { allow: [REPO_ROOT] } },
    plugins: [react(), tailwindcss(), docsIconSubsetPlugin({ iconNames: DOCS_ICON_NAMES }), ...docsDataPlugins()],
    ...preset,
    test: { ...preset.test, globalSetup: [MANIFEST_GLOBAL_SETUP], sequence: { groupOrder: 0 } },
    optimizeDeps: {
      ...preset.optimizeDeps,
      include: [...preset.optimizeDeps.include, ...EXTRA_OPTIMIZE_DEPS],
    },
  }
}

/** "browser" project 的通用底子（server.fs.allow、react/tailwind 插件、优化依赖列表）+ 一个
 * docsIconSubsetPlugin 实例（真实机制，不是重新实现的模拟版，iconNames 由调用方给）、独立的 project 名与专属的单文件
 * include——icon-safety-net/icon-safety-net-counterproof 两个 project 只有 iconNames 不同，共用
 * 这一份工厂，不重复写四遍几乎一样的 project 配置对象。 */
function iconSubsetBrowserProject(name: string, testFile: string, iconNames: string[], groupOrder: number) {
  const preset = browserPreset()
  return {
    server: { fs: { allow: [REPO_ROOT] } },
    plugins: [react(), tailwindcss(), docsIconSubsetPlugin({ iconNames }), ...docsDataPlugins()],
    ...preset,
    test: { ...preset.test, name, include: [testFile], sequence: { groupOrder } },
    optimizeDeps: {
      ...preset.optimizeDeps,
      include: [...preset.optimizeDeps.include, ...EXTRA_OPTIMIZE_DEPS],
    },
  }
}

/** "system-dark" project（组件暗黑模式 D5 评审 Minor 6）：与 "browser" project 同一套底子，只是浏览器上下文是系统深色（Playwright 的 colorScheme）——
 * 外壳选「跟随系统」时预览跟随系统深色的路径（color-scheme: light dark 不闪白底、蒙层与 isolation 跟着系统）要在真的系统深色下核对。
 * 单独一个 project、单独一个浏览器上下文：不在 "browser" project 的页面上临时切换系统配色，免得影响同时在跑的别的用例。
 * 用例放在 test/system-dark/，"browser" 与 "unit" 都不会捡到。 */
function systemDarkBrowserProject() {
  const project = plainBrowserProject()
  return {
    ...project,
    test: {
      ...project.test,
      name: 'system-dark',
      include: ['test/system-dark/**/*.test.tsx'],
      sequence: { groupOrder: 1 },
      browser: { ...project.test.browser, provider: playwright({ contextOptions: { viewport: { width: 1280, height: 960 }, colorScheme: 'dark' } }) },
    },
  }
}

export default defineConfig({
  test: {
    projects: [
      {
        ...uiVitestPreset,
        // Track F：component-token-visibility.test.ts 等会 import data/contracts.ts，后者依赖
        // navIndexPlugin() 的虚拟模块 `virtual:ddmc-nav-index`——即使这是 "node" environment，
        // Vitest 底层仍然用 Vite/vite-node 做模块解析，没有注册这个插件的话这个说明符会
        // 解析不到，报 "Failed to resolve import"。navIndexPlugin() 现在与其它构建期数据插件
        // 一起由 docsDataPlugins() 统一提供（见 scripts/docs-plugins.ts）。
        plugins: docsDataPlugins(),
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/**/*.test.ts'],
          exclude: ['test/browser/**'],
          // 排在全部浏览器类 project（groupOrder 0..3）之后：真实 `vite build` 的测试不与浏览器测试抢 CPU，见上面「并发与顺序」
          sequence: { groupOrder: 4 },
          ...uiVitestPreset.test,
        },
      },
      plainBrowserProject(),
      systemDarkBrowserProject(),
      iconSubsetBrowserProject('icon-safety-net', 'test/icon-safety-net.test.tsx', DOCS_ICON_NAMES, 2),
      iconSubsetBrowserProject(
        'icon-safety-net-counterproof',
        'test/icon-safety-net-counterproof.test.tsx',
        DOCS_ICON_NAMES.filter((name) => name !== 'Cart'),
        3,
      ),
    ],
  },
})
