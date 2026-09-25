// 文档站构建配置：普通多文件静态站点（不像 apps/export 那样需要 viteSingleFile）。
// `server.fs.allow` 必须包含仓库根目录——文档站用 `import.meta.glob` 读取仓库根目录下的
// `content/`（页面配置、模拟数据、资源）与 `packages/*/src/**/rules.md`/`*.contract.ts`
// （使用规则、契约源码），这些都在 apps/docs 自己的目录之外，dev server 默认只放行项目自身目录。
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
})
