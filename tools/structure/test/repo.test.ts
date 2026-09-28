// 仓库级结构测试（final-fix E1）：跑在根目录 `pnpm test` 里（tools/structure 是独立工作区包，有自己
// 的 test 脚本，pnpm -r run test 会自动跑到）。用 test/checkers.test.ts 里验证过的检查函数，
// 对真实仓库内容做三件事：
//   (a) 每个契约目录（ui/biz 组件、blocks 楼层与骨架）文件集齐全；
//   (b) packages/*/src、apps/*/src 里的 @ddmc-ds/* import，以及每个 package.json 的 dependencies，
//       都符合依赖方向 tokens ← ui ← biz ← blocks ← page ← apps；antd-mobile 只出现在 packages/ui；
//   (c) 组件/楼层/骨架契约名（ui + biz + blocks，含 blocks 里的骨架）全局唯一。
//
// 已知的、经过评审接受的例外——不是"文件集不完整"，而是同一个契约刻意合并了两个概念，写在这里
// 供以后维护者查阅：
//   - `packages/ui/src/pressable/`：`Pressable.tsx` 同时导出 `OptionalPressable`
//     （onPress 缺席时降级为不可交互元素的变体），两者共用同一份契约、示例与 rules.md，
//     OptionalPressable 没有独立的 Figma 节点和视觉变体，不单独建组件目录
//     （见 .superpowers/sdd/2026-09-25-phase1-pdp-slice/phase1-decisions-zh-v2.md 的
//     P1-R 决定表）。findContractDirs 只按"目录是否有 <目录名>.contract.ts"判定，
//     不要求"每个导出都对应一个契约"，因此这里不需要在检查逻辑里加特殊分支，只是记录一下
//     为什么 pressable/ 目录只有一份契约文件却对应两个导出的组件。
import { readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { contracts as blockContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import { checkAntdMobileOnlyInUi, checkImportDirection, checkPackageJsonDirection } from '../src/dependency.js'
import { checkFileSet, checkNoContractImportInComponent, findContractDirs } from '../src/file-set.js'
import { checkUniqueNames } from '../src/unique-names.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('(a) 契约目录文件集齐全（架构方案 §5.2）', () => {
  const componentDirs = [...findContractDirs(join(REPO_ROOT, 'packages/ui/src')), ...findContractDirs(join(REPO_ROOT, 'packages/biz/src'))]
  const blockDirs = findContractDirs(join(REPO_ROOT, 'packages/blocks/src'))

  it('至少发现了预期数量级的目录（防止 findContractDirs 因为路径写错而静默返回空数组、把这组测试测成"永远通过"）', () => {
    expect(componentDirs.length).toBeGreaterThanOrEqual(12 + 4) // 12 个 ui 组件 + 4 个 biz 组件（阶段 1 现状的下限）
    expect(blockDirs.length).toBeGreaterThanOrEqual(8 + 2) // 8 个楼层 + 2 个骨架
  })

  for (const dir of componentDirs) {
    it(`组件目录 ${relative(REPO_ROOT, dir)} 六个文件齐全（Track F：新增 <kebab>.meta.ts）`, () => {
      expect(checkFileSet(dir, 'component')).toEqual([])
    })
  }

  for (const dir of blockDirs) {
    it(`楼层/骨架目录 ${relative(REPO_ROOT, dir)} 四个文件齐全`, () => {
      expect(checkFileSet(dir, 'block')).toEqual([])
    })
  }

  // Track F（final-review.md I3）：componentMarkers 需要的 name/version 应该从 <kebab>.meta.ts
  // 拿，<Name>.tsx 不应该为此 import 同目录的完整契约（zod props/variants/states/callbacks 的
  // 中文名与说明、jsonSchema）——那部分只有文档站/清单工具需要，不该被渲染路径的运行时 bundle
  // 连带打包。block（楼层/骨架）的 index.tsx 不受这条约束，见 checkNoContractImportInComponent。
  for (const dir of componentDirs) {
    it(`组件目录 ${relative(REPO_ROOT, dir)} 的组件实现不 import 完整契约`, () => {
      expect(checkNoContractImportInComponent(dir, 'component')).toEqual([])
    })
  }
})

describe('(b) 依赖方向单向、antd-mobile 只在 ui（架构方案 §3.2）', () => {
  const PACKAGE_ROOT_RE = new RegExp(`(?:packages|apps)\\${sep}([a-z0-9-]+)\\${sep}src\\${sep}`)

  function ownerOf(filePath: string): string | null {
    const m = PACKAGE_ROOT_RE.exec(filePath)
    return m ? m[1]! : null
  }

  const sourceFiles = globSync(['packages/*/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'], { cwd: REPO_ROOT, absolute: true })

  it('至少扫到了预期数量级的源文件（防止 glob 模式写错导致这组测试形同虚设）', () => {
    expect(sourceFiles.length).toBeGreaterThan(50)
  })

  for (const file of sourceFiles) {
    const owner = ownerOf(file)
    if (!owner) continue
    const rel = relative(REPO_ROOT, file)
    it(`${rel}：@ddmc-ds/* import 方向正确`, () => {
      const source = readFileSync(file, 'utf8')
      expect(checkImportDirection(rel, source, owner)).toEqual([])
    })
    it(`${rel}：antd-mobile 只能在 packages/ui 出现`, () => {
      const source = readFileSync(file, 'utf8')
      expect(checkAntdMobileOnlyInUi(rel, source, owner)).toEqual([])
    })
  }

  const packageJsonFiles = globSync(['packages/*/package.json', 'apps/*/package.json'], { cwd: REPO_ROOT, absolute: true })
  for (const file of packageJsonFiles) {
    const owner = dirname(file).split(sep).pop()!
    const rel = relative(REPO_ROOT, file)
    it(`${rel}：dependencies 方向正确`, () => {
      const content = readFileSync(file, 'utf8')
      expect(checkPackageJsonDirection(rel, content, owner)).toEqual([])
    })
  }
})

describe('(c) 契约名全局唯一（ui + biz + blocks，含骨架）', () => {
  it('没有重复的契约名', () => {
    const named = [
      ...uiContracts.map((c) => ({ name: c.name, source: 'ui' })),
      ...bizContracts.map((c) => ({ name: c.name, source: 'biz' })),
      ...blockContracts.map((c) => ({ name: c.name, source: 'blocks' })),
    ]
    expect(checkUniqueNames(named)).toEqual([])
  })

  it('至少收集到了预期数量级的契约（防止某个包的 contracts 数组为空导致这条测试形同虚设）', () => {
    expect(uiContracts.length + bizContracts.length + blockContracts.length).toBeGreaterThanOrEqual(12 + 4 + 10)
  })
})
