// 清单裁字段插件（跟进计划 F6；F6 评审 Important 1、Minor 2、3）：scripts/manifest-fields-plugin.ts。
// - pickManifestFields 只留文档站用到的字段；
// - 查询后缀只有一个出处（MANIFEST_FIELDS_QUERY），src/data/manifest.ts 的 glob 里写的字面量要与它相同（glob 的参数必须是字面量，引用不了常量）；
// - 开发服务器：清单文件在项目根之外（dist-manifest/ 在仓库根，项目根是 apps/docs），load 钩子读它时要登记为监视文件，重新生成清单后模块失效、
//   再请求拿到新内容。F6 第一版漏了这一步（评审在 Vite 8.3.0 上实测：没有 change 事件，一直是旧内容）。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import { MANIFEST_FIELDS_QUERY, manifestFieldsPlugin, pickManifestFields } from '../scripts/manifest-fields-plugin.js'

const MANIFEST_SOURCE = fileURLToPath(new URL('../src/data/manifest.ts', import.meta.url))

const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const fullEntry = (label: string) => ({
  name: 'Button',
  label,
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '按钮',
  source: 'packages/ui/src/button',
  rules: '# Button 使用规则\n\n正文',
  propsSchema: { type: 'object' },
  variants: [{ name: 'primary' }],
  tokens: [{ path: 'color.text.primary', label: '主要文字', cssVar: '--color-text-primary', extra: 1 }],
})

describe('pickManifestFields', () => {
  it('只留 name、label、layer 与 tokens 的 path、label、cssVar', () => {
    expect(pickManifestFields([fullEntry('按钮')] as never)).toEqual([
      { name: 'Button', label: '按钮', layer: 'ui', tokens: [{ path: 'color.text.primary', label: '主要文字', cssVar: '--color-text-primary' }] },
    ])
  })
})

describe('查询后缀只有一个出处', () => {
  it('src/data/manifest.ts 的两条 glob 用的查询后缀与 MANIFEST_FIELDS_QUERY 相同', () => {
    const queries = [...readFileSync(MANIFEST_SOURCE, 'utf8').matchAll(/query:\s*'([^']+)'/g)].map((m) => m[1])
    expect(queries).toEqual([MANIFEST_FIELDS_QUERY, MANIFEST_FIELDS_QUERY])
  })
})

describe('开发服务器：重新生成清单后拿到新内容', () => {
  it(
    '项目根之外的 dist-manifest/components.json 改了以后，带查询后缀的模块失效，再请求是新内容',
    async () => {
      const repo = mkdtempSync(join(tmpdir(), 'ddmc-manifest-watch-'))
      temps.push(repo)
      const app = join(repo, 'app')
      mkdirSync(app, { recursive: true })
      mkdirSync(join(repo, 'dist-manifest'))
      const manifestFile = join(repo, 'dist-manifest/components.json')
      writeFileSync(manifestFile, JSON.stringify([fullEntry('旧名字')]))
      const server = await createServer({
        root: app,
        configFile: false,
        logLevel: 'silent',
        plugins: [manifestFieldsPlugin()],
        server: { fs: { allow: [repo] }, middlewareMode: true, hmr: false },
      })
      try {
        const id = `/@fs${manifestFile}${MANIFEST_FIELDS_QUERY}`
        const load = async () => ((await server.ssrLoadModule(id)) as { default: { label: string }[] }).default[0]!.label
        expect(await load()).toBe('旧名字')
        // 先等文件进了监听列表：插件的 load 里 addWatchFile 登记了它（被测的行为；不登记的话，项目根之外的文件没人盯）
        const isWatched = () => (server.watcher.getWatched()[dirname(manifestFile)] ?? []).includes(basename(manifestFile))
        await expect.poll(isWatched, { timeout: 5000, interval: 50 }).toBe(true)
        // 再改文件，每轮没看到新内容就把同样的新内容再写一次（组件暗黑模式 D5 查明的偶发失败原因）：macOS 上 Vite 自带的 chokidar 用 FSEvents，
        // 登记时 getWatched 立刻有了这个文件，系统层的事件流却在 fsevents 自己的线程上稍后才启动；在那之前写的改动不产生事件，之后又没有别的改动，
        // 模块就一直不失效。机器忙时实测（D5 报告）：登记完马上只写一次，30 次里 16 次等不到新内容；改用 fs.watch（useFsEvents: false）或晚 1 秒再写都是 0 次。
        // 「看到新内容之前再写一次」等于事件流生效之后又改了一次，与真实场景一致（开发服务器开着、过一阵才重新生成清单）；插件没登记监听时怎么写都收不到事件，
        // 用例照样失败。每轮间隔 100ms，大于 chokidar 对同一文件 change 事件的 50ms 节流
        const fresh = JSON.stringify([fullEntry('新名字')])
        writeFileSync(manifestFile, fresh)
        await expect
          .poll(
            async () => {
              const label = await load()
              if (label !== '新名字') writeFileSync(manifestFile, fresh)
              return label
            },
            { timeout: 5000, interval: 100 },
          )
          .toBe('新名字')
      } finally {
        await server.close()
      }
    },
    20000,
  )
})
