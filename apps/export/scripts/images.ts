// 导出构建用：位图按最长边上限压缩后内联为 data URL（任务简报：默认 750px、JPEG 质量 80，
// 两个值须原样使用）。参考只读的 ~/App/ddds/scripts/vite-plugins/image-compress.ts 重写：
// 那边全部输出 WebP，这里按格式取舍（ruling P1-R13，fix round 1 #3）——真的带透明的图保持 PNG
// （否则转 JPEG 会把透明拍平成一块不透明的实色，是有损的格式转换，不是单纯压缩），不透明的才转
// JPEG q80。不再有硬编码的白色垫色：一张图該用什么格式，只取决于它自己有没有真透明，不取决于
// 猜它大概率叠在什么背景上。
//
// 只拦截 .png/.jpg/.jpeg：SVG 是矢量图标/装饰图（如 @ddmc-ds/biz 的 ai.svg、ProductSummary 的
// spec-avatar-icon.svg），交给 Vite 默认资源管线处理（连同 vite-plugin-singlefile 一起内联），
// 不应该被栅格化压缩成位图。
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import type { Sharp } from 'sharp'
import type { Plugin } from 'vite'

export interface ImageCompressOptions {
  /** 长边上限（像素），默认 750（任务简报固定值） */
  maxEdge?: number
  /** 不透明图转 JPEG 时的质量（0-100），默认 80（任务简报固定值） */
  quality?: number
}

/** 任务简报固定值：默认长边 750px、JPEG 质量 80。export.ts、vite.config.ts 共用同一份默认值，
 * 不在两处各写一份字面量 */
export const DEFAULT_MAX_EDGE = 750
export const DEFAULT_QUALITY = 80

const RASTER_IMAGE_RE = /\.(png|jpe?g)$/i

/**
 * 图片是否带"真实透明"：不是简单看有没有 alpha 通道（很多 PNG 带 alpha 通道但每个像素其实都是
 * 完全不透明的），而是看 alpha 通道的最小值是不是小于 255——只要有一个像素不是完全不透明，
 * 就算真实透明，必须保留 PNG 才不会丢信息。JPEG 格式本身不支持 alpha 通道，`metadata().hasAlpha`
 * 为 false 时（包括本来就是 JPEG 的输入）直接判定不透明，不需要再跑一次 `.stats()`。
 */
async function hasRealTransparency(pipeline: Sharp, hasAlphaChannel: boolean): Promise<boolean> {
  if (!hasAlphaChannel) return false
  const stats = await pipeline.clone().stats()
  const alphaChannel = stats.channels.at(-1)
  return alphaChannel !== undefined && alphaChannel.min < 255
}

/**
 * 压缩单个文件为 data URL：先按最长边上限等比缩放（`fit: 'inside'` + `withoutEnlargement`，
 * 两种格式都適用），再按有没有真实透明选格式——有则 PNG（sharp 默认的调色板/压缩），没有则 JPEG。
 */
export async function compressImage(file: string, maxEdge: number, quality: number): Promise<string> {
  const resized = sharp(readFileSync(file)).resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true })
  const metadata = await resized.clone().metadata()

  if (await hasRealTransparency(resized, metadata.hasAlpha === true)) {
    const buffer = await resized.clone().png({ palette: true, quality, compressionLevel: 9 }).toBuffer()
    return `data:image/png;base64,${buffer.toString('base64')}`
  }

  const buffer = await resized.clone().jpeg({ quality }).toBuffer()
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
