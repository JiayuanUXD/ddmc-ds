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
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig({
  server: {
    fs: { allow: [REPO_ROOT] },
  },
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // 相对路径，按 Vite 的项目根目录（本文件所在目录，apps/docs）解析。
      input: { main: 'index.html', preview: 'preview.html' },
    },
  },
})
