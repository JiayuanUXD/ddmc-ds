import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { main } from '../src/cli.js'
import { loadLintConfig, loadPrimitives } from '../src/config.js'
import { lint } from '../src/lint.js'

const configPath = fileURLToPath(new URL('../exemptions.json', import.meta.url))
const cfg = loadLintConfig(configPath)

// final-fix E4：每个 mkdtempSync 都要有配对的清理，否则每次跑测试都会在系统临时目录下留一个不会
// 自己消失的目录（同 packages/page/test/content.test.ts 顶部注释的 D7 做法）——用一个模块级数组
// 记录本文件创建过的每一个临时目录，afterEach 逐个删除。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function repo(files: Record<string, string>): string {
  const root = mkTmp('lint-')
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

function capture() {
  const logs: string[] = []
  return { logs, out: { log: (s: string) => logs.push(s), error: (s: string) => logs.push(s) } }
}

describe('lint', () => {
  it('按范围扫描：示例、测试、tokens 包不检查；清单存在时启用原始值检查', () => {
    const root = repo({
      'packages/ui/src/button/Button.tsx': 'export const B = () => <button style={{ padding: 12 }} />',
      'packages/ui/src/button/button.demos.tsx': 'export const D = () => <div style={{ width: 300 }} />',
      'packages/ui/src/button/Button.test.tsx': "const c = '#fff'",
      'packages/tokens/src/x.ts': "export const c = '#fff'",
      'packages/ui/src/theme.css': '.a { color: var(--color-green-500); }',
      'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: '--color-green-500', tier: 'primitive' }] }),
    })
    const result = lint(root, cfg)
    expect(result.files).toEqual(['packages/ui/src/button/Button.tsx', 'packages/ui/src/theme.css'])
    expect(result.primitiveCheck).toBe(true)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual([
      'packages/ui/src/button/Button.tsx:TL_LENGTH',
      'packages/ui/src/theme.css:TL_PRIMITIVE',
    ])
  })
})

describe('命令行', () => {
  it('没有文件时通过并提示', () => {
    const { logs, out } = capture()
    expect(main([], repo({}), configPath, out)).toBe(0)
    expect(logs).toContain('没有需要检查的文件。')
  })

  it('有问题时列出位置并以非零状态退出；缺清单时提示跳过原始值检查', () => {
    const { logs, out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'" })
    expect(main([], root, configPath, out)).toBe(1)
    expect(logs.some((l) => l.startsWith('packages/ui/src/a.tsx:1:11  TL_COLOR'))).toBe(true)
    expect(logs.some((l) => l.includes('跳过「引用原始值」检查'))).toBe(true)
  })

  it('可以只检查指定文件', () => {
    const { out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'", 'packages/ui/src/b.tsx': 'export const ok = 1' })
    expect(main(['packages/ui/src/b.tsx'], root, configPath, out)).toBe(0)
  })

  it('指定的文件路径不在 files.include/exclude 范围内时跳过，并给出中文提示', () => {
    const { logs, out } = capture()
    const root = repo({
      'packages/ui/src/a.tsx': 'export const ok = 1',
      'packages/tokens/src/x.ts': "const c = '#fff'", // 在 exclude 范围内（tokens 包）
      'scripts/build.ts': "const c = '#fff'", // 不在 include 范围内
    })
    const code = main(['packages/ui/src/a.tsx', 'packages/tokens/src/x.ts', 'scripts/build.ts'], root, configPath, out)
    expect(code).toBe(0)
    expect(logs.some((l) => l.includes('跳过') && l.includes('packages/tokens/src/x.ts') && l.includes('scripts/build.ts'))).toBe(true)
  })
})

describe('ruleExemptions：按规则与路径豁免', () => {
  it('命中路径只跳过配置里指定的规则，同一文件的其他规则照常报告', () => {
    const root = repo({
      'apps/docs/src/pages/tokens/x.tsx': "const a = 'var(--color-green-500)'\nconst b = '#fff'",
      'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: '--color-green-500', tier: 'primitive' }] }),
    })
    const result = lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_COLOR'])
  })

  it('不在豁免路径内的文件，规则照常生效', () => {
    const root = repo({
      'packages/ui/src/x.tsx': "const a = 'var(--color-green-500)'",
      'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: '--color-green-500', tier: 'primitive' }] }),
    })
    const result = lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_PRIMITIVE'])
  })
})

describe('检查范围：exclude 新增 **/*.stories.tsx', () => {
  it('.stories.tsx 不检查', () => {
    const root = repo({ 'packages/ui/src/a.stories.tsx': "const c = '#fff'" })
    const result = lint(root, cfg)
    expect(result.files).toEqual([])
  })
})

describe('lint：显式路径按 files.include/exclude 过滤', () => {
  it('结果里的 files 与 skipped 分别列出通过范围过滤、被跳过的路径', () => {
    const root = repo({
      'packages/ui/src/a.tsx': 'export const ok = 1',
      'packages/tokens/src/x.ts': 'export const ok = 1',
    })
    const result = lint(root, cfg, ['packages/ui/src/a.tsx', 'packages/tokens/src/x.ts'])
    expect(result.files).toEqual(['packages/ui/src/a.tsx'])
    expect(result.skipped).toEqual(['packages/tokens/src/x.ts'])
  })
})

describe('loadPrimitives：原始值检查失败关闭 vs 失败打开', () => {
  it('tokens 包还不存在（阶段 0）：清单缺失时跳过检查，不报错', () => {
    const root = repo({})
    expect(loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toBeNull()
  })

  it('tokens 包已存在但清单缺失：报错而不是静默跳过', () => {
    const root = repo({ 'packages/tokens/package.json': '{}' })
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('已存在 tokens 包')
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('packages/tokens/dist/tokens.json')
  })

  it('清单存在且格式正确时正常读取', () => {
    const root = repo({
      'packages/tokens/package.json': '{}',
      'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: '--color-a', tier: 'primitive' }] }),
    })
    expect(loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toEqual(new Set(['--color-a']))
  })

  it('清单里 cssVar 格式不对（不是 --开头）时报格式错误', () => {
    const root = repo({ 'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: 'color-a', tier: 'primitive' }] }) })
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('设计变量清单格式错误')
  })

  it('命令行遇到「tokens 包存在但清单缺失」时以非零状态退出并报中文错误', () => {
    const { logs, out } = capture()
    const root = repo({ 'packages/tokens/package.json': '{}', 'packages/ui/src/a.tsx': 'export const ok = 1' })
    expect(main([], root, configPath, out)).toBe(1)
    expect(logs.some((l) => l.includes('已存在 tokens 包，但找不到设计变量清单'))).toBe(true)
  })
})

describe('检查配置', () => {
  it('配置格式错误时报出中文错误信息，不夹杂英文', () => {
    const root = mkTmp('lint-cfg-')
    const badPath = join(root, 'exemptions.json')
    writeFileSync(badPath, JSON.stringify({ files: { include: [] } }))
    let message = ''
    try {
      loadLintConfig(badPath)
      throw new Error('应当抛出格式错误')
    } catch (e) {
      message = (e as Error).message
    }
    expect(message).toContain('检查配置格式错误')
    expect(message).toContain('过小')
    expect(message).not.toContain('Invalid input')
    expect(message).not.toContain('Too small')
  })
})
