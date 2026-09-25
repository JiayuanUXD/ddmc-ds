import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { uiBrowserProject, uiVitestPreset } from './vitest-preset.js'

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
        // isUiPackage: true——antd-mobile 是 packages/ui 自己 package.json 里直接声明的依赖，
        // 用裸包名形式让 Vite 从本包自己的 node_modules 解析；其余包（biz/blocks/page/docs）保持
        // 默认（嵌套形式 '@ddmc-ds/ui > antd-mobile'），见 vitest-preset.ts 里的详细注释。
        ...uiBrowserProject({ setupFiles: ['./src/styles.css'], isUiPackage: true }),
      },
    ],
  },
})
