// 本地交互预览/单页直接构建用（`pnpm --filter @ddmc-ds/export dev|build`）：默认预览
// product-detail，传 `DDMC_PAGE=<id>` 环境变量切换。批量导出全部页面走 scripts/export.ts 自己的
// vite.build() 循环调用，不经过这个文件（每一页需要各自不同的 virtual:ddmc-page 内容，这里的单例
// 配置只服务"当前选中的这一页"）；两边用到的插件组合一致（react、tailwindcss、图片压缩、
// viteSingleFile），`vite build` 单独跑也能直接产出这一页的单文件 HTML。
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { imageCompressPlugin } from './scripts/images.js'
import { ddmcPagePlugin, planPage } from './scripts/page-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const pageId = process.env.DDMC_PAGE ?? 'product-detail'
const plan = planPage(REPO_ROOT, pageId)

export default defineConfig({
  server: {
    fs: { allow: [REPO_ROOT] },
  },
  plugins: [react(), tailwindcss(), ddmcPagePlugin({ repoRoot: REPO_ROOT, plan }), imageCompressPlugin(), viteSingleFile()],
})
