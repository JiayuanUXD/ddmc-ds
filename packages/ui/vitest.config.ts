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
        ...uiBrowserProject({ setupFiles: ['./src/styles.css'] }),
      },
    ],
  },
})
