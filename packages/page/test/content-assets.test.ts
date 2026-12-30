// 接手 T9（复验收 §3 C3：101 件未引用资产、29 件旧素材归档、图不对题；计划 Task 9 Step 1）：content/assets 的三条守卫。
// 1. 每个图片文件都被某个页面用到：对 content/pages/*/page.json 逐个 collectContentRefs(config, mocks)（与导出插件、运行时同一套收集逻辑），
//    取并集；没有被任何页面用到的图片必须为空——用不上的素材不入库（楼层自己的固定装饰放在楼层目录的 assets/ 里，不放这里）。
// 2. 每个图片文件都在 content/assets/PROVENANCE.json 里有条目，条目也都对应真实文件（形状见计划 Task 9 Interfaces）：
//    { source: 「Figma <文件 key> <节点 id>」或 null, renderedAt: null, subject: 图片内容（装饰图写 null） }。
//    2026-10-09 与旧仓库解耦：原来 source 写旧仓库的源文件路径、renderedAt 写旧仓库的渲染位置（文件:行）；现在 source 能对上
//    Figma 节点的写节点，对不上的写 null；renderedAt 只剩 null（旧仓库的渲染位置不再记录）。「每个文件都登记」与「图文对应」两条不变。
// 3. 图文对应：递归遍历全部 mock，凡是 { image: { $asset: p }, title } 形状的条目，若 PROVENANCE[p].subject 非空，title 必须包含 subject
//    （例：cart/product-yuanqi.png 是元气森林气泡水，配「崇明生态草莓」的标题就算图不对题）。灵魂菜谱的封面字段叫 cover（{ cover: { $asset }, title }），
//    同样检查。
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content-node.js'
import { collectContentRefs } from '../src/refs.js'

const CONTENT_ROOT = fileURLToPath(new URL('../../../content', import.meta.url))
const ASSETS_DIR = join(CONTENT_ROOT, 'assets')
const PAGES_DIR = join(CONTENT_ROOT, 'pages')
const PROVENANCE_FILE = join(ASSETS_DIR, 'PROVENANCE.json')
const IMAGE = /\.(png|jpe?g|svg|webp)$/i
// 疯抢文件及本次复用素材节点已登记在 tools/structure/test/fixtures/figma-verified-nodes.json。
const FIGMA_NODE = /^Figma (?:lcSmcl6cIywyLdfegvwEhl|kg8BrTDjJGfN7IAevwiTUS|AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B|Bn9R2vKLyTWAeYNxGyODhq|fucM4mOhsEJgHxHLEqcnhd|SqyZjJ4dOJ6cPnzsD5iDFP|qnVwwUMzep6qH9JTRcfC4m|usBvCSYldbv2uJ3lINQbgm) I?\d+:\d+/

interface Provenance {
  source: string | null
  renderedAt: null
  subject: string | null
}

function walkFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

const imageFiles = walkFiles(ASSETS_DIR)
  .filter((f) => IMAGE.test(f))
  .map((f) => relative(ASSETS_DIR, f).split(sep).join('/'))
  .sort()

const { mocks } = loadContent(CONTENT_ROOT)

const pageIds = readdirSync(PAGES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

function loadProvenance(): Record<string, Provenance> {
  return JSON.parse(readFileSync(PROVENANCE_FILE, 'utf8')) as Record<string, Provenance>
}

/** 递归找出 { image | cover: { $asset }, title } 形状的条目，返回 [mock 内路径, 资产路径, 标题] */
function imageTitlePairs(node: unknown, path: string, out: [string, string, string][]): void {
  if (Array.isArray(node)) {
    node.forEach((item, i) => imageTitlePairs(item, `${path}[${i}]`, out))
    return
  }
  if (!node || typeof node !== 'object') return
  const record = node as Record<string, unknown>
  for (const field of ['image', 'cover']) {
    const image = record[field] as { $asset?: unknown } | undefined
    if (image && typeof image === 'object' && typeof image.$asset === 'string' && typeof record.title === 'string') {
      out.push([`${path}.${field}`, image.$asset, record.title])
    }
  }
  for (const [key, value] of Object.entries(record)) imageTitlePairs(value, `${path}.${key}`, out)
}

describe('content/assets：每件图片都被页面用到、都有出处、图文对应（接手 T9，复验收 §3 C3）', () => {
  it('扫到了图片与页面（防止路径写错让守卫空转）', () => {
    expect(imageFiles.length).toBeGreaterThan(0)
    expect(pageIds).toEqual(expect.arrayContaining(['home', 'product-detail', 'category', 'cart', 'profile', 'checkout', 'order-detail']))
  })

  it('每个图片文件都被某个页面引用（content/pages/*/page.json 经 collectContentRefs 的并集）', () => {
    const used = new Set<string>()
    for (const id of pageIds) {
      const config = JSON.parse(readFileSync(join(PAGES_DIR, id, 'page.json'), 'utf8')) as unknown
      for (const asset of collectContentRefs(config, mocks).assets) used.add(asset)
    }
    expect(imageFiles.filter((f) => !used.has(f))).toEqual([])
  })

  it('每个图片文件都在 PROVENANCE.json 里有条目，条目都对应真实文件，字段形状正确', () => {
    const provenance = loadProvenance()
    expect(imageFiles.filter((f) => !(f in provenance)), '缺出处的图片').toEqual([])
    expect(Object.keys(provenance).filter((p) => !imageFiles.includes(p)), '没有对应文件的条目').toEqual([])
    for (const [path, entry] of Object.entries(provenance)) {
      expect(entry.source === null || FIGMA_NODE.test(entry.source), `${path}.source 要么 null，要么「Figma <文件 key> <节点 id>」：${entry.source}`).toBe(true)
      expect(entry.renderedAt, `${path}.renderedAt 只能是 null（旧仓库的渲染位置不再记录）`).toBeNull()
      expect(entry.subject === null || (typeof entry.subject === 'string' && entry.subject.length > 0), `${path}.subject`).toBe(true)
    }
  })

  it('mock 里 { image | cover: { $asset }, title } 的条目：PROVENANCE 写了图片内容（subject）的，标题必须包含它', () => {
    const provenance = loadProvenance()
    const pairs: [string, string, string][] = []
    for (const [name, value] of Object.entries(mocks)) imageTitlePairs(value, name, pairs)
    expect(pairs.length, '至少扫到一条带图片的条目').toBeGreaterThan(0)
    const mismatched = pairs
      .filter(([, asset, title]) => {
        const subject = provenance[asset]?.subject
        return subject != null && !title.includes(subject)
      })
      .map(([path, asset, title]) => `${path}：图 ${asset}（${provenance[asset]?.subject}）配标题「${title}」`)
    expect(mismatched).toEqual([])
  })
})
