// 图片压缩的格式选择（fix round 1 #3，ruling P1-R13）：不再无条件把每张位图拍平成白色矩阵后转
// JPEG；而是先看图片是否真的有透明像素（哪怕带 alpha 通道，只要每个像素的 alpha 都是 255，
// 也算"没有真实透明"）——真的透明就保留 PNG（同样按最长边压缩到 ≤750px），否则才转 JPEG q80。
// 用 sharp 现场生成三张最小的合成测试图，不依赖仓库里现有素材（那些以后可能会换）。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { compressImage } from '../scripts/images.js'

const MIME_JPEG = 'data:image/jpeg;base64,'
const MIME_PNG = 'data:image/png;base64,'

function dataUrlToBuffer(dataUrl: string, prefix: string): Buffer {
  expect(dataUrl.startsWith(prefix)).toBe(true)
  return Buffer.from(dataUrl.slice(prefix.length), 'base64')
}

describe('compressImage：按是否有真实透明选择 PNG/JPEG', () => {
  let dir: string

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ddmc-image-test-'))
  })

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('不透明的 PNG（带 alpha 通道，但全部像素 alpha=255）转成 JPEG', async () => {
    const file = join(dir, 'opaque.png')
    await sharp({ create: { width: 10, height: 10, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 1 } } }).png().toFile(file)
    const dataUrl = await compressImage(file, 750, 80)
    expect(dataUrl.startsWith(MIME_JPEG)).toBe(true)
  })

  it('不带 alpha 通道的 PNG（纯 RGB）转成 JPEG', async () => {
    const file = join(dir, 'rgb.png')
    await sharp({ create: { width: 10, height: 10, channels: 3, background: { r: 0, g: 0, b: 255 } } }).png().toFile(file)
    const dataUrl = await compressImage(file, 750, 80)
    expect(dataUrl.startsWith(MIME_JPEG)).toBe(true)
  })

  it('带真实透明的 PNG（部分像素 alpha<255）保持 PNG，透明度不丢失', async () => {
    const file = join(dir, 'transparent.png')
    await sharp({ create: { width: 10, height: 10, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 0.5 } } }).png().toFile(file)
    const dataUrl = await compressImage(file, 750, 80)
    const buffer = dataUrlToBuffer(dataUrl, MIME_PNG)
    const meta = await sharp(buffer).metadata()
    expect(meta.format).toBe('png')
    expect(meta.hasAlpha).toBe(true)
    const stats = await sharp(buffer).stats()
    expect(stats.channels.at(-1)!.min).toBeLessThan(255)
  })

  it('已经是 JPEG 的输入始终保持 JPEG（JPEG 格式本身不支持透明）', async () => {
    const file = join(dir, 'photo.jpg')
    await sharp({ create: { width: 10, height: 10, channels: 3, background: { r: 0, g: 255, b: 0 } } }).jpeg().toFile(file)
    const dataUrl = await compressImage(file, 750, 80)
    expect(dataUrl.startsWith(MIME_JPEG)).toBe(true)
  })

  it('无论保留 PNG 还是转 JPEG，长边都被压缩到不超过上限', async () => {
    const file = join(dir, 'large-transparent.png')
    await sharp({ create: { width: 2000, height: 500, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.2 } } }).png().toFile(file)
    const dataUrl = await compressImage(file, 750, 80)
    const buffer = dataUrlToBuffer(dataUrl, MIME_PNG)
    const meta = await sharp(buffer).metadata()
    expect(meta.width).toBeLessThanOrEqual(750)
    expect(meta.height).toBeLessThanOrEqual(750)
  })
})
