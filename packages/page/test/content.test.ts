// loadContent(root) 测试（任务 9）：读 <root>/mocks/*.json 进 mocks（键为文件名去扩展名），
// assetUrl 检查 <root>/assets/<path> 是否存在，存在则返回相对路径 "assets/<path>"，否则 undefined。
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content-node.js'

function makeContentRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-content-'))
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
    const root = mkdtempSync(join(tmpdir(), 'ddmc-content-empty-'))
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
