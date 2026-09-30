import { playwright } from '@vitest/browser-playwright'

// 共享的 Vitest "unit"（node 环境）project 配置片段（`@ddmc-ds/ui/vitest-preset`）。
//
// antd-mobile 5.43.0 没有 package.json "exports" 字段："main" 指向 `./cjs/index.js`（内部逐个
// 组件 `require` 自己的 `.css`，用的是 CJS `require`，不是 ES `import`），"module" 才是 ESM 版本
// （`./es/index.js`，`.css` 走的是 ES `import` 语句）。要让 `@ddmc-ds/ui` 的主入口（`Sheet`/`Toast`
// 等用到 antd-mobile 的组件）在纯 node 环境（比如 `renderToStaticMarkup` 之类的 SSR 测试）能正常
// import，缺一不可的两件事（实测得出，不是查文档推断）：
//
// 1. `ssr.noExternal` 把 antd-mobile 标记为不外部化——默认情况下 Vitest/Vite 把 node_modules 依赖
//    当 SSR "external" 处理，外部化后 Node 直接 `require()`/`import` 这些文件，完全不经过 Vite 的
//    转换管线；`test.server.deps.inline` 是 Vitest 自己的等价开关，两个一起设（前者是 Vite 原生
//    机制，在 workspace/projects 模式下更可靠；后者留着是为了未来版本更依赖这个 API 时也生效）。
// 2. `ssr.resolve.mainFields: ['module', 'main']` 让"不外部化"的依赖优先解析到 ESM 版本
//    （`es/index.js`），而不是 Node 默认优先的 "main"（`cjs/index.js`）——只把依赖标记成"内联"但
//    还是解析到 CJS 入口的话，Vite 处理一个已经是 CJS 语法（`require("./xxx.css")`）的文件时也无法
//    把这行 `require` 转换成无副作用的空模块，同样的 SyntaxError 会原样出现。只有解析到 ESM 版本
//    （`import './xxx.css'`），Vite 内置的 CSS 插件才能识别这是一个 CSS 导入并在 SSR 场景下转成空
//    模块。
//
// `packages/ui`、`packages/biz`、`packages/blocks`、`packages/page` 的 `vitest.config.ts` 在各自
// "unit" project 里展开这个片段——项目级的 `ssr` 直接展开，`test` 里的 `server` 展开进自己的 `test`：
//
// ```ts
// import { uiVitestPreset } from '@ddmc-ds/ui/vitest-preset'
// // ...
// {
//   ...uiVitestPreset,
//   test: { name: 'unit', environment: 'node', include: [...], exclude: [...], ...uiVitestPreset.test },
// }
// ```
//
// 只有经过 Vitest/Vite 的场景才用得上这个片段。`tools/*`（清单生成脚本等）是纯 node/tsx 脚本，
// 不跑 Vite，没有"内联/外部化"这个概念——那类场景应该改用完全不碰 antd-mobile 的
// `@ddmc-ds/ui/contracts` 入口，而不是指望这个片段。
export const uiVitestPreset = {
  ssr: {
    noExternal: ['antd-mobile'] as (string | RegExp)[],
    resolve: {
      mainFields: ['module', 'main'] as string[],
    },
  },
  test: {
    server: {
      deps: {
        inline: ['antd-mobile'] as (string | RegExp)[],
      },
    },
  },
}

// 共享的 Vitest "browser"（Playwright Chromium）project 配置（`@ddmc-ds/ui/vitest-preset` 的
// `uiBrowserProject`）。`packages/ui`、`packages/biz`（后续 `packages/blocks`、`packages/page`）的
// `vitest.config.ts` 都用它，只有 `plugins`（`react()`/`tailwindcss()`，每个包各自 import 自己的
// 插件实例，不能共享同一份实例）和 `setupFiles`（ui 用相对路径 `./src/styles.css`，其余包用包名
// `@ddmc-ds/ui/styles.css`）留在各自的 `vitest.config.ts` 里，其余全部收在这里：
//
// ```ts
// import { uiBrowserProject } from '@ddmc-ds/ui/vitest-preset'
// // ...
// {
//   plugins: [react(), tailwindcss()],
//   ...uiBrowserProject({ setupFiles: ['@ddmc-ds/ui/styles.css'] }),
// }
// ```
//
// `isUiPackage`（默认 false）：见下面 `optimizeDeps.include` 里 antd-mobile 两条的注释——只有
// `packages/ui/vitest.config.ts` 自己调用这个函数时需要传 `true`，其余全部保持默认。
//
// 截图像素比例必须是 1:1（CSS px = PNG px），下次要跟 Figma 逐像素比对时这个前提不能破——
// Vitest 浏览器模式默认会给 Playwright 开一个较小的浏览器视口，测试代码里 `page.viewport(DEVICE.width, DEVICE.height)`
// （DEVICE 取自 layout.screen，设计负责人 2026-09-30 决定 D-7 起为 390×844）设置的是"测试内容"的视口，跑在编排页面内嵌的 iframe 里；当外层 Playwright 视口不够放下这个 iframe
// （加上编排页面自身的 UI）时，编排页面会把 iframe 整体缩小以适应窗口——截图这块 iframe 得到的 PNG
// 就带上了这个缩放（实测约 0.888 倍：72px 的元素截出来只有 64px）。用 `playwright()` 的
// `contextOptions.viewport` 把外层 Playwright 视口显式设大（1280×960，比项目里用到的最大内容视口
// layout.screen（390×844，D-7）宽裕很多），编排页面就不再需要缩放 iframe，`packages/ui/test/browser/screenshot-scale.test.tsx`
// 断言的就是这件事。
export function uiBrowserProject({ setupFiles, isUiPackage = false }: { setupFiles: string[]; isUiPackage?: boolean }) {
  // 避免首次运行时 Vite 依赖预打包中途发现新依赖触发 reload（vitest 会提示 "may cause tests
  // to fail, lead to flaky behaviour"）；这里的包都是浏览器测试必然会用到的。
  // antd-mobile 必须预打包（而不是等 Vite 运行中发现），否则它内部引用的 react 会被单独
  // 打成另一份 chunk，和应用自己这份 react 实例不是同一个单例，导致 antd-mobile 组件内部
  // 调用 useContext/useState 等 hook 报 "Invalid hook call" / "Cannot read properties of
  // null (reading 'useContext')"（两份 react 各自的 dispatcher 对不上）。
  //
  // 但 antd-mobile 这两条不能直接写死成裸的包名——`optimizeDeps.include` 的裸包名形式要求这个
  // 依赖能从"当前项目"（这个 vitest project 所在的包）的 node_modules 直接解析到；`react`/
  // `react-dom`/`zod` 对 ui/biz/blocks/page/docs 都成立（各自 package.json 都直接声明了这三个
  // 依赖），但 `antd-mobile` 只有 `packages/ui` 自己在 package.json 里声明——biz/blocks/page/docs
  // 按依赖方向约定不直接依赖 antd-mobile（只经 `@ddmc-ds/ui` 间接用到），从它们的包目录解析
  // "antd-mobile" 会失败，实测触发 Vite 的
  // `Failed to resolve dependency: antd-mobile, present in client 'optimizeDeps.include'`
  // （和 zh-CN.js 那条一样）警告——不是报错，测试照常能跑，但这两行警告会在 biz/blocks/page/docs
  // 每次测试都出现，噪音大且容易掩盖真正的问题。Vite 的 `optimizeDeps.include` 支持"嵌套"写法
  // `'<包名> > <依赖名>'`：告诉依赖扫描器"按 <包名> 自己的 node_modules 去解析 <依赖名>"，而不是
  // 从当前项目根解析——`'@ddmc-ds/ui > antd-mobile'` 对 biz/blocks/page/docs 都能正确解析到
  // `packages/ui/node_modules` 下的 antd-mobile。只有 `packages/ui` 自己跑测试时例外：这时
  // "当前项目"就是 `@ddmc-ds/ui` 本身，嵌套写法里的 `@ddmc-ds/ui` 不是"自己的一个依赖"（包不会把
  // 自己列进自己的 dependencies），Vite 解析不到，需要退回裸包名形式——`isUiPackage: true` 就是
  // 这个例外的开关，只有 `packages/ui/vitest.config.ts` 自己调用时传。
  const antdMobileEntries = isUiPackage ? ['antd-mobile', 'antd-mobile/es/locales/zh-CN.js'] : ['@ddmc-ds/ui > antd-mobile', '@ddmc-ds/ui > antd-mobile/es/locales/zh-CN.js']
  return {
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime', 'zod', ...antdMobileEntries],
    },
    test: {
      name: 'browser',
      include: ['test/browser/**/*.test.tsx'],
      setupFiles,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright({ contextOptions: { viewport: { width: 1280, height: 960 } } }),
        instances: [{ browser: 'chromium' as const }],
      },
    },
  }
}
