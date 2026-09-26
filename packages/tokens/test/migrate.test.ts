// pnpm tokens:migrate（阶段 2 任务 4 需求 2）：把 packages/*/src、apps/*/src 里对已弃用设计变量的
// 引用（Tailwind 工具类、vars.* 属性访问路径）改写成替代变量，并打印/返回改动清单。
// 全部用夹具目录测试——仓库里没有任何真实的已弃用变量（Task 5 之前不弃用真实变量），
// migrate() 接受调用方传入的 TokenManifest，测试不依赖真实的 packages/tokens/dist/tokens.json。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import ts from 'typescript'
import { afterEach, describe, expect, it } from 'vitest'
import { migrate } from '../scripts/migrate.js'
import type { TokenEntry, TokenManifest } from '../src/manifest.js'

const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function writeFixtureFile(root: string, relPath: string, content: string): string {
  const full = join(root, relPath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

function entry(overrides: Partial<TokenEntry> & Pick<TokenEntry, 'path' | 'type' | 'value' | 'label'>): TokenEntry {
  return {
    cssVar: `--${overrides.path.replace(/\./g, '-')}`,
    tier: 'semantic',
    provisional: false,
    figmaPath: overrides.path.replace(/\./g, '/'),
    ...overrides,
  }
}

function manifest(tokens: TokenEntry[]): TokenManifest {
  return { version: 1, generatedAt: '', tokens }
}

/** fix round 1 问题 1（Critical）：改写结果不能只用字符串比较判断"看起来对"，必须真的能被 TS
 * 解析器解析——用 ts.transpileModule 的 reportDiagnostics 拿语法诊断（transpileModule 只做
 * 解析+转译，不做类型检查，正好只关心语法是否合法，不需要搭一整套 Program/CompilerHost）。 */
function assertValidTsSyntax(fileName: string, text: string): void {
  const result = ts.transpileModule(text, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.Latest, module: ts.ModuleKind.ESNext },
    fileName,
    reportDiagnostics: true,
  })
  const messages = (result.diagnostics ?? []).map((d) => `${d.start}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
  expect(messages, `${fileName} 改写后不是合法语法：\n${messages.join('\n')}\n\n--- 内容 ---\n${text}`).toEqual([])
}

describe('migrate：把已弃用设计变量的工具类与 vars.* 路径改写成替代变量（阶段 2 任务 4 需求 2）', () => {
  it('夹具组件：已弃用工具类（rounded-old）与 vars.* 路径都被改写成替代项，数字叶子段用方括号写法（合法语法），返回值列出每处改动', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(
      root,
      'packages/x/src/Fixture.tsx',
      [
        "import { vars } from '@ddmc-ds/tokens'",
        '',
        'export const Fixture = () => (',
        '  <div className="rounded-old p-3" style={{ margin: vars.space.old, borderRadius: vars.radius.old }} />',
        ')',
        '',
      ].join('\n'),
    )

    const m = manifest([
      entry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' }),
      entry({ path: 'space.old', type: 'dimension', value: '9px', label: '间距·旧', deprecated: { replacedBy: 'space.9', since: '2.0' } }),
      entry({ path: 'radius.14', type: 'dimension', value: '14px', label: '圆角·14', utilities: ['rounded-14'] }),
      entry({
        path: 'radius.old',
        type: 'dimension',
        value: '14px',
        label: '圆角·旧',
        utilities: ['rounded-old'],
        deprecated: { replacedBy: 'radius.14', since: '2.0' },
      }),
    ])

    const result = migrate(m, [join(root, 'packages', 'x', 'src')])

    const after = readFileSync(file, 'utf8')
    // "9"、"14" 都不是合法的 JS 标识符（数字开头），点号写法 vars.space.9 会先被词法分析器
    // 当成 ".9"（数字字面量 0.9）吞掉，紧跟在 vars.space 后面构成语法错误——必须改成方括号写法。
    expect(after).toBe(
      [
        "import { vars } from '@ddmc-ds/tokens'",
        '',
        'export const Fixture = () => (',
        `  <div className="rounded-14 p-3" style={{ margin: vars.space['9'], borderRadius: vars.radius['14'] }} />`,
        ')',
        '',
      ].join('\n'),
    )
    assertValidTsSyntax(file, after)

    expect(result.filesChanged).toEqual([file])
    expect(result.changes).toHaveLength(3)
    expect(result.changes.map((c) => `${c.before} → ${c.after}`).sort()).toEqual(
      ["rounded-old → rounded-14", "vars.space.old → vars.space['9']", "vars.radius.old → vars.radius['14']"].sort(),
    )
    for (const c of result.changes) expect(c.file).toBe(file)
  })

  it('旧写法本来就是方括号时，保留方括号记法与原来的引号风格（不强行改成点号）；新段合法时沿用旧记法（fix round 1 问题 1）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(
      root,
      'packages/x/src/Bracket.tsx',
      "import { vars } from '@ddmc-ds/tokens'\nexport const w = vars.space[\"old\"]\n",
    )
    const m = manifest([
      entry({ path: 'space.big', type: 'dimension', value: '32px', label: '间距·大' }),
      entry({ path: 'space.old', type: 'dimension', value: '32px', label: '间距·旧', deprecated: { replacedBy: 'space.big', since: '2.0' } }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    const after = readFileSync(file, 'utf8')
    // "big" 是合法标识符，但旧写法用的是方括号 + 双引号，按"沿用旧段记法"应该保持方括号 + 双引号，
    // 不要因为新段"看起来可以用点号"就擅自切换记法（减少不必要的 diff/风格漂移）。
    expect(after).toBe('import { vars } from \'@ddmc-ds/tokens\'\nexport const w = vars.space["big"]\n')
    assertValidTsSyntax(file, after)
  })

  it('新旧路径段数不一致（弃用改变了路径深度）时不尝试对应旧段记法，纯按是否合法标识符逐段决定，方括号统一用单引号', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Depth.tsx', "import { vars } from '@ddmc-ds/tokens'\nexport const w = vars.a.old\n")
    const m = manifest([
      entry({ path: 'a.b.9', type: 'dimension', value: '4px', label: 'A·B·9' }),
      entry({ path: 'a.old', type: 'dimension', value: '4px', label: 'A·旧', deprecated: { replacedBy: 'a.b.9', since: '2.0' } }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    const after = readFileSync(file, 'utf8')
    expect(after).toBe("import { vars } from '@ddmc-ds/tokens'\nexport const w = vars.a.b['9']\n")
    assertValidTsSyntax(file, after)
  })

  it('只改写真正的字符串/模板字面量与 vars.* 属性访问节点，注释里提到的同名文本原样保留（fix round 1 问题 2）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(
      root,
      'packages/x/src/Commented.tsx',
      [
        "import { vars } from '@ddmc-ds/tokens'",
        '// 这个组件之前用 rounded-old，也用过 vars.radius.old，现在都已经弃用了',
        '/* 多行注释里再提一遍 rounded-old 和 vars.radius.old，也不该被改 */',
        'export const Fixture = () => (',
        '  <div className="rounded-old" style={{ borderRadius: vars.radius.old }} />',
        ')',
        '',
      ].join('\n'),
    )
    const m = manifest([
      entry({ path: 'radius.14', type: 'dimension', value: '14px', label: '圆角·14', utilities: ['rounded-14'] }),
      entry({
        path: 'radius.old',
        type: 'dimension',
        value: '14px',
        label: '圆角·旧',
        utilities: ['rounded-old'],
        deprecated: { replacedBy: 'radius.14', since: '2.0' },
      }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    const after = readFileSync(file, 'utf8')
    expect(after).toContain('// 这个组件之前用 rounded-old，也用过 vars.radius.old，现在都已经弃用了')
    expect(after).toContain('/* 多行注释里再提一遍 rounded-old 和 vars.radius.old，也不该被改 */')
    expect(after).toContain('className="rounded-14"')
    expect(after).toContain("borderRadius: vars.radius['14']")
    assertValidTsSyntax(file, after)
  })

  it('CSS 注释里提到的工具类名不受影响，只改写真正的 @apply 指令体（fix round 1 问题 2）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(
      root,
      'packages/x/src/y.css',
      '/* 这里以前是 @apply rounded-old; 后来改掉了 */\n.a { @apply rounded-old; }\n.sel-rounded-old { color: red; }\n',
    )
    const m = manifest([
      entry({ path: 'radius.14', type: 'dimension', value: '14px', label: '圆角·14', utilities: ['rounded-14'] }),
      entry({
        path: 'radius.old',
        type: 'dimension',
        value: '14px',
        label: '圆角·旧',
        utilities: ['rounded-old'],
        deprecated: { replacedBy: 'radius.14', since: '2.0' },
      }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe(
      '/* 这里以前是 @apply rounded-old; 后来改掉了 */\n.a { @apply rounded-14; }\n.sel-rounded-old { color: red; }\n',
    )
  })

  it('CSS 文件里的已弃用工具类（@apply）同样改写；不改写裸的 var(--x) 引用（不在需求范围内，留给 TL_DEPRECATED 提醒人工处理）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/x.css', '.a { @apply rounded-old; }\n.b { margin: var(--radius-old); }\n')

    const m = manifest([
      entry({ path: 'radius.14', type: 'dimension', value: '14px', label: '圆角·14', utilities: ['rounded-14'] }),
      entry({
        path: 'radius.old',
        type: 'dimension',
        value: '14px',
        label: '圆角·旧',
        utilities: ['rounded-old'],
        deprecated: { replacedBy: 'radius.14', since: '2.0' },
      }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])

    expect(readFileSync(file, 'utf8')).toBe('.a { @apply rounded-14; }\n.b { margin: var(--radius-old); }\n')
  })

  it('已弃用变量与替代变量的工具类数量不一致时不硬猜配对（保持原样），改写结果给出需要人工处理的中文提示（fix round 1 问题 3）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="text-brand-old bg-brand-old" />\n')
    const before = readFileSync(file, 'utf8')
    const m = manifest([
      entry({ path: 'color.brand.new', type: 'color', value: '#00b740', label: '品牌·新', utilities: ['text-brand-new'] }),
      entry({
        path: 'color.brand.old',
        type: 'color',
        value: '#00b740',
        label: '品牌·旧',
        utilities: ['text-brand-old', 'bg-brand-old'],
        deprecated: { replacedBy: 'color.brand.new', since: '2.0' },
      }),
    ])

    const result = migrate(m, [join(root, 'packages', 'x', 'src')])

    expect(readFileSync(file, 'utf8')).toBe(before) // 没有被误改
    expect(result.filesChanged).toEqual([])
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('color.brand.old')
    expect(result.warnings[0]).toContain('text-brand-old')
    expect(result.warnings[0]).toContain('bg-brand-old')
    expect(result.warnings[0]).toContain('color.brand.new')
  })

  it('替代变量完全没有 utilities（如把颜色弃用合并到一个没有工具类的变量）时同样报无法自动配对，而不是抛异常', () => {
    const root = mkTmp('ddmc-migrate-')
    writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="text-brand-old" />\n')
    const m = manifest([
      entry({ path: 'color.brand.new', type: 'color', value: '#00b740', label: '品牌·新' }),
      entry({
        path: 'color.brand.old',
        type: 'color',
        value: '#00b740',
        label: '品牌·旧',
        utilities: ['text-brand-old'],
        deprecated: { replacedBy: 'color.brand.new', since: '2.0' },
      }),
    ])
    const result = migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('text-brand-old')
  })

  it('dryRun: true 时只计算改动、不写回磁盘（fix round 1 问题 5a）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="rounded-old" />\n')
    const before = readFileSync(file, 'utf8')
    const m = manifest([
      entry({ path: 'radius.14', type: 'dimension', value: '14px', label: '圆角·14', utilities: ['rounded-14'] }),
      entry({
        path: 'radius.old',
        type: 'dimension',
        value: '14px',
        label: '圆角·旧',
        utilities: ['rounded-old'],
        deprecated: { replacedBy: 'radius.14', since: '2.0' },
      }),
    ])

    const result = migrate(m, [join(root, 'packages', 'x', 'src')], { dryRun: true })

    expect(readFileSync(file, 'utf8')).toBe(before) // 磁盘上的文件没有变化
    expect(result.filesChanged).toEqual([file]) // 但结果仍然报告"本应改写"的文件与改动
    expect(result.changes).toEqual([{ file, path: 'radius.old', replacedBy: 'radius.14', before: 'rounded-old', after: 'rounded-14' }])
  })

  it('没有引用已弃用变量的文件不改动、不出现在 filesChanged 里', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Clean.tsx', 'export const ok = 1\n')
    const before = readFileSync(file, 'utf8')

    const m = manifest([entry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' })])
    const result = migrate(m, [join(root, 'packages', 'x', 'src')])

    expect(readFileSync(file, 'utf8')).toBe(before)
    expect(result.filesChanged).toEqual([])
    expect(result.changes).toEqual([])
  })

  it('弃用信息指向的替代变量在清单里不存在时抛中文错误、点名两个路径，不改写任何文件', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = 1\n')
    const before = readFileSync(file, 'utf8')

    const m = manifest([
      entry({
        path: 'space.old',
        type: 'dimension',
        value: '9px',
        label: '间距·旧',
        deprecated: { replacedBy: 'space.does-not-exist', since: '2.0' },
      }),
    ])

    expect(() => migrate(m, [join(root, 'packages', 'x', 'src')])).toThrow(/space\.old[\s\S]*space\.does-not-exist/)
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('目标目录不存在时安全返回空结果（不抛错）', () => {
    const root = mkTmp('ddmc-migrate-')
    const result = migrate(manifest([]), [join(root, 'packages', 'not-exist', 'src')])
    expect(result).toEqual({ changes: [], filesChanged: [], warnings: [] })
  })

  it('没有任何已弃用变量时直接返回空结果，不遍历也不出错', () => {
    const root = mkTmp('ddmc-migrate-')
    writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = 1\n')
    const m = manifest([entry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' })])
    const result = migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(result).toEqual({ changes: [], filesChanged: [], warnings: [] })
  })
})

describe('migrate：final-fix A1（Critical）——只匹配完整的工具类，不因共享前缀误伤', () => {
  // 复刻 final-fix-A.md 任务 1 描述的真实 bug：radius.1 弃用改名到 radius.2，`\b${oldUtil}\b` 的
  // 正则里 "-" 算词边界，"rounded-1-5" 里紧跟在 "rounded-1" 后面的字符是 "-"，"1" 与 "-" 之间恰好构成
  // 一个 \b，于是 `\brounded-1\b` 会命中 "rounded-1-5" 前半段——半步命名（*-0-5、*-1-5）是既有命名
  // 约定，阶梯合并正是这个工具要处理的场景，"rounded-1-5" 必须原样保留。
  const RADIUS_1_TO_2 = [
    entry({ path: 'radius.2', type: 'dimension', value: '2px', label: '圆角·2', utilities: ['rounded-2'] }),
    entry({
      path: 'radius.1',
      type: 'dimension',
      value: '2px',
      label: '圆角·1（旧）',
      utilities: ['rounded-1'],
      deprecated: { replacedBy: 'radius.2', since: '2.0' },
    }),
  ]

  it('前缀共享：rounded-1 被迁移时，rounded-1-5 原样保留（不再被 \\b 误判为同一个词）', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="rounded-1-5 rounded-1" />\n')
    const result = migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    const after = readFileSync(file, 'utf8')
    expect(after).toBe('export const a = <div className="rounded-1-5 rounded-2" />\n')
    assertValidTsSyntax(file, after)
    expect(result.changes).toEqual([{ file, path: 'radius.1', replacedBy: 'radius.2', before: 'rounded-1', after: 'rounded-2' }])
  })

  it('变体前缀：hover:rounded-1 整体改写成 hover:rounded-2，变体前缀原样保留', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="hover:rounded-1 p-3" />\n')
    const result = migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    const after = readFileSync(file, 'utf8')
    expect(after).toBe('export const a = <div className="hover:rounded-2 p-3" />\n')
    assertValidTsSyntax(file, after)
    expect(result.changes).toEqual([{ file, path: 'radius.1', replacedBy: 'radius.2', before: 'hover:rounded-1', after: 'hover:rounded-2' }])
  })

  it('复合变体前缀：md:hover:rounded-1 同样整体改写，多段变体前缀原样保留', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="md:hover:rounded-1" />\n')
    migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('export const a = <div className="md:hover:rounded-2" />\n')
  })

  it('important：!rounded-1（v3 前缀写法）与 rounded-1!（v4 后缀写法）都整体改写，! 原样保留在原来的位置', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="!rounded-1 rounded-1!" />\n')
    migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('export const a = <div className="!rounded-2 rounded-2!" />\n')
  })

  it('负值：-mt-1（假设的已弃用工具类）改写成 -mt-2，负号原样保留在核心类名之前', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="-mt-1" />\n')
    const m = manifest([
      entry({ path: 'space.2', type: 'dimension', value: '2px', label: '间距·2', utilities: ['mt-2'] }),
      entry({
        path: 'space.1',
        type: 'dimension',
        value: '2px',
        label: '间距·1（旧）',
        utilities: ['mt-1'],
        deprecated: { replacedBy: 'space.2', since: '2.0' },
      }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('export const a = <div className="-mt-2" />\n')
  })

  it('负值 + 前缀共享回归：-mt-1 迁移时 -mt-1-5 这种同前缀但不同类名原样保留', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = <div className="-mt-1-5 -mt-1" />\n')
    const m = manifest([
      entry({ path: 'space.2', type: 'dimension', value: '2px', label: '间距·2', utilities: ['mt-2'] }),
      entry({
        path: 'space.1',
        type: 'dimension',
        value: '2px',
        label: '间距·1（旧）',
        utilities: ['mt-1'],
        deprecated: { replacedBy: 'space.2', since: '2.0' },
      }),
    ])
    migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('export const a = <div className="-mt-1-5 -mt-2" />\n')
  })

  it('CSS @apply 同样按整词匹配：rounded-1-5 不受 rounded-1 迁移影响', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/y.css', '.a { @apply rounded-1-5 rounded-1; }\n')
    migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('.a { @apply rounded-1-5 rounded-2; }\n')
  })

  it('CSS @apply 变体前缀 + important 同样整体改写', () => {
    const root = mkTmp('ddmc-migrate-')
    const file = writeFixtureFile(root, 'packages/x/src/y.css', '.a { @apply hover:rounded-1 !rounded-1; }\n')
    migrate(manifest(RADIUS_1_TO_2), [join(root, 'packages', 'x', 'src')])
    expect(readFileSync(file, 'utf8')).toBe('.a { @apply hover:rounded-2 !rounded-2; }\n')
  })
})
