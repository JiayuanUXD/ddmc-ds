# @ddmc-ds/ui

DDMC 设计系统的基础组件包。三个入口：

- `@ddmc-ds/ui`（`src/index.ts`）：主入口，导出全部组件（含 `Sheet`/`Toast`/`DeviceProvider`）、契约与示例。只有这个包依赖 antd-mobile，浏览器/Vite 环境（应用代码、`*.demos.tsx`、Vitest 浏览器模式测试）用这个入口。
- `@ddmc-ds/ui/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出组件契约（`contracts`）、契约辅助函数（`defineContract`/`componentMarkers`/`Demo`）与取值工具（`spaceToPx`/`radiusToPx`）。纯 node/tsx 脚本（清单生成脚本、页面校验器等，阶段方案 §6）没有 Vite 的转换管线帮不上 CSS/antd-mobile 的忙，必须用这个入口而不是主入口。
- `@ddmc-ds/ui/vitest-preset`（`vitest-preset.ts`）：共享的 Vitest "unit"（node 环境）project 配置片段。antd-mobile 没有 package.json `exports` 字段，`main` 指向内部逐组件 `require` 自己 `.css` 的 CJS 版本；Vitest 默认把 node_modules 依赖当 SSR "external" 处理，外部化后这些 `require(".css")` 会直接报 `SyntaxError`。任何用 Vitest 在 node 环境（比如 `renderToStaticMarkup` 之类的 SSR 测试）里 import 主入口的包（`packages/ui` 自己，以及 `packages/biz`、`packages/blocks`、`packages/page`——这三个包的 `vitest.config.ts` 已经这样接了）都要在各自 `vitest.config.ts` 的 "unit" project 里展开这个片段：

  ```ts
  import { uiVitestPreset } from '@ddmc-ds/ui/vitest-preset'
  // ...
  {
    ...uiVitestPreset,
    test: { name: 'unit', environment: 'node', include: [...], exclude: [...], ...uiVitestPreset.test },
  }
  ```

  具体原理见 `vitest-preset.ts` 顶部注释。

  同一个文件还导出 `uiBrowserProject({ setupFiles })`：共享的 Vitest "browser"（Playwright Chromium）
  project 配置，`packages/ui`、`packages/biz`、`packages/blocks`、`packages/page`、`apps/docs` 的
  `vitest.config.ts` 都用它（`apps/export` 的浏览器测试目前没有用到这个共享片段，自己单独配置），
  只有 `plugins`（各包各自 import 自己的 `react()`/`tailwindcss()` 插件实例）和 `setupFiles`
  （各包引入自己样式表的路径不同）留在各自的 `vitest.config.ts` 里：

  ```ts
  import { uiBrowserProject } from '@ddmc-ds/ui/vitest-preset'
  // ...
  {
    plugins: [react(), tailwindcss()],
    ...uiBrowserProject({ setupFiles: ['@ddmc-ds/ui/styles.css'] }),
  }
  ```

  这里面把 Playwright 的外层浏览器视口显式设成 1280×960（比项目里用到的最大内容视口 layout.screen——
  390×844，D-7——宽裕很多），保证截图像素比例是 1:1（CSS px = PNG px）——不设的话 Vitest 浏览器模式的编排页面会把测试
  内容所在的 iframe 缩小以适应窗口，实测缩放比例约 0.888，`packages/ui/test/browser/screenshot-scale.test.tsx`
  断言的就是这个前提。

- `@ddmc-ds/ui/device-shell`（`src/device/DeviceShell.tsx`）：手机外壳 `DeviceShell`（设计负责人 2026-10-13 加，2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛），
  App 页面预览的展示层——文档站页面详情、页面总览卡片与单文件导出查看器用同一个，组件预览不加。纯 CSS 绘制的 iPhone 16 Pro 外观：黑色机身（黑边 + 深灰边缘、外圆角）、
  圆角屏幕（裁切内容）、顶部不画刘海也不画灵动岛、左侧操作按钮与两个音量键、右侧侧边按钮与相机控制（与机身齐平）。外壳加在屏幕外面，屏幕就是内容的大小
  （页面预览是 `layout.screen` 390×844，外壳按 iPhone 16 Pro 的比例、以屏幕宽度比 390/402 缩放），不缩小页面、不改页面本身。外壳给屏幕里的内容套上
  `InDeviceShell`（`src/device/in-device-shell.tsx`），告诉页面「在外壳的屏幕里」（2026-10-28 状态栏不再画灵动岛后目前没有组件消费它，保留给预览链路与以后的壳内外差异）；外壳画在别的文档里时（文档站的预览 iframe），
  由页面那一侧自己套 `InDeviceShell`（同一个子路径导出）。要不要套外壳由宿主决定（导出查看器在窄视口里不套）。只从这个子路径导出，不进主入口，
  不登记组件契约，不进组件清单与 AI 上下文（`device-shell.*` 等 app 层变量也不进 `pnpm manifest` 生成的 `tokenKind` 候选）。
  尺寸与颜色是 app 层的 `device-shell.*` 设计变量（`packages/tokens/src/app/device-shell.json`），只在 `src/device/device-shell.css` 里引用——
  `tools/token-lint/exemptions.json` 的 `TL_APP` 豁免只放行这一份样式表，包里其余代码照常不能引用 app 层变量。测试在 `test/browser/device-shell.test.tsx`。

## 浏览器测试约定：antd-mobile 封装组件的既有独立测试文件（不再强制新组件遵守）

antd-mobile 的 ESM 入口（`es/index.js` 第 1 行 `import './global'`）会向整个页面注入全局样式
（`es/global/global.css` 给 `body` 设置 `color`/`font-size`/`font-family`）。Vitest 浏览器模式里同一个
测试文件共享一个页面，一旦某个用例渲染过 antd-mobile 组件，同文件里其它纯自研组件的截图基准就可能
随机测不准（阶段 3 任务 13b 实测复现）——`Sheet`、`Toast`、`Swiper`、`ImageViewer`、`InfiniteScroll`
的浏览器测试因此各自放进了独立的测试文件（`test/browser/swiper.test.tsx`、
`test/browser/infinite-scroll.test.tsx`、`test/browser/overlays.test.tsx`），没有加进
`test/browser/components.test.tsx` 这个自研组件共享的文件。

**阶段 3 修复轮 Track E 已经收口了这个根因**：`src/styles.css` 现在用 `:root body { font: ...;
color: ... }`（特指性高于 antd 裸 `body` 规则）显式声明 DS 自己的正文排版，取自 `text.standard.14`/
`color.text.primary` token——不管当前页面有没有加载过 antd 的全局样式，最终渲染出的正文排版都收敛
成同一份 token 取值，"混进一个 antd 组件就会让同文件里其它截图跟着抖"这个问题不再成立。**这条约定
（原 `component-standard.md` 规则 11）已经退休**：新的 antd-mobile 封装组件不再强制要求开独立测试
文件，可以按可读性/关注点分离自行决定放哪。上面列出的 3 个既有独立文件（`overlays.test.tsx` 一个
文件里覆盖 `Sheet`/`Toast`/`Dialog`/`Menu`/`ImageViewer` 5 个契约）保留原状（迁移回
`components.test.tsx` 不在 Track E 范围内），`components.test.tsx` 的截图循环现在从
`packages/ui/src/contracts.ts` 派生，仍然靠一份手工登记的"这几个契约的截图在别的文件里"清单
（`test/screenshot-registry.ts`）排除这 3 个文件已经覆盖的契约，避免同一个契约截两次。

## 购物车2026组件补充

ProductImage、EmptyState、GuideBubble作为draft基础组件注册，分别承接商品图片状态、通用空态、引导气泡。Tag新增speech轮廓，Menu最小宽度94。对应Figma与适用边界见各目录rules.md。

基础组件FloatingAction：原色反馈视觉与基础Icon回顶，draft。
