// 接手 T2（计划 Step 6.4、P5）：由 classify.txt（逐字节/尺寸分类）与 right-margin.txt（右侧留白筛查）生成 baselines.md 的逐张说明表。
// 每张一行：包、基准名、旧尺寸 → 新尺寸、性质、一句话原因。「性质」把「只是截图容器变宽」与真实的视觉/布局变化分开：
//   仅容器变宽      组件自身渲染不变，只是截图容器（= 视口宽度）由 375 变 390，多出来的是空白
//   随机型的布局变化  组件按设计随设备宽/高变化（整宽变宽、等分重排、等比缩放、整屏 390×844）
//   示例内容变化    示例本身改了（示例容器宽改取 layout.screen.width、占位图按屏宽生成）
//   实现修复        本任务修了实现导致的真实视觉变化（QualityTraceability）
//   已知遗留        不随屏宽变化的写死宽度，归后续任务
// 用法：node t02-baselines-table.mjs <classify.txt> <right-margin.txt>
import { readFileSync } from 'node:fs'

const [classifyPath, marginPath] = process.argv.slice(2)
if (!classifyPath || !marginPath) {
  console.error('用法：node t02-baselines-table.mjs <classify.txt> <right-margin.txt>')
  process.exit(2)
}

const classify = new Map()
for (const line of readFileSync(classifyPath, 'utf8').split('\n')) {
  const m = /^(identical|resized|repainted|added|deleted) (\S+) (\S+) → (\S+)$/.exec(line)
  if (!m) continue
  const [, kind, path, from, to] = m
  const pkg = path.split('/')[1]
  const name = path.split('/').at(-1).replace(/-chromium-darwin\.png$/, '')
  classify.set(`${pkg}/${name}`, { kind, from, to })
}
const margin = new Map()
for (const line of readFileSync(marginPath, 'utf8').split('\n')) {
  const m = /^(stretched|centered|fixed|other)\s+(\S+)\s+\S+\s+右留白 (\d+)→(\d+)（([+-]\d+)）/.exec(line)
  if (m) margin.set(m[2], { cat: m[1], from: Number(m[3]), to: Number(m[4]), delta: m[5] })
}

const WRAPPER = {
  'biz/coupon-card-': 357,
  'biz/mind-belt-': 357,
  'biz/product-card-single-col': 357,
  'biz/product-card-swimlane': 357,
  'biz/product-card-three-col': 115,
  'biz/product-card-': 182,
  'ui/button-primary-xlarge-fullwidth': 320,
}
const WRAPPER_NOTE = { 357: '375 − 2×9 页边距', 182: '双列卡片宽', 115: '三列卡片宽', 320: '通栏按钮示例容器' }
const BIZ_DEMO_SCREEN = new Set([
  'biz/product-info-list-default',
  'biz/search-bar-default',
  'biz/search-bar-without-ai',
  'biz/today-frenzy-default',
  'biz/dingdong-features-default',
  'biz/icon-grid-default',
  'biz/icon-grid-with-indicator',
])
const PROPORTIONAL = {
  'blocks/home-banner-default': '横幅按宽高比缩放（宽 357→372，高 108→112）',
  'blocks/product-gallery-default': '正方形主图随宽度变为 390×390',
  'blocks/product-gallery-minimal': '正方形主图随宽度变为 390×390',
  'blocks/product-waterfall-default': '两列商品卡的图片按列宽等比变高（306→314）',
  'blocks/review-area-default': '晒图按宽度等比变大（340→344）',
  'blocks/rich-text-detail-default': '图文详情长图按宽度等比变高（814→838）',
}

function explain(key, c, mg) {
  const full = c.from === '375x812' && c.to === '390x844'
  if (key === 'blocks/quality-traceability-default')
    return ['实现修复', '卡片原来收缩到内容宽度（375 下约 262 宽、步骤文字挤在一起、标题居中），接手 T2 按 ddds（品控溯源/index.tsx:62、:67）改为整宽减 9px 页边距、标题靠左；另外容器 375→390']
  if (/^blocks\/order-item(-corridor)?-/.test(key))
    return ['已知遗留', '卡片宽度写死 372（order-item.card-width / order-item-corridor.card-width），不随屏宽变化：容器 375→390 后右侧空白多 15；复验收重要-2，由 T11 按 Figma 节点改为 9px 页边距自适应']
  if (key.startsWith('ui/swiper-'))
    return ['示例内容变化', '占位幻灯片宽改取 layout.screen.width（390，高仍 280），整宽轮播里 1:1 显示；轮播本身随容器 375→390 变宽，指示点居中']
  if (key.startsWith('ui/image-viewer-'))
    return ['示例内容变化', '整屏：设备容器 375×812→390×844；占位图改为按 layout.screen 生成的 390×844，文字居中，「关闭」贴新底边']
  if (full) {
    if (key.startsWith('blocks/template-sheet-')) return ['随机型的布局变化', '整屏：半屏骨架的设备容器 375×812→390×844，面板贴新底边（max85 按 844 换算）']
    if (key.startsWith('blocks/template-')) return ['随机型的布局变化', '整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高']
    if (key.startsWith('ui/dialog-')) return ['仅容器变宽', '整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中']
    if (key.startsWith('ui/sheet-')) return ['随机型的布局变化', '整屏：设备容器 375×812→390×844，半屏面板整宽、贴新底边（max85 按 844 换算）']
    if (key.startsWith('ui/toast-')) return ['仅容器变宽', '整屏：设备容器 375×812→390×844，轻提示尺寸不变、在新容器里居中']
    if (key.startsWith('ui/menu-')) return ['仅容器变宽', '整屏：设备容器 375×812→390×844，菜单尺寸不变、仍贴右上角']
    return ['随机型的布局变化', '整屏：设备容器 375×812→390×844']
  }
  if (PROPORTIONAL[key]) return ['随机型的布局变化', PROPORTIONAL[key]]
  if (BIZ_DEMO_SCREEN.has(key)) {
    const tail = mg?.cat === 'fixed' ? '；磁贴是 ddds 的横滑条（74 宽磁贴、间距 6，ddds 叮咚特色.tsx:49-58），内容本身不变宽，右侧空白多 15' : '，内容随之变宽'
    return ['示例内容变化', `示例容器宽由写死的 375 改取 layout.screen.width（390）${tail}`]
  }
  if (!mg) return ['?', '（右侧留白筛查里没有这一张，逐张看）']
  if (mg.cat === 'stretched') return ['随机型的布局变化', '整宽内容随容器 375→390 变宽，高度与内容不变']
  if (mg.cat === 'centered') return ['仅容器变宽', `居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 ${mg.from}→${mg.to}）`]
  if (mg.cat === 'other') return ['随机型的布局变化', `一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 ${mg.from}→${mg.to}）`]
  // fixed
  for (const [prefix, w] of Object.entries(WRAPPER)) {
    if (key.startsWith(prefix)) return ['仅容器变宽', `示例容器写死 ${w} 宽（${WRAPPER_NOTE[w]}），组件不变，右侧空白多 15`]
  }
  if (key === 'blocks/soul-recipe-default') return ['仅容器变宽', '菜谱卡宽 306（soul-recipe.card-width = ddds 灵魂菜谱 index.tsx:45，横滑卡片），右侧空白多 15']
  if (key === 'ui/tabs-vertical') return ['仅容器变宽', '竖向选项卡的轨道与内容宽度固定，右侧空白多 15']
  if (key === 'ui/icon-unknown-fallback') return ['仅容器变宽', '未知图标的回退占位是空白（整张图只有背景），宽 375→390']
  return ['仅容器变宽', '按内容收缩的控件，自身尺寸不变，右侧空白多 15']
}

const rows = []
for (const [key, c] of classify) {
  const [nature, why] = explain(key, c, margin.get(key))
  rows.push({ key, c, nature, why })
}
rows.sort((a, b) => a.key.localeCompare(b.key))

const count = new Map()
for (const r of rows) count.set(`${r.key.split('/')[0]} ${r.nature}`, (count.get(`${r.key.split('/')[0]} ${r.nature}`) ?? 0) + 1)
console.log('| 包 | 性质 | 张数 |')
console.log('|---|---|---|')
for (const [k, n] of [...count].sort()) {
  const [pkg, nature] = k.split(' ')
  console.log(`| ${pkg} | ${nature} | ${n} |`)
}
console.log('')
console.log('| # | 基准 | 分类 | 旧 → 新 | 性质 | 原因 |')
console.log('|---|---|---|---|---|---|')
rows.forEach((r, i) => {
  console.log(`| ${i + 1} | \`${r.key}\` | ${r.c.kind} | ${r.c.from} → ${r.c.to} | ${r.nature} | ${r.why} |`)
})
