// 文档站的 Vitest 配置：只需要浏览器 project（组件都要经过真实 DOM/路由验证），共用
// `@ddmc-ds/ui/vitest-preset` 的 `uiBrowserProject`。`server.fs.allow` 必须包含仓库根目录——
// 文档站的数据模块用 `import.meta.glob` 读取 apps/docs 之外的 content/、packages/*/src/**/rules.md，
// 测试跑的开发服务器默认只放行项目自身目录。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { uiBrowserProject } from '@ddmc-ds/ui/vitest-preset'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))

// 文档站额外用到 marked/react-router（预设的默认列表里没有）：不预先声明会在测试运行中途才发现
// 这两个依赖需要预打包，触发一次重载（"Vite unexpectedly reloaded a test"），偶发导致收尾卡住。
const preset = uiBrowserProject({ setupFiles: ['@ddmc-ds/ui/styles.css'] })

export default defineConfig({
  server: { fs: { allow: [REPO_ROOT] } },
  plugins: [react(), tailwindcss()],
  ...preset,
  optimizeDeps: {
    ...preset.optimizeDeps,
    include: [...preset.optimizeDeps.include, 'marked', 'react-router'],
  },
})
