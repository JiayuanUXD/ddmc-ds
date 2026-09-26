// pnpm tokens:migrate（阶段 2 任务 4 需求 2）：把 packages/*/src、apps/*/src 里对已弃用设计变量的
// 引用（Tailwind 工具类、vars.* 属性访问路径）改写成替代变量，并打印/返回改动清单。
// 全部用夹具目录测试——仓库里没有任何真实的已弃用变量（Task 5 之前不弃用真实变量），
// migrate() 接受调用方传入的 TokenManifest，测试不依赖真实的 packages/tokens/dist/tokens.json。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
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

describe('migrate：把已弃用设计变量的工具类与 vars.* 路径改写成替代变量（阶段 2 任务 4 需求 2）', () => {
  it('夹具组件：已弃用工具类（rounded-old）与 vars.* 路径（vars.space.old、vars.radius.old）都被改写成替代项，返回值列出每处改动', () => {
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
    expect(after).toBe(
      [
        "import { vars } from '@ddmc-ds/tokens'",
        '',
        'export const Fixture = () => (',
        '  <div className="rounded-14 p-3" style={{ margin: vars.space.9, borderRadius: vars.radius.14 }} />',
        ')',
        '',
      ].join('\n'),
    )

    expect(result.filesChanged).toEqual([file])
    expect(result.changes).toHaveLength(3)
    expect(result.changes.map((c) => `${c.before} → ${c.after}`).sort()).toEqual(
      ['rounded-old → rounded-14', 'vars.space.old → vars.space.9', 'vars.radius.old → vars.radius.14'].sort(),
    )
    for (const c of result.changes) expect(c.file).toBe(file)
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
    expect(result).toEqual({ changes: [], filesChanged: [] })
  })

  it('没有任何已弃用变量时直接返回空结果，不遍历也不出错', () => {
    const root = mkTmp('ddmc-migrate-')
    writeFixtureFile(root, 'packages/x/src/Fixture.tsx', 'export const a = 1\n')
    const m = manifest([entry({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' })])
    const result = migrate(m, [join(root, 'packages', 'x', 'src')])
    expect(result).toEqual({ changes: [], filesChanged: [] })
  })
})
