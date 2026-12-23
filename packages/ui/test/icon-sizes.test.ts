import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ICON_SVG_DIR, scanIconNames } from '../scripts/gen-icon-names.js'

// Track E（final-review.md minor「No direct test that every icon has 4 sizes」）：names.ts 的生成器
// （gen-icon-names.ts 的 scanIconNames）只扫描 `src/icon/svg/` 下的目录名，从不检查每个目录里有没有
// 12/16/24/32 四个尺寸的 svg 文件——手工新增一个图标目录时漏放一个尺寸，`IconName` 联合类型依然会
// 正常生成这个名字（目录存在就够了），`RAW_SVGS`/`ALL_SVGS_LAZY`（`import.meta.glob`）也不会报错，
// 只会让结果集悄悄变小一项——这个缺口要到 `<Icon name="缺失那个名字" size={缺失那个尺寸}>` 真的被
// 渲染时才会在运行时暴露（落到 unknown-fallback 分支或渲染出空内容），不会在任何一处编译期/清单生成
// 时被拦下来。这条测试直接读文件系统、按目录名逐一核对四个尺寸文件是否存在，是唯一会因为"某个图标
// 目录缺一个尺寸"而变红的测试。
const REQUIRED_SIZE_FILES = ['12.svg', '16.svg', '24.svg', '32.svg']

describe('图标目录具备规定的尺寸文件（通用四档、抽屉专用 24px）', () => {
  const names = scanIconNames(ICON_SVG_DIR)

  it('ICON_SVG_DIR 下能扫到图标目录（不是这条测试自己配置错了路径）', () => {
    expect(names.length).toBeGreaterThan(0)
  })

  for (const name of names) {
    // 新版抽屉与首页券弹窗专属素材仅提供 24px，不推导未经设计的尺寸。
    const requiredFiles = name === 'Close filled' ? ['16.svg'] : ['Sheet Close', 'Coupon Close'].includes(name) ? ['24.svg'] : name === 'Cart' ? ['11.svg', '12.svg', '14.svg', '16.svg', '24.svg', '32.svg'] : ['Pluses', 'Minuses'].includes(name) ? ['12.svg', '14.svg', '16.svg', '24.svg', '32.svg'] : REQUIRED_SIZE_FILES
    it(`"${name}" 目录恰好包含 ${requiredFiles.join('/')}`, () => {
      const dir = join(ICON_SVG_DIR, name)
      const entries = readdirSync(dir)
        .filter((entry) => statSync(join(dir, entry)).isFile())
        .sort()
      expect(entries, `"${name}" 目录下实际的文件：${entries.join('、') || '（无）'}`).toEqual(requiredFiles)
    })
  }
})
