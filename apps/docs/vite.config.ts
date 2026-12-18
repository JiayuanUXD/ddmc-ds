// 文档站构建配置：普通多文件静态站点（不像 apps/export 那样需要 viteSingleFile）。
// `server.fs.allow` 必须包含仓库根目录——文档站用 `import.meta.glob` 读取仓库根目录下的
// `content/`（页面配置、模拟数据、资源）、`governance/`（普查覆盖率、治理决定）与
// `packages/*/src/**/rules.md`/`*.contract.ts`（使用规则、契约源码）、`dist-manifest/`（组件/楼层
// 清单），这些都在 apps/docs 自己的目录之外，dev server 默认只放行项目自身目录。
//
// 两个构建入口（阶段 2 任务 7 需求 5）：`index.html`（文档站外壳，`main.tsx`）与 `preview.html`
// （组件/页面预览 iframe 的独立入口，`main-preview.tsx`）——分开构建后二者是完全独立的产物，
// 外壳的入口 chunk 不会因为预览用到 antd-mobile/组件实现而变大；见 src/preview/PreviewComponent.tsx
// 顶部注释说明为什么预览不再是外壳 SPA 内部用 `React.lazy` 的子路由。`vite build` 默认只处理
// `index.html`，要产出 `preview.html` 必须显式声明两个入口。
//
// 托管注意事项（阶段 2 任务 7 修复轮 1，minor 3.3）：`PreviewComponent`/`PreviewPage` 靠
// `preview.html?kind=component&name=&demo=` 这类查询字符串挑选要渲染什么（见 src/preview/
// PreviewComponent.tsx），不是路径参数。生产环境静态托管这份 `dist/` 时，必须原样保留请求的
// 查询字符串——常见的"清爽 URL"重写（如 `serve -s`/`serve --single` 那种把任意路径都重写到
// `index.html` 再丢弃或不透传 query 的规则）会导致预览 iframe 打开后拿不到 kind/name/demo，
// 渲染不出内容。用 `vite preview`（或任何按原样转发 query string 的静态文件服务器）验证/托管，
// 不要用会丢查询串的"单页应用重写"方案。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { docsDataPlugins } from './scripts/docs-plugins.js'
import { collectDocsIconNames, docsIconSubsetPlugin } from './scripts/icon-subset.js'
import { SHIKI_OPTIMIZE_DEPS } from './scripts/optimize-deps.js'
import { thirdPartyNoticesPlugin } from './scripts/third-party-notices.js'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))

// 阶段 3 任务 4 需求 5（文档站图标包）：文档站（含全部组件/楼层示例预览，也含 Icon 自己的示例预览）只打包整站实际
// 用到的图标（见 scripts/icon-subset.ts 顶部注释）。只有 Icon 组件页外壳里的「全部图标」图库
// （src/pages/components/IconGallery.tsx）在渲染前通过 @ddmc-ds/ui/icon-registry 单独按需加载全部图标，不受这个
// 子集限制；预览 iframe（preview.html）不注册全量图标，预览入口不能有按需加载（见 src/main-preview.tsx 与
// test/preview-entry.test.ts）。docsIconSubsetPlugin 只替换 packages/ui/src/icon/raw-svgs.ts 这一个文件，与
// apps/export 的图标子集插件（服务导出构建）互不影响。
const docsIconNames = collectDocsIconNames(REPO_ROOT)

export default defineConfig({
  server: {
    // 端口固定为 5173，被占用时直接报错，不悄悄换成 5174、5175……
    port: 5173,
    strictPort: true,
    // v0 沙箱预览域名形如 sb-xxxx.vercel.run，每次不同，按后缀放行
    allowedHosts: ['.vercel.run'],
    fs: { allow: [REPO_ROOT] },
  },
  // 语法高亮的 Shiki 只在按需 chunk 里引入，开发服务器的依赖扫描看不到，预先声明（见 scripts/optimize-deps.ts；只作用于开发服务器，不影响构建）
  optimizeDeps: { include: SHIKI_OPTIMIZE_DEPS },
  // thirdPartyNoticesPlugin：构建时生成第三方许可声明（third-party-notices.txt）放进产物根目录，页脚有链接（scripts/third-party-notices.ts 顶部说明了怎么算出哪些包进了产物）
  plugins: [react(), tailwindcss(), docsIconSubsetPlugin({ iconNames: docsIconNames }), ...docsDataPlugins(), thirdPartyNoticesPlugin()],
  build: {
    rollupOptions: {
      // 相对路径，按 Vite 的项目根目录（本文件所在目录，apps/docs）解析。
      input: { main: 'index.html', preview: 'preview.html' },
    },
  },
})
