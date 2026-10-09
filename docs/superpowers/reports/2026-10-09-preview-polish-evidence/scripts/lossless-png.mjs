// 把截图放进证据目录：playwright 写出来的 PNG 原样复制（不重新编码——之前用 sharp 的 png({ effort }) 重压缩，effort 会打开调色板量化与抖动，
// 图被压成 256 色，评审 Minor 1），复制后核对：不是调色板 PNG、逐像素与原图相同。
// 用法：node lossless-png.mjs <原图> <输出>
import { copyFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const sharp = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))('sharp')
const [source, target] = process.argv.slice(2)
copyFileSync(source, target)
const raw = (file) => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const [a, b] = await Promise.all([raw(source), raw(target)])
if (a.info.width !== b.info.width || a.info.height !== b.info.height || !a.data.equals(b.data)) throw new Error(`${target} 与原图逐像素不同`)
const meta = await sharp(target).metadata()
if (meta.isPalette) throw new Error(`${target} 是调色板 PNG`)
console.log(`${target}\t${b.info.width}×${b.info.height}\t${meta.channels} 通道 ${meta.bitsPerSample} 位、不是调色板\t逐像素与原图相同`)
