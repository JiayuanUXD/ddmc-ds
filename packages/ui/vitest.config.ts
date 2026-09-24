import { playwright } from '@vitest/browser-playwright'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/**/*.test.{ts,tsx}'],
          exclude: ['test/browser/**'],
        },
      },
      {
        plugins: [react(), tailwindcss()],
        // 避免首次运行时 Vite 依赖预打包中途发现新依赖触发 reload（vitest 会提示 "may cause tests
        // to fail, lead to flaky behaviour"）；这里的包都是浏览器测试必然会用到的
        optimizeDeps: { include: ['react', 'react-dom', 'react/jsx-dev-runtime', 'zod'] },
        test: {
          name: 'browser',
          include: ['test/browser/**/*.test.tsx'],
          setupFiles: ['./src/styles.css'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
