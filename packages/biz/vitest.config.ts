import { playwright } from '@vitest/browser-playwright'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { uiVitestPreset } from '@ddmc-ds/ui/vitest-preset'

export default defineConfig({
  test: {
    projects: [
      {
        ...uiVitestPreset,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/**/*.test.{ts,tsx}'],
          exclude: ['test/browser/**'],
          ...uiVitestPreset.test,
        },
      },
      {
        plugins: [react(), tailwindcss()],
        // 避免首次运行时 Vite 依赖预打包中途发现新依赖触发 reload（vitest 会提示 "may cause tests
        // to fail, lead to flaky behaviour"）；这里的包都是浏览器测试必然会用到的。
        // antd-mobile 必须预打包（而不是等 Vite 运行中发现），否则它内部引用的 react 会被单独
        // 打成另一份 chunk，和应用自己这份 react 实例不是同一个单例，导致 antd-mobile 组件内部
        // 调用 useContext/useState 等 hook 报 "Invalid hook call" / "Cannot read properties of
        // null (reading 'useContext')"（两份 react 各自的 dispatcher 对不上）。
        optimizeDeps: {
          include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime', 'zod', 'antd-mobile', 'antd-mobile/es/locales/zh-CN.js'],
        },
        test: {
          name: 'browser',
          include: ['test/browser/**/*.test.tsx'],
          setupFiles: ['@ddmc-ds/ui/styles.css'],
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
