// check-pages 脚本测试（任务 9，裁决 1）：用 `pnpm exec tsx` 在纯 node 环境跑真实脚本
// （不是在 Vitest 里 import 它的函数）——这样才能同时验证行为与"脚本本身不经过 Vite 也能跑"
// （node 安全），做法与 test/node-safe-core.test.ts、blocks 包的 node-safe-contracts.test.ts 一致。
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// D7（final-fix）：见 test/content.test.ts 顶部注释——同样的"创建时登记、afterEach 统一清理"做法。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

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
  const root = mkTmp('ddmc-bad-page-')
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
  const root = mkTmp('ddmc-bad-asset-')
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

function makeMismatchedPageIdRoot(): string {
  const root = mkTmp('ddmc-bad-page-id-')
  mkdirSync(join(root, 'pages', 'real-dir-name'), { recursive: true })
  writeFileSync(
    join(root, 'pages', 'real-dir-name', 'page.json'),
    JSON.stringify({
      id: 'a-totally-different-id',
      title: '目录名与 id 不一致的夹具',
      dsVersion: '1.0.0',
      template: { type: 'secondary' },
      slots: { content: [] },
    }),
    'utf8',
  )
  return root
}

describe('check-pages：页面 id 必须与目录名一致（final-fix D6，新增 E_PAGE_ID）', () => {
  it('page.json 里的 id 与所在目录名不一致时报 E_PAGE_ID，退出码 1，带目录名与声明的 id', () => {
    const result = run(['--root', makeMismatchedPageIdRoot()])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('E_PAGE_ID')
    expect(result.stdout).toContain('real-dir-name')
    expect(result.stdout).toContain('a-totally-different-id')
  }, 30000)

  it('id 与目录名一致时不报 E_PAGE_ID（仓库真实的 product-detail 已经满足）', () => {
    const result = run([])
    expect(result.stdout).not.toContain('E_PAGE_ID')
  }, 30000)
})

describe('check-pages：格式错误的 page.json（任务 9 fix round 1 #3）', () => {
  it('中文错误行点名文件，退出码 1，不输出原始 JS 异常堆栈', () => {
    const root = mkTmp('ddmc-malformed-')
    mkdirSync(join(root, 'pages', 'broken'), { recursive: true })
    writeFileSync(join(root, 'pages', 'broken', 'page.json'), '{ 这不是合法 JSON', 'utf8')
    const result = run(['--root', root])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('broken')
    expect(result.stdout).not.toContain('at Object')
    expect(result.stdout).not.toContain('SyntaxError')
  }, 30000)
})

// 接手整修 B 第 1 项（T15 修复报告疑虑 2）：只弹 toast 的事件绑定（P9）此前只由 no-toast-only.test.ts 扫仓库页面，
// check:pages 不查——T15 生成的页面里有「已加入购物车」「签到成功，积分 +5」这类只弹 toast 的绑定照样通过。现在 validatePage 报 E_TOAST_ONLY，
// check:pages 对 --root 指向的任意内容目录都查。夹具里一页只弹 toast、一页 toast 伴随 navigate，只有前一页报错。
describe('check-pages：只弹 toast 的事件绑定（接手整修 B，新增 E_TOAST_ONLY）', () => {
  it('只弹 toast 的页面报 E_TOAST_ONLY（带页面 id 与绑定位置），toast 伴随 navigate 的页面不报，退出码 1', () => {
    const root = mkTmp('ddmc-toast-only-')
    mkdirSync(join(root, 'mocks'), { recursive: true })
    const page = (id: string, on: unknown) => ({
      id,
      title: '只弹 toast 夹具',
      dsVersion: '0.1.0',
      template: { type: 'secondary', on },
      slots: { content: [] },
    })
    for (const [id, on] of [
      ['toast-only', { back: [{ action: 'toast', text: '已返回' }] }],
      ['toast-with-navigate', { back: [{ action: 'navigate', to: 'home' }, { action: 'toast', text: '返回首页' }] }],
    ] as const) {
      mkdirSync(join(root, 'pages', id), { recursive: true })
      writeFileSync(join(root, 'pages', id, 'page.json'), JSON.stringify(page(id, on)), 'utf8')
    }
    const result = run(['--root', root])
    expect(result.status).toBe(1)
    const lines = result.stdout.split('\n').filter((l) => /\bE_[A-Z_]+/.test(l))
    expect(lines).toEqual([expect.stringMatching(/^toast-only {2}E_TOAST_ONLY {2}\/template\/on\/back {2}/)])
  }, 30000)
})
