import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ICON_NAMES_FILE, ICON_SVG_DIR, renderNamesFile, scanIconNames } from '../scripts/gen-icon-names.js'

// packages/ui/src/icon/names.ts 是由 `pnpm --filter @ddmc-ds/ui gen:icons`
// （packages/ui/scripts/gen-icon-names.ts）扫描 src/icon/svg/ 生成的，文件顶部也写了"请勿手改"。
// 但没有任何东西阻止它跟 svg/ 目录本身脱节——比如手工新增/删除了一个图标目录、却忘了重新跑生成
// 命令，names.ts 里的 IconName 联合类型就会跟真实的 svg/ 目录不一致（多算或少算图标）。
//
// 这里不直接调用 gen-icon-names.ts 的 main()（那个函数会用 writeFileSync 直接覆盖掉已提交的
// names.ts——测试不应该有"顺手把源文件改掉"这种副作用，尤其是当断言失败时，覆盖后的文件会掩盖
// "曾经不一致"这个事实，下次再跑测试反而变绿）。改用它导出的纯函数（scanIconNames +
// renderNamesFile）重新算出"如果现在重新生成，内容应该是什么"，写到一个临时文件里，再读回来与
// 已提交的 names.ts 逐字节比较——即验证了"新鲜度"，也不触碰仓库里的真实文件。
describe('生成的 icon/names.ts 与 icon/svg/ 目录保持新鲜', () => {
  it('用生成器导出的 scanIconNames + renderNamesFile 重新计算，写入临时文件后与已提交的 names.ts 逐字节一致', () => {
    const freshContent = renderNamesFile(scanIconNames(ICON_SVG_DIR))

    const tmpDir = mkdtempSync(join(tmpdir(), 'ddmc-icon-names-freshness-'))
    try {
      const tmpFile = join(tmpDir, 'names.ts')
      writeFileSync(tmpFile, freshContent, 'utf8')
      const regenerated = readFileSync(tmpFile, 'utf8')
      const committed = readFileSync(ICON_NAMES_FILE, 'utf8')
      expect(regenerated).toBe(committed)
    } finally {
      rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})
