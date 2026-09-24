import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { main } from '../src/cli.js'
import { loadLintConfig } from '../src/config.js'
import { lint } from '../src/lint.js'

const configPath = fileURLToPath(new URL('../exemptions.json', import.meta.url))
const cfg = loadLintConfig(configPath)

function repo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'lint-'))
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
})

describe('检查配置', () => {
  it('配置格式错误时报出中文错误信息，不夹杂英文', () => {
    const root = mkdtempSync(join(tmpdir(), 'lint-cfg-'))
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
