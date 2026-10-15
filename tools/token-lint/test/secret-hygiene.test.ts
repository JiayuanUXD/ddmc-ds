import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
// 令牌样式：figd_ 后跟至少 20 位字母数字、下划线或短横线。正则本身不含真实令牌样式的完整样例。
// 同一份写法既给 JS 的 RegExp 用，也交给 git grep -E（POSIX 扩展正则）：只用两边含义相同的写法（字符组、{n,}），不用 \w、\d 这类 JS 才认的简写。
const FIGMA_TOKEN_SOURCE = 'figd_[A-Za-z0-9_-]{20,}'
const FIGMA_TOKEN_PATTERN = new RegExp(FIGMA_TOKEN_SOURCE)

/** 在 git 已跟踪的文件（工作区里的内容；图片等二进制文件也搜，与逐个读文件的范围相同）里搜，返回命中的文件路径 */
function trackedFilesMatching(args: string[]): string[] {
  const r = spawnSync('git', ['grep', '--no-color', '-l', '-z', ...args], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
  // git grep 的退出码：0 有命中，1 没有命中，其余是出错
  if (r.status !== 0 && r.status !== 1) throw new Error(`git grep 失败（退出码 ${r.status}）：${r.stderr}`)
  return r.stdout.split('\0').filter(Boolean)
}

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

  // 扫描交给 git grep：一个原生进程把已跟踪的文件搜一遍。原来在测试进程里对 3000 多个已跟踪文件逐个同步 readFileSync，
  // 其中约 2000 万字节的图片也按 UTF-8 解码后再跑正则：空闲时 0.8 秒，执行机磁盘忙时实测 13 秒，超过默认的 5 秒（2026-10-14）。
  // git grep 这一条空闲时约 0.3 秒，但它照样要把整个仓库（约 40 MB）读一遍，磁盘忙时仍会慢，所以这一条单独放宽到 30 秒。
  it(
    'git 已跟踪的文件里没有一个包含疑似真实的 Figma 令牌',
    () => {
      // 先确认 git grep 确实在这个仓库的已跟踪文件里搜：这份测试文件自己就含 figd_ 这几个字
      expect(trackedFilesMatching(['-F', 'figd_'])).toContain('tools/token-lint/test/secret-hygiene.test.ts')
      expect(trackedFilesMatching(['-E', FIGMA_TOKEN_SOURCE])).toEqual([])
    },
    30_000,
  )

  it('正则本身能识别令牌样式的字符串（样例在运行时拼接，源码里不出现完整匹配），git grep -E 读同一份写法也认得出', () => {
    const sample = `figd_${'x'.repeat(24)}`
    expect(FIGMA_TOKEN_PATTERN.test(sample)).toBe(true)
    expect(FIGMA_TOKEN_PATTERN.test('figd_tooshort')).toBe(false)
    // 上面那条用的是 git grep：写法要是混进了 JS 才认的简写，git 那边会一条都匹配不上，扫描就成了空过。拿临时目录里的样例核对一遍
    const dir = mkdtempSync(join(tmpdir(), 'secret-hygiene-'))
    try {
      writeFileSync(join(dir, 'token.txt'), `${sample}\n`)
      writeFileSync(join(dir, 'short.txt'), 'figd_tooshort\n')
      const r = spawnSync('git', ['grep', '--no-index', '--no-color', '-l', '-E', FIGMA_TOKEN_SOURCE], { cwd: dir, encoding: 'utf8' })
      expect(r.status, r.stderr).toBe(0)
      expect(r.stdout.split('\n').filter(Boolean)).toEqual(['token.txt'])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
