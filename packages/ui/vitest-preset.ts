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
