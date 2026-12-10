// 清单插件（scripts/manifest-fields-plugin.ts）：清单改为运行时加载的 docs-manifest.json。
// - pickManifestFields 只留文档站用到的字段；
// - buildManifestPayload：没有清单文件时 available 为 false，有就合并两份；
// - 开发服务器：中间件每次请求实时读文件，重新生成清单后刷新就是新内容；一启动就把两份清单加进监听。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import { buildManifestPayload, MANIFEST_ASSET_NAME, manifestFieldsPlugin, pickManifestFields } from '../scripts/manifest-fields-plugin.js'

const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const fullEntry = (label: string, name = 'Button') => ({
  name,
  label,
  layer: 'ui',
  version: '1.0.0',
  rules: '# Button 使用规则\n\n正文',
  propsSchema: { type: 'object' },
  variants: [{ name: 'primary' }],
  tokens: [{ path: 'color.text.primary', label: '主要文字', cssVar: '--color-text-primary', extra: 1 }],
})

function makeRepo() {
  const repo = mkdtempSync(join(tmpdir(), 'ddmc-manifest-'))
  temps.push(repo)
  const app = join(repo, 'app')
  mkdirSync(app, { recursive: true })
  mkdirSync(join(repo, 'dist-manifest'))
  return { repo, app, dir: join(repo, 'dist-manifest') }
}

describe('pickManifestFields', () => {
  it('只留 name、label、layer 与 tokens 的 path、label、cssVar', () => {
    expect(pickManifestFields([fullEntry('按钮')] as never)).toEqual([
      { name: 'Button', label: '按钮', layer: 'ui', tokens: [{ path: 'color.text.primary', label: '主要文字', cssVar: '--color-text-primary' }] },
    ])
  })
})

describe('buildManifestPayload', () => {
  it('没有清单文件：available 为 false', () => {
    const { dir } = makeRepo()
    expect(buildManifestPayload(dir)).toEqual({ available: false, entries: [] })
  })

  it('合并两份清单并裁掉多余字段', () => {
    const { dir } = makeRepo()
    writeFileSync(join(dir, 'components.json'), JSON.stringify([fullEntry('按钮')]))
    writeFileSync(join(dir, 'blocks.json'), JSON.stringify([fullEntry('楼层', 'Floor')]))
    const payload = buildManifestPayload(dir)
    expect(payload.available).toBe(true)
    expect(payload.entries.map((e) => e.name)).toEqual(['Button', 'Floor'])
    expect(JSON.stringify(payload)).not.toMatch(/rules|propsSchema|variants/)
  })
})

describe('开发服务器', () => {
  it('一启动就盯着两份清单，请求 /docs-manifest.json 每次读最新内容', { timeout: 20000 }, async () => {
    const { repo, app, dir } = makeRepo()
    writeFileSync(join(dir, 'components.json'), JSON.stringify([fullEntry('旧名字')]))
    writeFileSync(join(dir, 'blocks.json'), JSON.stringify([]))
    const server = await createServer({
      root: app,
      configFile: false,
      logLevel: 'silent',
      plugins: [manifestFieldsPlugin({ manifestDir: dir })],
      server: { fs: { allow: [repo] }, port: 0, hmr: false },
    })
    try {
      await server.listen()
      const base = server.resolvedUrls!.local[0]!
      const watched = () => server.watcher.getWatched()[dir] ?? []
      await expect.poll(watched, { timeout: 5000, interval: 50 }).toEqual(expect.arrayContaining(['components.json', 'blocks.json']))
      const load = async () => ((await (await fetch(`${base}${MANIFEST_ASSET_NAME}`)).json()) as { entries: { label: string }[] }).entries[0]!.label
      expect(await load()).toBe('旧名字')
      writeFileSync(join(dir, 'components.json'), JSON.stringify([fullEntry('新名字')]))
      expect(await load()).toBe('新名字')
    } finally {
      await server.close()
    }
  })
})
