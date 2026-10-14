// 位图素材的体积规则：门禁检查（test/image-assets.test.ts）与压缩命令（scripts/optimize-images.ts，`pnpm images:optimize`）共用这一份。
// 起因（设计负责人 2026-10-14）：页面素材里照片类的图存成了 PNG，首页四张 tab 图每张 2.4–5.7 MB，81 张素材共 28.2 MB；
// 同尺寸换成 JPEG / WebP 后共 2.3 MB，肉眼看不出差别。导出时本来就会重新压缩，原图过大只会拖慢克隆和文档站。
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

export const IMAGE_RULES = {
  /** 单张上限 */
  maxBytes: 500 * 1024,
  /** 不透明的 PNG 超过这个大小就该存成 JPEG：PNG 是无损格式，存照片会大十几倍 */
  maxOpaquePngBytes: 100 * 1024,
  /** 宽度上限：参考机型 390 宽的 3 倍是 1170，再留一点余量 */
  maxWidth: 1200,
  /** 压缩命令用的质量：同尺寸下肉眼看不出差别 */
  jpegQuality: 88,
  webpQuality: 90,
} as const

export const RASTER_PATTERN = /\.(png|jpe?g|webp)$/i

/**
 * 受检查的位图：页面素材与各包源码里的切图。
 * 不查的：截图基准（__screenshots__/）与文档站缩略图（apps/docs/src/thumbnails/）是生成的；历史记录目录不是现行内容。
 */
export function isCheckedImage(rel: string): boolean {
  if (!RASTER_PATTERN.test(rel)) return false
  if (rel.includes('/__screenshots__/') || rel.startsWith('apps/docs/src/thumbnails/')) return false
  return rel.startsWith('content/assets/') || /^(packages|apps)\/[^/]+\/src\//.test(rel)
}

export interface ImageInfo {
  bytes: number
  width: number
  height: number
  format: string
  /** 没有任何透明像素（有透明通道但全是不透明也算） */
  opaque: boolean
}

export async function inspectImage(file: string): Promise<ImageInfo> {
  const buffer = readFileSync(file)
  const image = sharp(buffer)
  const [meta, stats] = await Promise.all([image.metadata(), image.stats()])
  return { bytes: buffer.length, width: meta.width ?? 0, height: meta.height ?? 0, format: meta.format ?? '', opaque: stats.isOpaque }
}

const kb = (bytes: number): string => `${Math.round(bytes / 1024)} KB`

/** 不符合规则的地方，中文说明；符合时返回空数组 */
export function imageViolations(info: ImageInfo): string[] {
  const out: string[] = []
  if (info.bytes > IMAGE_RULES.maxBytes) out.push(`${kb(info.bytes)}，超过单张上限 ${kb(IMAGE_RULES.maxBytes)}`)
  if (info.format === 'png' && info.opaque && info.bytes > IMAGE_RULES.maxOpaquePngBytes) {
    out.push(`没有透明像素的 PNG 有 ${kb(info.bytes)}（超过 ${kb(IMAGE_RULES.maxOpaquePngBytes)} 就该存成 JPEG）`)
  }
  if (info.width > IMAGE_RULES.maxWidth) out.push(`宽 ${info.width}px，超过 ${IMAGE_RULES.maxWidth}px（参考机型 390 宽的 3 倍再留余量）`)
  return out
}

export interface OptimizedImage {
  /** 新文件的扩展名（不含点）：不透明的存 JPEG，有透明的存 WebP */
  ext: 'jpg' | 'webp'
  buffer: Buffer
  /** 压缩后的信息（宽度超限的已经缩过），用来复查是否合规 */
  info: ImageInfo
}

/** 压缩一张图：宽度超限的等比缩到上限，不透明的存 JPEG，有透明的存 WebP */
export async function optimizeImage(file: string, info: ImageInfo): Promise<OptimizedImage> {
  let image = sharp(readFileSync(file))
  if (info.width > IMAGE_RULES.maxWidth) image = image.resize({ width: IMAGE_RULES.maxWidth, withoutEnlargement: true })
  const ext = info.opaque ? 'jpg' : 'webp'
  const buffer = info.opaque
    ? await image.flatten({ background: '#ffffff' }).jpeg({ quality: IMAGE_RULES.jpegQuality, mozjpeg: true }).toBuffer()
    : await image.webp({ quality: IMAGE_RULES.webpQuality, alphaQuality: 100 }).toBuffer()
  const meta = await sharp(buffer).metadata()
  return {
    ext,
    buffer,
    info: { bytes: buffer.length, width: meta.width ?? 0, height: meta.height ?? 0, format: meta.format ?? ext, opaque: info.opaque },
  }
}
