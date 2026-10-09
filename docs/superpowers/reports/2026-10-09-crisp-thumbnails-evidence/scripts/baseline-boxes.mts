// 改动前的缩略图实测（只能在改动前的提交 a699c45 上跑：用的是当时的 apps/docs/scripts/thumbnails-plugin.ts，改动后这个文件已删除）：
// 每个契约的截图基准图、原图尺寸、组件内容包围盒、是不是整屏、文件字节，以及合计字节。
// 用法（在 a699c45 的检出里，apps/docs 目录下）：pnpm exec tsx <本文件>
import { statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const { resolveThumbnailPaths, resolveThumbnailBoxes } = await import(join(REPO_ROOT, 'apps/docs/scripts/thumbnails-plugin.ts'))
const paths: Record<string, string> = await resolveThumbnailPaths(REPO_ROOT)
const boxes = await resolveThumbnailBoxes(REPO_ROOT, paths)
let total = 0
for (const [name, rel] of Object.entries(paths)) {
  const b = boxes[name]
  const size = statSync(join(REPO_ROOT, rel)).size
  total += size
  console.log(name, rel.split('/').at(-1), `${b.imageWidth}x${b.imageHeight}`, `${b.x},${b.y} ${b.width}x${b.height}`, b.fillsScreen ? 'FULL' : '', size)
}
console.log('count', Object.keys(paths).length, 'unique', new Set(Object.values(paths)).size, 'bytes', total)
