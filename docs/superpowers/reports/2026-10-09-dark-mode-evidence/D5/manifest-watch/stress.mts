// 复现清单监听用例的偶发失败：同一个进程里并行跑 N 份「改清单 → 等新内容」，记录每份的监听事件
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { createServer } from 'vite'
import { MANIFEST_FIELDS_QUERY, manifestFieldsPlugin } from '../../../../../../apps/docs/scripts/manifest-fields-plugin.ts'

const N = Number(process.env.N ?? 20)
const MODE = process.env.MODE ?? 'current'
const entry = (label: string) => [{ name: 'Button', label, layer: 'ui', tokens: [] }]
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function one(i: number) {
  const repo = mkdtempSync(join(tmpdir(), 'ddmc-manifest-watch-'))
  const app = join(repo, 'app')
  mkdirSync(app, { recursive: true })
  mkdirSync(join(repo, 'dist-manifest'))
  const file = join(repo, 'dist-manifest/components.json')
  writeFileSync(file, JSON.stringify(entry('旧名字')))
  const server = await createServer({ root: app, configFile: false, logLevel: 'silent', plugins: [manifestFieldsPlugin()], server: { fs: { allow: [repo] }, middlewareMode: true, hmr: false, ...(MODE === 'nofsevents' ? { watch: { useFsEvents: false } } : {}) } })
  const events: string[] = []
  const t0 = Date.now()
  server.watcher.on('all', (ev, p) => { if (p.includes(repo) || p.includes(basename(repo))) events.push(`${Date.now() - t0}ms ${ev} ${basename(p)}`) })
  server.watcher.on('raw', (ev, p) => { if (String(p).includes(basename(repo))) events.push(`${Date.now() - t0}ms raw:${ev} ${basename(String(p))}`) })
  try {
    const id = `/@fs${file}${MANIFEST_FIELDS_QUERY}`
    const load = async () => ((await server.ssrLoadModule(id)) as { default: { label: string }[] }).default[0]!.label
    if ((await load()) !== '旧名字') throw new Error('first load')
    const isWatched = () => (server.watcher.getWatched()[dirname(file)] ?? []).includes(basename(file))
    for (let k = 0; k < 100 && !isWatched(); k++) await sleep(50)
    if (!isWatched()) return { i, ok: false, why: 'never watched', events }
    events.push(`${Date.now() - t0}ms watched`)
    if (MODE === 'delay') await sleep(Number(process.env.DELAY ?? 1000))
    if (MODE === 'probe') {
      // 量「登记了监听」到「系统层真的收到改动」要多久：每 20ms 把旧内容重写一次，直到收到这个文件的原始事件
      let live = -1
      const onRaw = (_ev: string, p: string) => { if (live < 0 && String(p).endsWith('components.json')) live = Date.now() }
      server.watcher.on('raw', onRaw)
      const start = Date.now()
      while (live < 0 && Date.now() - start < 10000) { writeFileSync(file, JSON.stringify(entry('旧名字'))); await sleep(20) }
      server.watcher.off('raw', onRaw)
      return { i, ok: true, liveAfterMs: live < 0 ? -1 : live - start, events: [] }
    }
    writeFileSync(file, JSON.stringify(entry('新名字')))
    events.push(`${Date.now() - t0}ms wrote`)
    for (let k = 0; k < 50; k++) {
      if ((await load()) === '新名字') return { i, ok: true, events }
      if (MODE === 'rewrite') writeFileSync(file, JSON.stringify(entry('新名字')))
      await sleep(100)
    }
    return { i, ok: false, why: 'stale after 5s', events }
  } finally {
    await server.close()
    rmSync(repo, { recursive: true, force: true })
  }
}

const results = await Promise.all(Array.from({ length: N }, (_, i) => one(i)))
const bad = results.filter((r) => !r.ok)
console.log(`MODE=${MODE} N=${N} 失败 ${bad.length}`)
for (const r of bad.slice(0, 5)) console.log(JSON.stringify(r, null, 1))
const okSample = results.find((r) => r.ok)
if (okSample) console.log('成功样例', JSON.stringify(okSample.events))
if (MODE === 'probe') console.log('系统层生效用时(ms)', results.map((r: any) => r.liveAfterMs).sort((a: number, b: number) => a - b).join(' '))
