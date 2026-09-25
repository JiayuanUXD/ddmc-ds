// loadContent(root) 测试（任务 9）：读 <root>/mocks/*.json 进 mocks（键为文件名去扩展名），
// assetUrl 检查 <root>/assets/<path> 是否存在，存在则返回相对路径 "assets/<path>"，否则 undefined。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '@ddmc-ds/page/node'

// D7（final-fix）：每个 mkdtempSync 都要有配对的清理，否则每次跑测试都会在系统临时目录下留一个
// 不会自己消失的目录，日积月累成百上千个。用一个模块级数组记录本文件创建过的每一个临时目录，
// afterEach 逐个删除——不依赖某个具体测试自己记得清理，新增用例只要通过 mkTmp() 创建就自动被覆盖。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function makeContentRoot(): string {
  const root = mkTmp('ddmc-content-')
  mkdirSync(join(root, 'mocks'), { recursive: true })
  mkdirSync(join(root, 'assets', 'product'), { recursive: true })
  writeFileSync(join(root, 'mocks', 'product.json'), JSON.stringify({ gallery: { totalCount: 5 } }))
  writeFileSync(join(root, 'mocks', 'promo.json'), JSON.stringify({ rows: [{ title: '活动' }] }))
  writeFileSync(join(root, 'assets', 'product', 'radish-main.jpg'), 'fake-image-bytes')
  return root
}

describe('loadContent', () => {
  it('读取 mocks 目录下每个 JSON 文件，键为文件名（不含扩展名）', () => {
    const content = loadContent(makeContentRoot())
    expect(content.mocks.product).toEqual({ gallery: { totalCount: 5 } })
    expect(content.mocks.promo).toEqual({ rows: [{ title: '活动' }] })
  })

  it('assetUrl：文件存在时返回相对路径 "assets/<path>"', () => {
    const content = loadContent(makeContentRoot())
    expect(content.assetUrl('product/radish-main.jpg')).toBe('assets/product/radish-main.jpg')
  })

  it('assetUrl：文件不存在时返回 undefined', () => {
    const content = loadContent(makeContentRoot())
    expect(content.assetUrl('product/does-not-exist.jpg')).toBeUndefined()
  })

  it('mocks/assets 目录不存在时不抛异常：mocks 为空对象，assetUrl 一律 undefined', () => {
    const root = mkTmp('ddmc-content-empty-')
    const content = loadContent(root)
    expect(content.mocks).toEqual({})
    expect(content.assetUrl('x.jpg')).toBeUndefined()
  })

  it('忽略 mocks 目录下的非 .json 文件', () => {
    const root = makeContentRoot()
    writeFileSync(join(root, 'mocks', 'README.md'), '# 说明')
    const content = loadContent(root)
    expect(Object.keys(content.mocks).sort()).toEqual(['product', 'promo'])
  })
})

describe('loadContent：assetUrl 拒绝路径穿越（任务 9 fix round 1 #1）', () => {
  it.each([['../package.json'], ['/etc/passwd'], ['product/../../x']])('%s 返回 undefined，不是一个真实路径', (unsafePath) => {
    const content = loadContent(makeContentRoot())
    expect(content.assetUrl(unsafePath)).toBeUndefined()
  })

  it('真实存在于 content/assets 之外、且穿越后确实存在的文件也拿不到（不是因为文件不存在才被拒绝）', () => {
    const root = makeContentRoot()
    // 仓库根目录下真实存在 package.json；'../package.json' 从 <root>/assets 出发能穿越到它，
    // 证明拒绝是路径安全检查生效，不是因为目标文件恰好不存在
    const content = loadContent(root)
    expect(content.assetUrl('../../package.json')).toBeUndefined()
  })

  it('resolve 之后仍必须落在 assets 目录内部（trailing separator 防止 assets-evil 这类同前缀兄弟目录误判）', () => {
    const root = makeContentRoot()
    mkdirSync(join(root, 'assets-evil'), { recursive: true })
    writeFileSync(join(root, 'assets-evil', 'x.jpg'), 'evil')
    const content = loadContent(root)
    // 不含 .. 段、不是绝对路径，但字符串前缀会撞上 "assets"："assets-evil" 不能被当作 assets 目录本身
    expect(content.assetUrl('../assets-evil/x.jpg')).toBeUndefined()
  })
})
