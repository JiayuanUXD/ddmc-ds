// check-pages 脚本测试（任务 9，裁决 1）：用 `pnpm exec tsx` 在纯 node 环境跑真实脚本
// （不是在 Vitest 里 import 它的函数）——这样才能同时验证行为与"脚本本身不经过 Vite 也能跑"
// （node 安全），做法与 test/node-safe-core.test.ts、blocks 包的 node-safe-contracts.test.ts 一致。
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

interface RunResult {
  status: number
  stdout: string
}

function run(args: string[]): RunResult {
  try {
    const stdout = execFileSync('pnpm', ['exec', 'tsx', 'scripts/check-pages.ts', ...args], { cwd: packageRoot, encoding: 'utf8' })
    return { status: 0, stdout }
  } catch (e) {
    const err = e as { status: number | null; stdout: string }
    return { status: err.status ?? 1, stdout: err.stdout }
  }
}

function makeBadContentRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-bad-page-'))
  mkdirSync(join(root, 'pages', 'bad-page'), { recursive: true })
  mkdirSync(join(root, 'mocks'), { recursive: true })
  writeFileSync(join(root, 'mocks', 'product.json'), JSON.stringify({ name: '萝卜' }))
  writeFileSync(
    join(root, 'pages', 'bad-page', 'page.json'),
    JSON.stringify({
      id: 'bad-page',
      title: '坏页面夹具',
      dsVersion: '1.0.0',
      template: { type: 'secondary' },
      slots: {
        content: [
          { id: 'a', type: 'DoesNotExist' },
          { id: 'b', type: 'ProductGallery', props: { images: { $mock: 'product.doesNotExist' } } },
        ],
      },
    }),
    'utf8',
  )
  return root
}

describe('check-pages：仓库真实内容', () => {
  it('product-detail 零 E_ 问题，退出码 0', () => {
    const result = run([])
    expect(result.stdout).not.toMatch(/\bE_[A-Z_]+/)
    expect(result.status).toBe(0)
  }, 30000)
})

describe('check-pages：坏页面夹具（--root 指向临时目录，不触碰仓库真实 content）', () => {
  it('报出 E_BLOCK_UNKNOWN 与 E_MOCK_MISSING，逐条带页面 id，退出码 1', () => {
    const result = run(['--root', makeBadContentRoot()])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('E_BLOCK_UNKNOWN')
    expect(result.stdout).toContain('E_MOCK_MISSING')
    expect(result.stdout).toContain('bad-page')
  }, 30000)
})

function makeBadAssetPathRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-bad-asset-'))
  mkdirSync(join(root, 'pages', 'bad-asset'), { recursive: true })
  mkdirSync(join(root, 'assets'), { recursive: true })
  writeFileSync(
    join(root, 'pages', 'bad-asset', 'page.json'),
    JSON.stringify({
      id: 'bad-asset',
      title: '坏资源引用夹具',
      dsVersion: '1.0.0',
      template: { type: 'secondary' },
      slots: {
        content: [{ id: 'a', type: 'ProductGallery', props: { images: [{ $asset: '../../../../../etc/passwd' }] } }],
      },
    }),
    'utf8',
  )
  return root
}

describe('check-pages：$asset 路径穿越夹具（任务 9 fix round 1 #1）', () => {
  it('报出 E_ASSET_PATH，退出码 1', () => {
    const result = run(['--root', makeBadAssetPathRoot()])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('E_ASSET_PATH')
    expect(result.stdout).toContain('bad-asset')
  }, 30000)
})

describe('check-pages：格式错误的 page.json（任务 9 fix round 1 #3）', () => {
  it('中文错误行点名文件，退出码 1，不输出原始 JS 异常堆栈', () => {
    const root = mkdtempSync(join(tmpdir(), 'ddmc-malformed-'))
    mkdirSync(join(root, 'pages', 'broken'), { recursive: true })
    writeFileSync(join(root, 'pages', 'broken', 'page.json'), '{ 这不是合法 JSON', 'utf8')
    const result = run(['--root', root])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('broken')
    expect(result.stdout).not.toContain('at Object')
    expect(result.stdout).not.toContain('SyntaxError')
  }, 30000)
})
