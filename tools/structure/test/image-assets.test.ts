// 位图体积守卫（设计负责人 2026-10-14）：页面素材与各包源码里的切图都要符合 src/images.ts 的规则——
// 单张不超过 500 KB、没有透明像素的 PNG 不超过 100 KB（再大就该存成 JPEG）、宽不超过 1200px。
// 起因：首页四张 tab 图是存成 PNG 的照片，每张 2.4–5.7 MB；同尺寸换成 JPEG 后每张 0.1–0.2 MB，肉眼看不出差别。
// 不合规的用 `pnpm images:optimize <文件或目录>` 压缩，它会自动改好 content/ 里的引用。
// 扫描范围是现行文件（git 跟踪的加上未被忽略的新文件），所以还没提交的新图也会被检查。
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { imageViolations, inspectImage, isCheckedImage } from '../src/images.js'
import { listFiles, REPO_ROOT } from './current-files.js'

/**
 * 登记在案的例外：路径 → 理由与文件内容的 sha256。文件一改，sha256 对不上，例外就不再生效。
 * 新增例外要写清为什么不能压缩、由谁决定。
 */
const EXCEPTIONS: Record<string, { reason: string; sha256: string }> = {
  'packages/blocks/src/profile-header/assets/product-free-veg.png': {
    reason: '组件切图，按 Figma 导出逐字节保留；是否压缩待设计负责人决定（2026-10-14 只授权压缩页面素材）',
    sha256: 'c60de0ca3a9dc20ba2b14b7fc72ec49e0b49348156e9fd3ace7005b21af2cdd2',
  },
  'packages/blocks/src/profile-header/assets/product-eggs.png': {
    reason: '组件切图，按 Figma 导出逐字节保留；是否压缩待设计负责人决定（2026-10-14 只授权压缩页面素材）',
    sha256: 'b450f622f38dea211d085843086424a7f436ce92876f197f9e972e77f452a52c',
  },
  'packages/blocks/src/profile-header/assets/product-lettuce.png': {
    reason: '组件切图，按 Figma 导出逐字节保留；是否压缩待设计负责人决定（2026-10-14 只授权压缩页面素材）',
    sha256: 'f7998492a595c2f333bff0b3aa443f207ea820458bb099a2fe4579f451aa2ced',
  },
}

const sha256 = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex')

const images = listFiles().filter(isCheckedImage)

// 解码大图在机器忙时可能超过默认的 5 秒
describe('位图体积（规则见 tools/structure/src/images.ts）', { timeout: 30_000 }, () => {
  it('扫描范围里确实有页面素材与组件切图（防止路径写错让守卫空转）', () => {
    expect(images.filter((f) => f.startsWith('content/assets/')).length).toBeGreaterThan(50)
    expect(images.filter((f) => f.startsWith('packages/')).length).toBeGreaterThan(10)
  })

  for (const rel of images) {
    it(rel, async () => {
      const file = join(REPO_ROOT, rel)
      const problems = imageViolations(await inspectImage(file))
      const exception = EXCEPTIONS[rel]
      if (exception && exception.sha256 === sha256(file)) {
        expect(problems.length, `${rel} 已经符合规则，把它从 EXCEPTIONS 里删掉`).toBeGreaterThan(0)
        return
      }
      expect(problems, `${rel} 不符合图片规则：${problems.join('；')}\n用 pnpm images:optimize ${rel} 压缩（会自动改好 content/ 里的引用）`).toEqual([])
    })
  }

  it('登记的例外都还存在，内容没变', () => {
    for (const [rel, { sha256: expected }] of Object.entries(EXCEPTIONS)) {
      const file = join(REPO_ROOT, rel)
      expect(existsSync(file), `例外 ${rel} 已经不存在，从 EXCEPTIONS 里删掉`).toBe(true)
      expect(sha256(file), `例外 ${rel} 的内容变了：重新检查是否还需要例外`).toBe(expected)
    }
  })
})
