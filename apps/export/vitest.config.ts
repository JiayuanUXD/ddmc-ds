import { defineConfig } from 'vitest/config'

// `test/export.test.ts` 在 node 环境跑：先用真实的 Vite 构建把一个页面导出到临时目录，
// 再用 `playwright` 包的 `chromium`（不是 Vitest 浏览器模式）直接打开导出的 `file://` 文件做断言。
// 构建 + 启动 Chromium 都比普通单测慢，超时时间放宽。
export default defineConfig({
  test: {
    name: 'export',
    environment: 'node',
    include: ['test/**/*.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
})
