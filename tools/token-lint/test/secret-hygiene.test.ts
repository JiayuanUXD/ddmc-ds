import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
// 令牌样式：figd_ 后跟至少 20 位字母数字、下划线或短横线。正则本身不含真实令牌样式的完整样例。
const FIGMA_TOKEN_PATTERN = /figd_[A-Za-z0-9_-]{20,}/

describe('密钥防泄露', () => {
  it('.env.example 里的 FIGMA_TOKEN 是空值，不带任何真实令牌', () => {
    const content = readFileSync(join(REPO_ROOT, '.env.example'), 'utf8')
    expect(content).toMatch(/^FIGMA_TOKEN=\s*$/m)
    expect(FIGMA_TOKEN_PATTERN.test(content)).toBe(false)
  })

  it('.env.example 列出 DeepSeek 的三个键（D-1，整体评审 Minor-14），值都是空的', () => {
    const content = readFileSync(join(REPO_ROOT, '.env.example'), 'utf8')
    for (const key of ['DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL', 'DEEPSEEK_BASE_URL']) expect(content, key).toMatch(new RegExp(`^${key}=\\s*$`, 'm'))
    expect(/sk-[A-Za-z0-9]{20,}/.test(content)).toBe(false)
  })

  it('git 已跟踪的文件里没有一个包含疑似真实的 Figma 令牌', () => {
    const output = execFileSync('git', ['ls-files', '-z'], { cwd: REPO_ROOT, encoding: 'utf8' })
    const files = output.split('\0').filter(Boolean)
    expect(files.length).toBeGreaterThan(0)
    const offenders: string[] = []
    for (const file of files) {
      let content: string
      try {
        content = readFileSync(join(REPO_ROOT, file), 'utf8')
      } catch {
        continue // 二进制或已被删除的文件跳过
      }
      if (FIGMA_TOKEN_PATTERN.test(content)) offenders.push(file)
    }
    expect(offenders).toEqual([])
  })

  it('正则本身能识别令牌样式的字符串（样例在运行时拼接，源码里不出现完整匹配）', () => {
    const sample = `figd_${'x'.repeat(24)}`
    expect(FIGMA_TOKEN_PATTERN.test(sample)).toBe(true)
    expect(FIGMA_TOKEN_PATTERN.test('figd_tooshort')).toBe(false)
  })
})
