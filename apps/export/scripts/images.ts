// 导出构建用：位图按最长边上限压缩后内联为 JPEG data URL（任务简报：默认 750px、质量 80，
// 两个值须原样使用）。参考只读的 ~/App/ddds/scripts/vite-plugins/image-compress.ts 重写：
// 那边输出 WebP，这里按本任务的要求固定输出 JPEG。
//
// 只拦截 .png/.jpg/.jpeg：SVG 是矢量图标/装饰图（如 @ddmc-ds/biz 的 ai.svg、ProductSummary 的
// spec-avatar-icon.svg），交给 Vite 默认资源管线处理（连同 vite-plugin-singlefile 一起内联），
// 不应该被栅格化压缩成 JPEG。
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import type { Plugin } from 'vite'

export interface ImageCompressOptions {
  /** 长边上限（像素），默认 750（任务简报固定值） */
  maxEdge?: number
  /** JPEG 质量（0-100），默认 80（任务简报固定值） */
  quality?: number
}

/** 任务简报固定值：默认长边 750px、JPEG 质量 80。export.ts、vite.config.ts 共用同一份默认值，
 * 不在两处各写一份字面量 */
export const DEFAULT_MAX_EDGE = 750
export const DEFAULT_QUALITY = 80

const RASTER_IMAGE_RE = /\.(png|jpe?g)$/i

/**
 * 压缩单个文件为 JPEG data URL。`fit: 'inside'` 让宽高都不超过 maxEdge（等比缩放），
 * `withoutEnlargement` 避免把本来就小的图片放大。JPEG 不支持透明通道，压缩前先按白色
 * （卡片背景色 color.bg.card 的字面值——sharp 在 node 侧运行，拿不到 CSS 变量，登记为下方局部
 * 常量并注释来源）拍平，避免带透明通道的 PNG（如 ProductSummary 的 sincerity-card.png）转出来
 * 出现意料之外的黑底。
 */
const FLATTEN_BACKGROUND = '#ffffff' // 与设计变量 color.bg.card 的取值一致（packages/tokens/src/semantic/color.json）

export async function compressImage(file: string, maxEdge: number, quality: number): Promise<string> {
  const buffer = await sharp(readFileSync(file))
    .resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: FLATTEN_BACKGROUND })
    .jpeg({ quality })
    .toBuffer()
  return `data:image/jpeg;base64,${buffer.toString('base64')}`
}

export function imageCompressPlugin(opts: ImageCompressOptions = {}): Plugin {
  const maxEdge = opts.maxEdge ?? DEFAULT_MAX_EDGE
  const quality = opts.quality ?? DEFAULT_QUALITY
  return {
    name: 'ddmc-image-compress',
    enforce: 'pre',
    async load(id) {
      if (id.includes('?')) return null // ?raw、?url 等导入保持原样
      if (!RASTER_IMAGE_RE.test(id)) return null
      const dataUrl = await compressImage(id, maxEdge, quality)
      return `export default ${JSON.stringify(dataUrl)}`
    },
  }
}
