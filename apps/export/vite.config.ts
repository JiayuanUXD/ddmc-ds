// 本地交互预览用（`pnpm --filter @ddmc-ds/export dev`）：默认预览 product-detail，
// 传 `DDMC_PAGE=<id>` 环境变量切换。真正的批量导出走 scripts/export.ts 自己的 vite.build() 调用，
// 不经过这个文件（每一页需要各自不同的 virtual:ddmc-page 内容，这里的单例配置只服务单页预览）。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { ddmcPagePlugin, planPage } from './scripts/page-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const pageId = process.env.DDMC_PAGE ?? 'product-detail'
const plan = planPage(REPO_ROOT, pageId)

export default defineConfig({
  server: {
    fs: { allow: [REPO_ROOT] },
  },
  plugins: [react(), tailwindcss(), ddmcPagePlugin({ repoRoot: REPO_ROOT, plan })],
})
