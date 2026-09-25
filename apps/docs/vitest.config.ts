// 文档站的 Vitest 配置：两个 project。
// - "unit"（node）：跑真实 `vite build`（fix round 1 item 2 的「构建产物 CSS」检查），不碰浏览器。
// - "browser"：复用 `@ddmc-ds/ui/vitest-preset` 的 `uiBrowserProject`，setupFiles 加载文档站自己的
//   `docs.css`（不是 `@ddmc-ds/ui/styles.css`）——fix round 1 之前这里直接用 ui 的样式表，测试完全
//   绕开了 docs.css 自己的 `@source` 配置，`docs.css` 的 `@source` 路径写错也测不出来。
// `server.fs.allow` 必须包含仓库根目录——文档站的数据模块用 `import.meta.glob` 读取 apps/docs 之外的
// content/、packages/*/src/**/rules.md，测试跑的开发服务器默认只放行项目自身目录。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { uiBrowserProject } from '@ddmc-ds/ui/vitest-preset'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))

// 文档站额外用到 marked/react-router（预设的默认列表里没有）：不预先声明会在测试运行中途才发现
// 这两个依赖需要预打包，触发一次重载（"Vite unexpectedly reloaded a test"），偶发导致收尾卡住。
const preset = uiBrowserProject({ setupFiles: ['./src/docs.css'] })

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/**/*.test.ts'],
          exclude: ['test/browser/**'],
        },
      },
      {
        server: { fs: { allow: [REPO_ROOT] } },
        plugins: [react(), tailwindcss()],
        ...preset,
        optimizeDeps: {
          ...preset.optimizeDeps,
          include: [...preset.optimizeDeps.include, 'marked', 'react-router'],
        },
      },
    ],
  },
})
