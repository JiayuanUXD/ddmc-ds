// packages/tokens/src/manifest.ts 测试（共享接口 E，阶段 2 任务 4 需求 4）：`loadTokenManifest()`
// 是全仓库唯一的设计变量清单读取入口，这里覆盖它的三种失败情形与正常读取；
// tools/governance、tools/figma、packages/page/scripts、tools/token-lint、apps/docs 各自的测试
// 只验证「这些调用方确实换成了这个入口」，不重复校验 zod 报错细节。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  accessorRefPattern,
  isTokenOfKind,
  loadLiteTokenManifest,
  loadTokenManifest,
  pathToAccessor,
  segmentToCamel,
  tokenEntrySchema,
  tokenManifestSchema,
  type LiteTokenManifest,
  type TokenEntry,
  type TokenManifest,
} from '../src/manifest.js'

const createdRoots: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-manifest-'))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function baseEntry(over: Partial<TokenEntry> & Pick<TokenEntry, 'path' | 'type' | 'value' | 'label'>): TokenEntry {
  return {
    cssVar: `--${over.path.replace(/\./g, '-')}`,
    tier: 'semantic',
    provisional: false,
    figmaPath: over.path.replace(/\./g, '/'),
    ...over,
  }
}

function writeManifest(dir: string, tokens: TokenEntry[]): string {
  const file = join(dir, 'tokens.json')
  const manifest: TokenManifest = { version: 1, generatedAt: '2026-09-26T00:00:00.000Z', tokens }
  writeFileSync(file, JSON.stringify(manifest, null, 2))
  return file
}

describe('loadTokenManifest：文件缺失', () => {
  it('抛中文错误，报告路径并建议运行 pnpm tokens:build', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    expect(() => loadTokenManifest(file)).toThrow(`找不到设计变量清单：${file}，请先运行 pnpm tokens:build`)
  })
})

describe('loadTokenManifest：文件不是合法 JSON', () => {
  it('抛中文错误，指出文件路径', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(file, '{ 不是 json')
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单不是合法的 JSON/)
    expect(() => loadTokenManifest(file)).toThrow(file)
  })
})

describe('loadTokenManifest：JSON 合法但结构不满足共享接口 D', () => {
  it('缺少必填字段时抛中文格式错误，指出文件路径', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(file, JSON.stringify({ version: 1, generatedAt: '', tokens: [{ path: 'a.b' }] }))
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
    expect(() => loadTokenManifest(file)).toThrow(file)
  })

  it('cssVar 不是 -- 开头时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeManifest(dir, [baseEntry({ path: 'a.b', type: 'color', value: '#fff', label: '标签', cssVar: 'a-b' })])
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
  })

  it('tier 不在 primitive/semantic/component/app 之内时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(
      file,
      JSON.stringify({
        version: 1,
        generatedAt: '',
        tokens: [{ path: 'a.b', cssVar: '--a-b', tier: 'other', type: 'color', value: '#fff', label: '标签', provisional: false, figmaPath: 'a/b' }],
      }),
    )
    expect(() => loadTokenManifest(file)).toThrow(/设计变量清单格式错误/)
  })
})

describe('loadTokenManifest：正常读取', () => {
  it('返回完整的 TokenManifest，字段与写入时一致', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [baseEntry({ path: 'color.text.primary', type: 'color', value: '#1A1A1A', label: '文字·主要', utilities: ['text-primary'] })])
    const manifest = loadTokenManifest(file)
    expect(manifest.version).toBe(1)
    expect(manifest.tokens).toHaveLength(1)
    expect(manifest.tokens[0]).toMatchObject({ path: 'color.text.primary', label: '文字·主要', utilities: ['text-primary'] })
  })

  it('tier: app 的条目能正常通过校验（阶段 2 任务 4 新增层级）', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [baseEntry({ path: 'docs.sidebar-width', type: 'dimension', value: '260px', label: '文档站·侧边栏宽度', tier: 'app' })])
    const manifest = loadTokenManifest(file)
    expect(manifest.tokens[0]?.tier).toBe('app')
  })

  it('deprecated/modes 是可选字段：缺失时正常通过，存在时原样带回', () => {
    const dir = mkTmp()
    const file = writeManifest(dir, [
      baseEntry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' }),
      baseEntry({
        path: 'space.old',
        type: 'dimension',
        value: '9px',
        label: '间距·旧',
        deprecated: { replacedBy: 'space.9', since: '2.0' },
        modes: { light: '9px' },
      }),
    ])
    const manifest = loadTokenManifest(file)
    expect(manifest.tokens[0]?.deprecated).toBeUndefined()
    expect(manifest.tokens[1]?.deprecated).toEqual({ replacedBy: 'space.9', since: '2.0' })
    expect(manifest.tokens[1]?.modes).toEqual({ light: '9px' })
  })

  it('不传路径时默认读取本包真实的 packages/tokens/dist/tokens.json', () => {
    const manifest = loadTokenManifest()
    expect(manifest.version).toBe(1)
    expect(manifest.tokens.length).toBeGreaterThan(0)
  })
})

describe('tokenEntrySchema / tokenManifestSchema 可以单独复用做校验', () => {
  it('导出的 schema 与 loadTokenManifest 内部用的是同一份（合法数据能通过）', () => {
    const entry = baseEntry({ path: 'a.b', type: 'color', value: '#fff', label: '标签' })
    expect(tokenEntrySchema.safeParse(entry).success).toBe(true)
    expect(tokenManifestSchema.safeParse({ version: 1, generatedAt: '', tokens: [entry] }).success).toBe(true)
  })
})

// 阶段 3 任务 4 需求 2：预先登记的组件值（尚未落地组件实现）加结构化元数据 plannedComponent，
// 清单透出这个字段——共享接口 D 的新增可选字段，与 deprecated/modes 同等地位。
describe('tokenEntrySchema：plannedComponent（阶段 3 任务 4 需求 2）', () => {
  it('缺失时正常通过（大多数变量不是预先登记的组件值）', () => {
    const entry = baseEntry({ path: 'a.b', type: 'color', value: '#fff', label: '标签' })
    expect(tokenEntrySchema.safeParse(entry).success).toBe(true)
  })

  it('存在且形状合法（name 非空字符串、phase 整数）时通过', () => {
    const entry = baseEntry({ path: 'tab.padding-x', type: 'dimension', value: '9px', label: '标签', plannedComponent: { name: 'Tabs', phase: 3 } })
    const parsed = tokenEntrySchema.safeParse(entry)
    expect(parsed.success).toBe(true)
    if (parsed.success) expect(parsed.data.plannedComponent).toEqual({ name: 'Tabs', phase: 3 })
  })

  it('name 为空字符串时不通过', () => {
    const entry = baseEntry({ path: 'tab.padding-x', type: 'dimension', value: '9px', label: '标签', plannedComponent: { name: '', phase: 3 } })
    expect(tokenEntrySchema.safeParse(entry).success).toBe(false)
  })

  it('phase 不是整数时不通过', () => {
    const entry = baseEntry({ path: 'tab.padding-x', type: 'dimension', value: '9px', label: '标签', plannedComponent: { name: 'Tabs', phase: 3.5 } })
    expect(tokenEntrySchema.safeParse(entry).success).toBe(false)
  })
})

// ── segmentToCamel / pathToAccessor（阶段 2 任务 4 需求 2）─────────────────────────────────
// 从 packages/tokens/scripts/build.ts 挪过来、并导出成唯一一份：build.ts 生成 index.js 的
// vars/values 嵌套对象键要用它，token-lint 的 TL_DEPRECATED、`pnpm tokens:migrate` 反过来要
// 识别/改写源码里的 `vars.<path>` 引用，三处必须是同一份实现，否则会出现"改写了但 lint 认不出"
// 或反过来的问题。
describe('segmentToCamel：路径段转 vars/values 对象键', () => {
  it('多词段：连字符转驼峰，首段不大写', () => {
    expect(segmentToCamel('brand-subtle')).toBe('brandSubtle')
    expect(segmentToCamel('sidebar-width')).toBe('sidebarWidth')
  })
  it('单段不变', () => {
    expect(segmentToCamel('primary')).toBe('primary')
    expect(segmentToCamel('9')).toBe('9')
  })
  it('例外：纯数字小数编码（如 "0-5"）保留连字符，不驼峰化成 "05"', () => {
    expect(segmentToCamel('0-5')).toBe('0-5')
    expect(segmentToCamel('1-5')).toBe('1-5')
  })
})

describe('pathToAccessor：设计变量路径转 vars.<path> 的属性访问路径', () => {
  it('逐段应用 segmentToCamel，用点号连接', () => {
    expect(pathToAccessor('color.bg.brand-subtle')).toBe('color.bg.brandSubtle')
    expect(pathToAccessor('space.9')).toBe('space.9')
    expect(pathToAccessor('docs.sidebar-width')).toBe('docs.sidebarWidth')
  })
})

describe('accessorRefPattern：匹配源码里对某个设计变量的 vars.* 属性访问', () => {
  it('点号写法：vars.a.b.c', () => {
    const re = accessorRefPattern('space.old')
    const text = 'const m = vars.space.old'
    const m = re.exec(text)
    expect(m?.[0]).toBe('vars.space.old')
  })
  it('方括号写法（单引号/双引号均可）与点号写法混用', () => {
    expect(accessorRefPattern('color.bg.brandSubtle').test("vars['color']['bg']['brandSubtle']")).toBe(true)
    expect(accessorRefPattern('color.bg.brandSubtle').test('vars.color["bg"].brandSubtle')).toBe(true)
  })
  it('不误伤前缀相同但更长的属性名（词边界）', () => {
    expect(accessorRefPattern('space.old').test('vars.space.oldSchool')).toBe(false)
  })
  it('不匹配无关的 vars 访问', () => {
    expect(accessorRefPattern('space.old').test('vars.space.new')).toBe(false)
  })
  it('全局匹配：能在同一段文本里找到多处出现', () => {
    const re = accessorRefPattern('space.old')
    const text = 'vars.space.old + vars.space.old'
    const matches = [...text.matchAll(re)]
    expect(matches).toHaveLength(2)
  })
})

// Task 8 fix round 1 #2（ruling P3-R16）：existence/$type 校验从 ui 运行时（token-ref.ts）搬到这里。
function writeLiteManifest(dir: string, byType: Record<string, string[]>): string {
  const file = join(dir, 'tokens-lite.json')
  const manifest: LiteTokenManifest = { version: 1, generatedAt: '2026-09-27T00:00:00.000Z', byType }
  writeFileSync(file, JSON.stringify(manifest, null, 2))
  return file
}

describe('loadLiteTokenManifest：文件缺失', () => {
  it('抛中文错误，报告路径并建议运行 pnpm tokens:build', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens-lite.json')
    expect(() => loadLiteTokenManifest(file)).toThrow(`找不到精简设计变量清单：${file}，请先运行 pnpm tokens:build`)
  })
})

describe('loadLiteTokenManifest：文件不是合法 JSON', () => {
  it('抛中文错误，指出文件路径', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens-lite.json')
    writeFileSync(file, '{ 不是 json')
    expect(() => loadLiteTokenManifest(file)).toThrow(/精简设计变量清单不是合法的 JSON/)
    expect(() => loadLiteTokenManifest(file)).toThrow(file)
  })
})

describe('loadLiteTokenManifest：JSON 合法但结构不满足 LiteTokenManifest', () => {
  it('byType 的值不是字符串数组时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens-lite.json')
    writeFileSync(file, JSON.stringify({ version: 1, generatedAt: '', byType: { color: 'color.brand.default' } }))
    expect(() => loadLiteTokenManifest(file)).toThrow(/精简设计变量清单格式错误/)
  })

  it('缺少 byType 字段时抛中文格式错误', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens-lite.json')
    writeFileSync(file, JSON.stringify({ version: 1, generatedAt: '' }))
    expect(() => loadLiteTokenManifest(file)).toThrow(/精简设计变量清单格式错误/)
  })
})

describe('loadLiteTokenManifest：正常读取', () => {
  it('返回完整的 LiteTokenManifest，字段与写入时一致', () => {
    const dir = mkTmp()
    const file = writeLiteManifest(dir, { color: ['color.brand.default'], gradient: ['promo-bar.surge-bg'] })
    const manifest = loadLiteTokenManifest(file)
    expect(manifest.version).toBe(1)
    expect(manifest.byType.color).toEqual(['color.brand.default'])
    expect(manifest.byType.gradient).toEqual(['promo-bar.surge-bg'])
  })

  it('不传路径时默认读取本包真实的 packages/tokens/dist/tokens-lite.json', () => {
    const manifest = loadLiteTokenManifest()
    expect(manifest.version).toBe(1)
    expect(Object.keys(manifest.byType).length).toBeGreaterThan(0)
  })
})

describe('isTokenOfKind：存在性 + $type 校验（fix round 1 #2）', () => {
  const manifest: LiteTokenManifest = {
    version: 1,
    generatedAt: '2026-09-27T00:00:00.000Z',
    byType: { color: ['color.brand.default', 'promo-bar.discount-bg'], gradient: ['promo-bar.surge-bg'] },
  }

  it('已登记、$type 匹配时通过', () => {
    expect(isTokenOfKind(manifest, 'color.brand.default', 'color')).toBe(true)
    expect(isTokenOfKind(manifest, 'promo-bar.surge-bg', 'gradient')).toBe(true)
  })

  it('已登记，但 $type 不匹配时不通过（如把渐变路径当颜色用）', () => {
    expect(isTokenOfKind(manifest, 'promo-bar.surge-bg', 'color')).toBe(false)
    expect(isTokenOfKind(manifest, 'color.brand.default', 'gradient')).toBe(false)
  })

  it('路径不存在时不通过，不论 kind 是什么', () => {
    expect(isTokenOfKind(manifest, 'not.a.real.path', 'color')).toBe(false)
    expect(isTokenOfKind(manifest, 'not.a.real.path', 'gradient')).toBe(false)
  })

  it('kind 本身不在 byType 里时不通过（不抛错）', () => {
    expect(isTokenOfKind(manifest, 'color.brand.default', 'dimension')).toBe(false)
  })

  it('用本包真实构建产物验证：已知真实存在的颜色/渐变路径与已知的类型不对/不存在场景', () => {
    const real = loadLiteTokenManifest()
    expect(isTokenOfKind(real, 'color.brand.default', 'color')).toBe(true)
    expect(isTokenOfKind(real, 'promo-bar.surge-bg', 'gradient')).toBe(true)
    expect(isTokenOfKind(real, 'promo-bar.surge-bg', 'color')).toBe(false)
    expect(isTokenOfKind(real, 'not.a.real.path', 'color')).toBe(false)
  })
})
