// 单元测试：用夹具（临时目录 / 拼字符串）单独验证每个检查函数本身，不依赖真实仓库内容——
// 真实仓库当前是否干净由 test/repo.test.ts 覆盖。这里的重点是证明"检查函数在遇到违规时真的会报"。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  checkAntdMobileOnlyInUi,
  checkImportDirection,
  checkPackageJsonDirection,
  extractDdmcImports,
} from '../src/dependency.js'
import { checkFileSet, checkNoContractImportInComponent, findContractDirs, pascalCase } from '../src/file-set.js'
import { checkUniqueNames } from '../src/unique-names.js'

const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('pascalCase', () => {
  it('kebab-case 转 PascalCase', () => {
    expect(pascalCase('button')).toBe('Button')
    expect(pascalCase('add-to-cart-bar')).toBe('AddToCartBar')
    expect(pascalCase('nav-bar')).toBe('NavBar')
  })
})

describe('findContractDirs', () => {
  it('只收直接含 <目录名>.contract.ts 的目录，含嵌套的骨架子目录，跳过没有契约文件的容器目录/资源目录', () => {
    const root = mkTmp('structure-fixture-')
    // 组件目录：有契约文件
    mkdirSync(join(root, 'button'), { recursive: true })
    writeFileSync(join(root, 'button', 'button.contract.ts'), '')
    // 资源目录：没有契约文件，即使名字看起来像组件也不算
    mkdirSync(join(root, 'assets'), { recursive: true })
    writeFileSync(join(root, 'assets', 'logo.svg'), '')
    // 容器目录 + 两个嵌套的骨架目录（模拟 blocks/templates/{secondary,sheet}）
    mkdirSync(join(root, 'templates', 'secondary'), { recursive: true })
    writeFileSync(join(root, 'templates', 'secondary', 'secondary.contract.ts'), '')
    mkdirSync(join(root, 'templates', 'sheet'), { recursive: true })
    writeFileSync(join(root, 'templates', 'sheet', 'sheet.contract.ts'), '')

    const dirs = findContractDirs(root).map((d) => d.slice(root.length + 1))
    expect(dirs.sort()).toEqual(['button', join('templates', 'secondary'), join('templates', 'sheet')].sort())
  })

  it('root 不存在时返回空数组，不抛错', () => {
    expect(findContractDirs(join(tmpdir(), '不存在的目录-structure-test'))).toEqual([])
  })
})

describe('checkFileSet', () => {
  function makeDir(name: string, files: string[]): string {
    const root = mkTmp('structure-fileset-')
    const dir = join(root, name)
    mkdirSync(dir, { recursive: true })
    for (const f of files) writeFileSync(join(dir, f), '')
    return dir
  }

  it('component 类型：六个文件齐全时没有违规（Track F：新增 <kebab>.meta.ts）', () => {
    const dir = makeDir('button', ['Button.tsx', 'button.contract.ts', 'button.meta.ts', 'button.demos.tsx', 'rules.md', 'index.ts'])
    expect(checkFileSet(dir, 'component')).toEqual([])
  })

  it('component 类型：缺 rules.md 时报出这一个文件（RED：故意漏掉 rules.md）', () => {
    const dir = makeDir('button', ['Button.tsx', 'button.contract.ts', 'button.meta.ts', 'button.demos.tsx', 'index.ts'])
    const violations = checkFileSet(dir, 'component')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('rules.md')
  })

  it('component 类型：缺 <kebab>.meta.ts 时报出这一个文件（Track F，RED：故意漏掉 button.meta.ts）', () => {
    const dir = makeDir('button', ['Button.tsx', 'button.contract.ts', 'button.demos.tsx', 'rules.md', 'index.ts'])
    const violations = checkFileSet(dir, 'component')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('button.meta.ts')
  })

  it('component 类型：一次缺多个文件时逐条报出', () => {
    const dir = makeDir('button', ['button.contract.ts'])
    const violations = checkFileSet(dir, 'component')
    expect(violations.map((v) => v.message).sort()).toEqual(
      ['缺少文件 Button.tsx', '缺少文件 button.demos.tsx', '缺少文件 button.meta.ts', '缺少文件 index.ts', '缺少文件 rules.md'].sort(),
    )
  })

  it('block 类型：四个文件齐全时没有违规', () => {
    const dir = makeDir('promo-bar', ['promo-bar.contract.ts', 'index.tsx', 'promo-bar.demos.tsx', 'rules.md'])
    expect(checkFileSet(dir, 'block')).toEqual([])
  })

  it('block 类型：缺 index.tsx 时报出（RED：故意漏掉 index.tsx；注意楼层用 .tsx 不是 .ts）', () => {
    const dir = makeDir('promo-bar', ['promo-bar.contract.ts', 'promo-bar.demos.tsx', 'rules.md'])
    const violations = checkFileSet(dir, 'block')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('index.tsx')
  })

  it('允许额外文件（assets/、*.css 等）：不要求"只能有这些文件"', () => {
    const dir = makeDir('sheet', ['Sheet.tsx', 'sheet.contract.ts', 'sheet.meta.ts', 'sheet.demos.tsx', 'rules.md', 'index.ts', 'sheet.css'])
    mkdirSync(join(dir, 'assets'))
    expect(checkFileSet(dir, 'component')).toEqual([])
  })
})

describe('checkNoContractImportInComponent', () => {
  function makeComponentDir(kebab: string, pascal: string, tsxSource: string): string {
    const root = mkTmp('structure-meta-import-')
    const dir = join(root, kebab)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `${pascal}.tsx`), tsxSource)
    return dir
  }

  it('component 类型：<Name>.tsx 只 import *.meta.js——没有违规', () => {
    const dir = makeComponentDir('button', 'Button', "import { buttonMeta } from './button.meta.js'\nconst m = buttonMeta\n")
    expect(checkNoContractImportInComponent(dir, 'component')).toEqual([])
  })

  it('component 类型：<Name>.tsx import 了同目录的 *.contract.js——报违规（Track F，RED：完整契约不该被组件实现 import）', () => {
    const dir = makeComponentDir('button', 'Button', "import { buttonContract } from './button.contract.js'\nconst m = buttonContract\n")
    const violations = checkNoContractImportInComponent(dir, 'component')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('button.contract.ts')
    expect(violations[0]!.message).toContain('button.meta.ts')
  })

  it('block 类型：不受这条约束（骨架/楼层的 index.tsx 需要完整契约）', () => {
    const dir = makeComponentDir('promo-bar', 'PromoBar', "import { promoBarDef } from './promo-bar.contract.js'\n")
    expect(checkNoContractImportInComponent(dir, 'block')).toEqual([])
  })

  it('<Name>.tsx 不存在时不报错（避免与 checkFileSet 的“缺文件”检查重复报同一个问题）', () => {
    const root = mkTmp('structure-meta-import-missing-')
    const dir = join(root, 'button')
    mkdirSync(dir, { recursive: true })
    expect(checkNoContractImportInComponent(dir, 'component')).toEqual([])
  })
})

describe('extractDdmcImports', () => {
  it('识别静态 from、动态 import()，忽略非 @ddmc-ds 的说明符与子路径重复', () => {
    const source = `
      import { Button } from '@ddmc-ds/ui'
      import type { Contract } from '@ddmc-ds/ui/contracts'
      import { z } from 'zod'
      const lazy = () => import('@ddmc-ds/blocks')
      export { Price } from '@ddmc-ds/biz'
    `
    expect(extractDdmcImports(source).sort()).toEqual(['@ddmc-ds/biz', '@ddmc-ds/blocks', '@ddmc-ds/ui', '@ddmc-ds/ui/contracts'].sort())
  })

  it('没有 @ddmc-ds 引用时返回空数组', () => {
    expect(extractDdmcImports("import { z } from 'zod'")).toEqual([])
  })
})

describe('checkImportDirection', () => {
  it('依赖更低层级：ui import tokens——放行', () => {
    expect(checkImportDirection('x.ts', "import { vars } from '@ddmc-ds/tokens'", 'ui')).toEqual([])
  })

  it('依赖更高层级：ui import biz——报违规（RED：架构方案 §3.2 禁止反向依赖）', () => {
    const violations = checkImportDirection('packages/ui/src/x.ts', "import { Price } from '@ddmc-ds/biz'", 'ui')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('@ddmc-ds/ui')
    expect(violations[0]!.message).toContain('@ddmc-ds/biz')
  })

  it('依赖同层：biz import biz 自己（子模块间引用）——放行', () => {
    expect(checkImportDirection('x.ts', "import { x } from '@ddmc-ds/biz/contracts'", 'biz')).toEqual([])
  })

  it('fromPackage 不在层级表里（apps）：不受限', () => {
    expect(checkImportDirection('x.ts', "import { PageView } from '@ddmc-ds/page'", 'docs')).toEqual([])
  })
})

describe('checkPackageJsonDirection', () => {
  it('dependencies 只含更低层级——放行', () => {
    const pkg = JSON.stringify({ name: '@ddmc-ds/blocks', dependencies: { '@ddmc-ds/ui': 'workspace:*', '@ddmc-ds/biz': 'workspace:*' } })
    expect(checkPackageJsonDirection('blocks/package.json', pkg, 'blocks')).toEqual([])
  })

  it('dependencies 含更高层级——报违规（RED：故意让 ui 依赖 blocks）', () => {
    const pkg = JSON.stringify({ name: '@ddmc-ds/ui', dependencies: { '@ddmc-ds/blocks': 'workspace:*' } })
    const violations = checkPackageJsonDirection('ui/package.json', pkg, 'ui')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('@ddmc-ds/blocks')
  })

  it('没有 dependencies 字段时不报错', () => {
    expect(checkPackageJsonDirection('x/package.json', JSON.stringify({ name: '@ddmc-ds/tokens' }), 'tokens')).toEqual([])
  })
})

describe('checkAntdMobileOnlyInUi', () => {
  it('ui 里出现 antd-mobile——放行', () => {
    expect(checkAntdMobileOnlyInUi('packages/ui/src/sheet/Sheet.tsx', "import { Popup } from 'antd-mobile'", 'ui')).toEqual([])
  })

  it('biz 里出现 antd-mobile——报违规（RED：架构方案 §3.2/§5.3 只有 ui 能用 antd-mobile）', () => {
    const violations = checkAntdMobileOnlyInUi('packages/biz/src/x.tsx', "import { Popup } from 'antd-mobile'", 'biz')
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('antd-mobile')
  })

  it('biz 里没有 antd-mobile 时不报错', () => {
    expect(checkAntdMobileOnlyInUi('packages/biz/src/x.tsx', "import { Button } from '@ddmc-ds/ui'", 'biz')).toEqual([])
  })

  it('识别 antd-mobile 子路径与动态 import', () => {
    expect(checkAntdMobileOnlyInUi('x.tsx', "import zhCN from 'antd-mobile/es/locales/zh-CN.js'", 'biz')).toHaveLength(1)
    expect(checkAntdMobileOnlyInUi('x.tsx', "const p = () => import('antd-mobile')", 'blocks')).toHaveLength(1)
  })
})

describe('checkUniqueNames', () => {
  it('全部不重复——没有违规', () => {
    expect(checkUniqueNames([{ name: 'Button', source: 'ui' }, { name: 'Price', source: 'biz' }, { name: 'ProductGallery', source: 'blocks' }])).toEqual([])
  })

  it('同名出现在两个来源——报违规并点名两个来源（RED：故意让 blocks 和 ui 都叫 Sheet）', () => {
    const violations = checkUniqueNames([
      { name: 'Sheet', source: 'ui' },
      { name: 'Sheet', source: 'blocks' },
      { name: 'Button', source: 'ui' },
    ])
    expect(violations).toHaveLength(1)
    expect(violations[0]!.message).toContain('ui')
    expect(violations[0]!.message).toContain('blocks')
  })
})
