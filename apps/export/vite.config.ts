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
const NODE_SHIM = fileURLToPath(new URL('./scripts/node-shim.js', import.meta.url))
const pageId = process.env.DDMC_PAGE ?? 'product-detail'
const plan = planPage(REPO_ROOT, pageId)

export default defineConfig({
  server: {
    fs: { allow: [REPO_ROOT] },
  },
  resolve: {
    alias: {
      // `@ddmc-ds/page` 主入口按裁决 1 把 loadContent（node:fs/node:path）跟 PageView 一起从
      // src/index.ts 导出；查看器只用 PageView，从不调用 loadContent，但这条 import 仍会出现在
      // 浏览器端模块图里。生产导出（scripts/export.ts）走 Rollup 完整摇树会把这段死代码连同
      // node:fs/node:path 一起删掉，不受影响；`pnpm dev`/`pnpm build` 是这里另一份不摇树的配置，
      // 需要这个空壳别名避免 Vite 对 node 内置模块的"一碰就抛错"占位对象炸穿开发页面（见
      // scripts/node-shim.js 顶部注释；不改 @ddmc-ds/page 本身，本任务范围只在 apps/export）。
      'node:fs': NODE_SHIM,
      'node:path': NODE_SHIM,
    },
  },
  plugins: [react(), tailwindcss(), ddmcPagePlugin({ repoRoot: REPO_ROOT, plan }), imageCompressPlugin(), viteSingleFile()],
})
