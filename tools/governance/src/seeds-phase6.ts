// 阶段 6：组件暗黑模式（docs/superpowers/plans/2026-10-09-dark-mode.md）的待确认项，D1 登记。
//
// 设计依据是设计负责人给的 Figma「暗黑模式」文件里的配色方案（白天/夜间颜色对照表与规则）；对照表没有直接给出、由执行方推出或
// 推不出的夜间取值，都要等设计负责人认可。两项都按 P7 写现状、选项、建议、决定前的做法：
// - tokens.darkPalette：新登记的暗色原始色，按对照表取夜间值的设计变量（白天 → 夜间），以及 D2 按夜间设计稿取夜间值的组件值；
// - tokens.darkDerived：对照表里没有的夜间取值——按规则推出的，与推不出、先取最接近规则的取值（或暂保留浅色取值）的，逐条带理由。
//
// 与阶段 1 的 tokens.provisional 一样是动态项：detail 每次从源文件（组件与语义层的 *.dark.json，按 $extensions["com.ddmc"].darkBasis
// 分类）与构建产物（packages/tokens/dist/tokens.json，解析后的取值）重新生成，digest 按 detail 计算——D2 给组件值补夜间取值、或改了
// 任何一条夜间取值却没重跑 `pnpm governance seed --phase 6`，tools/governance/test/repo-drift.test.ts 会报漂移。
// app 层级的 *.dark.json（文档站外壳的 docs.dark.json）不算：它们不是设计变量全量，不进治理（与 tokens.provisional 的口径一致）。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTokenManifest, type TokenEntry } from '@ddmc-ds/tokens/manifest'
import { computeItemDigest } from './digest.js'
import type { PendingItem } from './pending.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const TOKENS_SRC = 'packages/tokens/src'
const TOKENS_MANIFEST = 'packages/tokens/dist/tokens.json'
/** 设计依据：Figma「暗黑模式」文件里的配色方案组件实例 */
const DARK_SPEC = 'Figma J8ggVhfJYKHceGctw21hOo 7256:28010'
const DARK_FILE_KEY = 'J8ggVhfJYKHceGctw21hOo'
const REF = 'packages/tokens/README.md'
/** Icon 组件的 SVG 源文件目录（组件暗黑模式 D3：换成 currentColor 之后仍写死颜色的图标进 tokens.darkDerived） */
const ICON_SVG_DIR = 'packages/ui/src/icon/svg'

/**
 * 夜间取值的依据：对照表（spec）、夜间设计稿（design，D2 起：色板对比 7768:8135 与各业务页的夜间稿，只用于组件值）、
 * 按对照表的规则推出（rule）、推不出而先取最接近规则的取值或暂保留浅色取值（unresolved）
 */
export type DarkBasis = 'spec' | 'design' | 'rule' | 'unresolved'
const BASES: readonly DarkBasis[] = ['spec', 'design', 'rule', 'unresolved']

export interface DarkSourceEntry {
  path: string
  /** 相对仓库根 */
  file: string
  basis: DarkBasis
  /** 夜间取值的原始写法（别名保留原样） */
  darkRaw: unknown
  /** 白天取值的原始写法（同一路径在浅色源文件里的写法） */
  lightRaw: unknown
  description: string
  /** 白天取值在对照表里有、故意没照它取时，被偏离的那一行（如 "#FFFFFF → #1F1F1F"，源文件的 darkSpecOverride） */
  specOverride?: string
  /** 夜间稿另有取值、按「对照表与规则优先」没照它取时，夜间稿的节点与取值（如 "6009:20832 #515151"，源文件的 darkDesignOverride；D2 评审修复） */
  designOverride?: string
}

type Leaf = { $value: unknown; $description?: string; $extensions?: { 'com.ddmc'?: { darkBasis?: unknown; darkSpecOverride?: unknown; darkDesignOverride?: unknown } } }

function leaves(file: string): Map<string, Leaf> {
  const out = new Map<string, Leaf>()
  const walk = (node: unknown, prefix: string[]): void => {
    if (!node || typeof node !== 'object') return
    if ('$value' in (node as Record<string, unknown>)) {
      out.set(prefix.join('.'), node as Leaf)
      return
    }
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) if (!k.startsWith('$')) walk(v, [...prefix, k])
  }
  walk(JSON.parse(readFileSync(file, 'utf8')), [])
  return out
}

function listDarkFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listDarkFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.dark.json')) out.push(full)
  }
  return out.sort()
}

/** <名>.dark.json 对应的浅色源文件：<名>.light.json，没有就是 <名>.json */
function lightFileOf(darkFile: string): string {
  const stem = basename(darkFile).replace(/\.dark\.json$/, '')
  const candidates = [join(dirname(darkFile), `${stem}.light.json`), join(dirname(darkFile), `${stem}.json`)]
  const found = candidates.find((f) => existsSync(f))
  if (!found) throw new Error(`找不到 ${darkFile} 对应的浅色源文件（${candidates.join(' 或 ')}）`)
  return found
}

/** 组件与语义层（含原始色层，如果以后有）全部 *.dark.json 的条目；缺依据（darkBasis）或依据不认识时报中文错误 */
export function loadDarkSourceEntries(root: string = REPO_ROOT): DarkSourceEntry[] {
  const out: DarkSourceEntry[] = []
  for (const tier of ['primitive', 'semantic', 'component']) {
    for (const darkFile of listDarkFiles(join(root, TOKENS_SRC, tier))) {
      const light = leaves(lightFileOf(darkFile))
      for (const [path, leaf] of leaves(darkFile)) {
        const basis = leaf.$extensions?.['com.ddmc']?.darkBasis
        if (typeof basis !== 'string' || !(BASES as readonly string[]).includes(basis)) {
          throw new Error(
            `${relative(root, darkFile)} 里 ${path} 的夜间取值没有标依据：$extensions["com.ddmc"].darkBasis 应该是 ${BASES.join('、')} 之一，实际是 ${JSON.stringify(basis)}`,
          )
        }
        out.push({
          path,
          file: relative(root, darkFile),
          basis: basis as DarkBasis,
          darkRaw: leaf.$value,
          lightRaw: light.get(path)?.$value,
          description: leaf.$description ?? '',
          ...(typeof leaf.$extensions?.['com.ddmc']?.darkSpecOverride === 'string' ? { specOverride: leaf.$extensions['com.ddmc'].darkSpecOverride } : {}),
          ...(typeof leaf.$extensions?.['com.ddmc']?.darkDesignOverride === 'string' ? { designOverride: leaf.$extensions['com.ddmc'].darkDesignOverride } : {}),
        })
      }
    }
  }
  return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

/** 取值的文字写法：颜色原样；渐变写成「渐变 色标 位置、色标 位置」 */
function formatValue(v: unknown): string {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return `渐变 ${v.map((s: { color: string; position: number }) => `${s.color} ${Math.round(s.position * 100 * 1e6) / 1e6}%`).join('、')}`
  return JSON.stringify(v)
}

/** 「浅色 X（别名）→ 夜间 Y（别名）」：别名只在原始写法是别名时写 */
function transition(entry: DarkSourceEntry, manifestEntry: TokenEntry): string {
  const lightValue = manifestEntry.modes?.light ?? manifestEntry.value
  const darkValue = manifestEntry.modes?.dark ?? manifestEntry.value
  const alias = (raw: unknown) => (typeof raw === 'string' && raw.startsWith('{') ? raw : undefined)
  const lightAlias = alias(entry.lightRaw)
  const darkAlias = alias(entry.darkRaw)
  const lightPart = lightAlias ? `${formatValue(lightValue)}（${lightAlias}）` : `${formatValue(lightValue)} `
  const darkPart = darkAlias ? `${formatValue(darkValue)}（${darkAlias}）` : formatValue(darkValue)
  return `浅色 ${lightPart}→ 夜间 ${darkPart}`
}

/** 没照对照表或夜间稿取的，在 detail 那一行写出被偏离的取值：「（对照表有 X，没照它取）」「（夜间稿 节点 是 取值，没照它取）」 */
function overrideNotes(e: DarkSourceEntry): string {
  const spec = e.specOverride ? `（对照表有 ${e.specOverride}，没照它取）` : ''
  const design = e.designOverride ? `（夜间稿 ${e.designOverride.replace(' ', ' 是 ')}，没照它取）` : ''
  return spec + design
}

/**
 * Icon 里换成 currentColor 之后仍写死、又看得见的颜色（组件暗黑模式 D3，主会话补充说明裁定 5）：Icon 组件只把 SVG 里的十六进制
 * fill/stroke 换成 currentColor（packages/ui/src/icon/Icon.tsx 的 toCurrentColor），剩下的具名颜色夜间不会跟着变。
 * 不算的两种：<mask> 里定义遮罩形状用的颜色（不画出来），只有填充、围不出面积的线段（M x y V/H n Z，画不出像素）。
 * 与 packages/ui/test/icon-dark.test.tsx 的扫描是同一个判断，两边结论一致（那边钉住名单）。
 */
export interface FixedColorIcon {
  name: string
  sizes: string[]
  /** 「颜色（填充 / 描边）」 */
  colors: string[]
}

export function iconsWithFixedColors(root: string = REPO_ROOT): FixedColorIcon[] {
  const dir = join(root, ICON_SVG_DIR)
  if (!existsSync(dir)) return []
  const stripMasks = (svg: string): string => {
    let out = svg
    for (;;) {
      const next = out.replace(/<mask\b[^>]*>(?:(?!<mask\b)[\s\S])*?<\/mask>/g, '')
      if (next === out) return out
      out = next
    }
  }
  const byName = new Map<string, { sizes: string[]; colors: Set<string> }>()
  for (const name of readdirSync(dir).sort()) {
    const sub = join(dir, name)
    if (!existsSync(sub)) continue
    for (const file of readdirSync(sub).filter((f) => f.endsWith('.svg')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))) {
      const raw = readFileSync(join(sub, file), 'utf8')
      // 与 Icon 对齐：原始 Cart 与 Coupon Close 素材的 white 是单色前景，渲染时跟随 currentColor。
      const themed = ['Cart', 'Coupon Close'].includes(name) ? raw.replace(/(fill|stroke)="white"/g, '$1="currentColor"') : raw
      const svg = stripMasks(themed.replace(/(fill|stroke)="#[0-9A-Fa-f]{3,8}"/g, '$1="currentColor"'))
      const colors = new Set<string>()
      for (const m of svg.matchAll(/<(\w+)\b([^>]*)>/g)) {
        const [, tag, attrs] = m
        for (const a of attrs!.matchAll(/\b(fill|stroke)="([^"]+)"/g)) {
          const [, prop, value] = a
          if (value === 'none' || value === 'currentColor' || value!.startsWith('url(')) continue
          const d = /\bd="([^"]*)"/.exec(attrs!)?.[1]?.trim()
          if (prop === 'fill' && tag === 'path' && d !== undefined && /^M\s*[-\d.]+[\s,]+[-\d.]+\s*[HV]\s*[-\d.]+\s*Z?$/i.test(d)) continue
          colors.add(`${value}（${prop === 'fill' ? '填充' : '描边'}）`)
        }
      }
      if (colors.size === 0) continue
      const entry = byName.get(name) ?? { sizes: [], colors: new Set<string>() }
      entry.sizes.push(file.replace(/\.svg$/, ''))
      for (const c of colors) entry.colors.add(c)
      byName.set(name, entry)
    }
  }
  return [...byName].map(([name, e]) => ({ name, sizes: e.sizes, colors: [...e.colors].sort() })).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

/** 写死颜色的图标的处理理由（按图标名）；扫出来却不在这里的，理由写「待核对」——以后新增图标时会在 detail 里显出来 */
const FIXED_COLOR_ICON_REASONS: Record<string, string> = {
  'Close filled': 'Figma fucM4mOhsEJgHxHLEqcnhd 8451:89352 的灰底白叉原图，灰底跟随 currentColor，白叉用于在灰底上辨识关闭操作，暂保留原图等待设计负责人确认夜间表现',
  'like-filled':
    `大拇指中间那道白色描边是图标自带的分隔线；Figma ${DARK_FILE_KEY} 里没有这个图标的夜间版（商详评价区点赞后的图标 3210:6822 是橙色渐变、中间一道镂空，不是白线），组件里也没有用到它，保留原样，等设计负责人定（放在深色底上白线很显眼）`,
  'Dislike-filled': '与 like-filled 同一个图形的倒置版本，同样保留原样，等设计负责人定',
}

/**
 * 组件里直接 <img> 的切图（颜色画在图片里，CSS 变量改不了），组件暗黑模式 D4 逐个看过暗色截图：单色的深色、浅灰切图都换成了颜色取设计变量的
 * 单色图层（@ddmc-ds/ui 的 TintedImg、LayerImg 的 tint）；下面这些没有换、夜间保持原样，等设计负责人定。路径相对仓库根，文件不存在时报错（改名或删掉切图要同步这里）。
 */
const UNTINTED_ASSETS: { path: string; colors: string; reason: string }[] = [
  {
    path: 'packages/ui/src/tab-bar/assets/rank-selected.svg',
    colors: '#333333 线条与金色渐变奖杯，画在同一张图里',
    reason: '底部导航「榜单」选中态：线条与渐变在同一张切图里，换成单色图层会把渐变一起染掉；没有夜间稿，骨架没用到，保持原样（未选中的 rank-default.svg 是纯单色，D4 评审修复轮已换成主要图标色的单色图层）',
  },
  {
    path: 'packages/biz/src/product-card/assets/tag-expand.svg',
    colors: '#AAAAAA',
    reason: '商卡标签行的展开箭头；中灰在夜间卡片底 #1F1F1F 上对比度约 7.1:1，看得清，没有夜间稿，保持原样',
  },
  {
    path: 'packages/biz/src/today-frenzy/assets/flip-card.svg',
    colors: '内嵌的位图，白底卡面',
    reason: '今日疯抢第一格的翻牌卡切图自带白底，夜间是一块白色方块；首页夜间帧的今日疯抢模块还是白天配色、没有夜间版翻牌卡，保持原样（D4 评审 Minor 2）',
  },
  {
    path: 'packages/blocks/src/profile-header/assets/member-years-badge.svg',
    colors: '#E8E8E8、#C6C5C5 等灰色渐变',
    reason: '「我的」页昵称旁的会员年限徽章底，多层灰色渐变；「我的」页没有夜间稿，夜间是一枚浅灰徽章，保持原样',
  },
  {
    path: 'packages/blocks/src/profile-header/assets/subcard-delivery.png',
    colors: '白底插画',
    reason: '「我的」页「免配送费」子卡的底图，白底画在图里；D3 按「背景图叠加60%的黑色」叠了压暗层，夜间是一块 #666666 左右的中灰块，比旁边两张卡片底 #1F1F1F 的子卡亮一截；「我的」页没有夜间稿、没有透明底的插画，保持原样（D4 评审 Minor 1）',
  },
  {
    path: 'packages/blocks/src/ad-slot/assets/placeholder.png',
    colors: '白底卡片 + 浅灰字标，#F0F0F0 为主',
    reason: '广告位没传图片时的默认占位图，属于内容图片（色板对比「商品图片蒙层」夜间 0%，D3 不压暗）；夜间是一块白卡，要不要出夜间版占位图等设计负责人定',
  },
  {
    path: 'packages/blocks/src/product-summary/assets/sincerity-card.png',
    colors: '#F0F0F0 底 +「真诚卡」字标',
    reason: `商详「真诚卡」切图（浅底、文字画在图里）；商详夜间稿的走查说明（Figma ${DARK_FILE_KEY} 3737:6444 第 8 条）记了真诚卡的文字没反色、效果不好，但没有给夜间版切图，保持原样`,
  },
]

export function untintedAssets(root: string = REPO_ROOT): typeof UNTINTED_ASSETS {
  for (const a of UNTINTED_ASSETS) if (!existsSync(join(root, a.path))) throw new Error(`保持原样的切图 ${a.path} 不存在：改名或删掉切图时同步 tools/governance/src/seeds-phase6.ts 的 UNTINTED_ASSETS`)
  return UNTINTED_ASSETS
}

function manifestOf(root: string): Map<string, TokenEntry> {
  return new Map(loadTokenManifest(join(root, TOKENS_MANIFEST)).tokens.map((t) => [t.path, t]))
}

function entryOf(byPath: Map<string, TokenEntry>, path: string): TokenEntry {
  const e = byPath.get(path)
  if (!e) throw new Error(`${path} 在 ${TOKENS_MANIFEST} 里不存在，请先运行 pnpm tokens:build`)
  return e
}

/** 对照表里不对应新原始色的几行（新原始色各自的说明里已经写了对应的白天取值与最近原始色的色差） */
const OTHER_SPEC_ROWS = [
  '对照表 #000000 → #FFFFFF：即 color.white.1000；#955931、#D29F24 夜间不变：即 color.rank-gold.800、color.member-gold.500',
  '对照表里标「待定」的四个色块（#16261D、#143822、#31191B、#4A1B1E）在设计稿里是隐藏的，没有登记',
]

export function buildDarkPaletteItem(root: string = REPO_ROOT): PendingItem {
  const byPath = manifestOf(root)
  const added = [...byPath.values()]
    .filter((t) => t.tier === 'primitive' && (t.description ?? '').includes(DARK_FILE_KEY))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const entries = loadDarkSourceEntries(root)
  const spec = entries.filter((e) => e.basis === 'spec')
  const design = entries.filter((e) => e.basis === 'design')
  const tierOf = (e: DarkSourceEntry) => entryOf(byPath, e.path).tier
  const specSemantic = spec.filter((e) => tierOf(e) !== 'component').length
  const line = (e: DarkSourceEntry) => {
    const entry = entryOf(byPath, e.path)
    return `${entry.tier === 'component' ? '组件值' : '语义'} ${e.path}：${transition(e, entry)}${overrideNotes(e)}；${e.description}`
  }
  // 按登记的任务分组（D3 评审 Minor 3：原来按说明里有没有对照表节点计数，把 D3 的两个遮罩黑算成「D1 按对照表」）：
  // D1 按对照表（说明以「暗黑模式新登记」开头）、D2 按夜间设计稿（「暗黑模式 D2」）、D4 逐个核对组件时登记的（「暗黑模式 D4」）、
  // 设计负责人 2026-10-14 决定之后登记的（「暗黑模式 2026-10-14」），其余是 D3 按对照表的规则登记的遮罩黑
  const byTask = (prefix: string) => added.filter((t) => (t.description ?? '').startsWith(prefix))
  const d1Added = byTask('暗黑模式新登记')
  const d2Added = byTask('暗黑模式 D2')
  const d4Added = byTask('暗黑模式 D4')
  const decidedAdded = byTask('暗黑模式 2026-10-14')
  const d3Added = added.filter((t) => !d1Added.includes(t) && !d2Added.includes(t) && !d4Added.includes(t) && !decidedAdded.includes(t))
  const designOverSpec = design.filter((e) => e.specOverride)
  // 设计负责人 2026-10-14 决定金色标签描边以夜间稿为准：这几条按夜间设计稿取、白天取值在对照表 #E3CA9E → #735520 那一行
  const goldBorders = design.filter((e) => e.specOverride === '#E3CA9E → #735520')
  const detail = [
    `新登记的暗色原始色（${added.length} 个，设计负责人认可前暂定）：`,
    ...added.map((t) => `原始色 ${t.path}：${formatValue(t.value)}（${t.label}）；${t.description ?? ''}`),
    `按对照表取夜间值的设计变量（${spec.length} 个，语义颜色 ${specSemantic}、组件值 ${spec.length - specSemantic}）：`,
    ...spec.map(line),
    `按夜间设计稿取夜间值的组件值（${design.length} 个）：`,
    ...design.map(line),
    '对照表的其余几行：',
    ...OTHER_SPEC_ROWS,
  ].join('\n')
  return {
    id: 'tokens.darkPalette',
    phase: 6,
    kind: 'scale',
    title: '暗色原始色与语义映射',
    summary:
      `组件暗黑模式按设计负责人给的配色方案（${DARK_SPEC}「配色方案及规范」，白天/夜间颜色对照表与规则）补了暗色模式。` +
      `现状：对照表与夜间设计稿的夜间值在原始色层没有的，一律按原值登记，原始色层新登记 ${added.length} 个暗色原始色（对照表与规则 ${d1Added.length + d3Added.length} 个（D1 按对照表 ${d1Added.length} 个，D3 按规则 ${d3Added.length} 个：${d3Added.map((t) => t.path).join('、')}），夜间设计稿 ${d2Added.length} 个（D2，含评审修复补的深金底上的浅字、黄色 40% 标签底），D4 逐个核对组件时 ${d4Added.length} 个（${d4Added.map((t) => t.path).join('、')}：会员券面额文字按优惠券夜间稿登记；「我的」页子卡光晕推不出，先取对照表最接近的绿色描边一行、透明度沿用白天），设计负责人 2026-10-14 决定后 ${decidedAdded.length} 个（${decidedAdded.map((t) => t.path).join('、')}：金色标签描边按夜间稿取 #7B5A1F），其中带透明度的 ${added.filter((t) => !/^#[0-9A-F]{6}$/i.test(String(t.value))).length} 个），按取值插进各自色阶（插在两档之间取中间档，如 neutral.25、675、825、850、950、rank-gold.125）；` +
      '其中 D1 的 #F9F9F9、#515151、#1F1F1F、#0C0C0C 与 D2 的 #272727、#5E4D25、#5A4C28 与已有原始色色差小于自动合并阈值 2（D2 登记 #272727 之后，D1 的 #2D2D2D 与它的色差也小于 2），也按原值登记、不复用——对照表与夜间设计稿都是设计稿明确指定的取值，自动合并只适用于普查里的浅色近似值（主会话 2026-10-09 裁定）；' +
      `白天取值在对照表里有的 ${spec.length} 个设计变量（语义颜色 ${specSemantic}、组件值 ${spec.length - specSemantic}）按对照表原值取夜间值（semantic/color.dark.json 与 component/<组件>.dark.json；tokens.css 输出 [data-theme="dark"] 与跟随系统两块），页面底、卡片底、主要文字分别是 #0C0C0C、#1F1F1F、#F9F9F9；` +
      `另有 ${design.length} 个组件值按夜间设计稿取夜间值（Figma ${DARK_FILE_KEY} 7768:8135「暗夜模式配色方案 — Light / Dark 色板对比」与各业务页的夜间稿，逐条写了节点；其中一半以上是夜间稿里与白天相同的，如商品图上的角标与遮罩、按钮底色）；` +
      `其中 ${designOverSpec.length} 个的白天取值在对照表里、夜间稿给了别的取值，按组件自己的夜间稿取（detail 里写出被偏离的那一行）：${designOverSpec.map((e) => e.path).join('、')}——金色券与会员券上的棕字在变深的底上对比度不够，夜间稿换成了浅字（D4 把会员券主色拆成面额文字与按钮文字两个组件值，按优惠券夜间稿取 #FFF4CB、#77553A），底部导航的底夜间稿是卡片底 #1F1F1F（白天是页面底），金色标签描边按设计负责人的决定取夜间稿的 #7B5A1F（见下一句）。` +
      `金色标签描边（${goldBorders.map((e) => e.path).join('、')}）设计负责人 2026-10-14 决定以夜间稿为准取 #7B5A1F：夜间稿里 4 处深金标签（6105:6064、3777:76557、3777:66965、4953:44772）的描边与色板对比 gold (yyy)（7768:8400）都是它，对照表的 #E3CA9E → #735520 只有一处（色差 ΔE2000 2.38），新登记原始色 color.rank-gold.810；对照表那一行的 #735520（color.rank-gold.850）保留，状态·警示·描边借用它（推不出）。` +
      `取舍顺序是「对照表与规则 → 对照表外的看夜间稿 → 推不出」，夜间稿与对照表不一致的写成反向证据：` +
      `${entries.filter((e) => e.basis === 'spec' && e.designOverride?.endsWith('#F9F9F9')).map((e) => e.path).join('、')}（D3：横条不传 mode 时跟随页面主题）按对照表 #000000 → #FFFFFF 取白条，夜间稿里的横条是 #F9F9F9（与主要文字的夜间值相同），请设计负责人定。全部标暂定。` +
      '选项：A. 认可现状；B. 调整新档位的命名（如 blue.900 #146498 与 blue.800 明度几乎相同）或个别取值。建议：A，取值与设计稿逐值一致，档位按明度插入、与已有色阶的命名方式一致。' +
      '决定前的做法：按现状实现组件的暗色（D2–D5），取值都经设计变量，改选项只改设计变量、不改组件代码。完整清单见 detail。',
    ref: REF,
    detail,
    digest: computeItemDigest({ detail }),
  }
}

export function buildDarkDerivedItem(root: string = REPO_ROOT): PendingItem {
  const byPath = manifestOf(root)
  const entries = loadDarkSourceEntries(root)
  const rule = entries.filter((e) => e.basis === 'rule')
  const unresolved = entries.filter((e) => e.basis === 'unresolved')
  const overridden = [...rule, ...unresolved].filter((e) => e.specOverride)
  const isComponent = (e: DarkSourceEntry) => entryOf(byPath, e.path).tier === 'component'
  const semanticCount = (list: DarkSourceEntry[]) => list.filter((e) => !isComponent(e)).length
  const componentCount = (list: DarkSourceEntry[]) => list.filter(isComponent).length
  const overriddenSemantic = overridden.filter((e) => !isComponent(e))
  const overriddenComponent = overridden.filter(isComponent)
  const designOverridden = [...rule, ...unresolved].filter((e) => e.designOverride)
  const lowContrast = unresolved.filter((e) => isComponent(e) && e.description.includes('低于 3:1'))
  const line = (tag: string) => (e: DarkSourceEntry) =>
    `[${tag}] ${e.path}：${transition(e, entryOf(byPath, e.path))}${overrideNotes(e)}；理由：${e.description}`
  const icons = iconsWithFixedColors(root)
  const iconLine = (i: FixedColorIcon) =>
    `[写死颜色的图标] Icon ${i.name}（${i.sizes.join('、')}）：换成 currentColor 之后仍写死了 ${i.colors.join('、')}，夜间不跟着变；理由：${FIXED_COLOR_ICON_REASONS[i.name] ?? '待核对'}`
  const assets = untintedAssets(root)
  const assetLine = (a: (typeof assets)[number]) => `[保持原样的切图] ${a.path}：颜色画在图片里（${a.colors}），夜间不跟着变；理由：${a.reason}`
  const detail = [...rule.map(line('按规则推出')), ...unresolved.map(line('推不出')), ...icons.map(iconLine), ...assets.map(assetLine)].join('\n')
  return {
    id: 'tokens.darkDerived',
    phase: 6,
    kind: 'scale',
    title: '没有照对照表逐值取的暗色取值',
    summary:
      `组件暗黑模式的夜间取值里，没有照配色方案（${DARK_SPEC}）的对照表逐值取的。` +
      `现状：共 ${rule.length + unresolved.length} 个——语义颜色按规则推出 ${semanticCount(rule)} 个、推不出 ${semanticCount(unresolved)} 个（D1）；` +
      `组件值按规则推出 ${componentCount(rule)} 个、推不出 ${componentCount(unresolved)} 个（D2，按规则推出的多数是夜间不变：彩色、按钮底、商品图与背景图上的遮罩、黑色投影）。` +
      `其中白天取值对照表里有、故意没照表取的，请单独看：语义颜色 ${overriddenSemantic.length} 条——` +
      overriddenSemantic.map((e) => `${e.path}（对照表有 ${e.specOverride}）`).join('、') +
      '，按钮外框描边按设计负责人 2026-10-16 决定取 #515151（color.neutral.675，与对照表同值，按用途标 rule）；反白文字与图标用在彩色填充上，表里那一行是商卡背景；浅描边用作分割线，表里那一行是页面背景；描边·分割线白天与描边·默认同值，表里那一行（#E6E6E6 → #2D2D2D）留给描边·默认，分割线按设计负责人 2026-10-14 的决定取 #515151；会员价是文字，表里那一行是彩色夜间不变，#218F47 在夜间卡片底上只有 3.99:1（设计负责人 2026-10-14 决定会员文字不低于 4.5:1）；' +
      `组件值 ${overriddenComponent.length} 条——` +
      overriddenComponent.map((e) => `${e.path}（对照表有 ${e.specOverride}）`).join('、') +
      '，横条、键盘文字与字母键底（整套浅色键盘，D4）、按钮与加号的禁用填充、轮播选中点按用途保持原值，标签底按规则「标签填充色换 6 号色」取 #2D2D2D，底部导航上边线是分割线、按设计负责人 2026-10-14 的决定取 #515151，勾选按钮的未选中描边按配色说明的 checkbox 规则「checkbox-描边色替换为3号色」取 #999999（D4 核对 checkbox 时改正，D2 曾按中性灰一行取 #515151），' +
      '棕字 #955931 放在变深的金底上对比度不够（1.70–1.94:1），按同文件夜间稿暂取浅金字 #CEA066、浅棕字 #DCD3B7（D2 评审修复）。' +
      `设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151，依据业务页走查标注「分割线统一改为5号色（即515151）」（Figma ${DARK_FILE_KEY} 5834:21145）、「这5个弹窗分割线统一改为5号色（即515151）」（5834:23918），取代对照表的规则「所有分割线换 6 号色」：` +
      '语义描边·浅 color.border.subtle、新登记的语义 描边·分割线 color.border.divider 与 10 条组件分割线（引用 描边·分割线）都是 #515151，原来夜间稿是 #515151 的 4 条（优惠券 3 条、订单信息行）现在照夜间稿取；' +
      '主会话裁定（2026-10-14）这是全部分割线：原来用描边·默认画的分割线（单元格、页签、分段筛选的下沿线，底部导航上边线，商品信息列表的虚线，分割标题两侧的细线，订单商品行下边线，商详规格之间的竖线）改用 描边·分割线（浅色同为 #E6E6E6，浅色像素不变），' +
      '描边·默认 color.border.default 只管标签、胶囊、下拉框这类外框描边，夜间仍按对照表 #E6E6E6 → #2D2D2D；描边·浅 与 描边·分割线 夜间同值，分工是浅色深浅不同（#F5F5F5、#E6E6E6）；' +
      `夜间稿另有取值、按规则没照它取的 ${designOverridden.length} 条——` +
      designOverridden.map((e) => `${e.path}（夜间稿 ${e.designOverride!.replace(' ', ' 是 ')}）`).join('、') +
      '：提单页与底部导航的夜间稿这几条线画的是 #2D2D2D（走查标注之前的稿），按决定不照它取。' +
      `D4 逐个核对组件时又在各业务页的夜间稿上读到设计走查的文字标注（Figma ${DARK_FILE_KEY} 选择收货地址 6887:1440、订单页 5862:21682「全局分割线均替换为5号色（即515151）」，订单页 5834:21113 次要按钮描边、5834:21153 提示条底也是 515151，购物车 2310:69916「所有背景色为#f5f5f5的弹窗，暗黑模式下背景色替换为6号色」而订单页 5834:23108 写弹窗底 2D2D2D、5834:21941 写 1F1F1F，选择收货地址 6887:86373「输入框底色替换为6号色」，购物车 517:25910、提单页 2310:68625「背景图…暗黑模式下蒙54%的黑色蒙层」）` +
      '：这些标注写在业务页上、没有写进对照表页的规则，与对照表或它的规则不一致的按裁定先取对照表与规则（弹窗与卡片底 #1F1F1F、输入框底按页面底 #0C0C0C、背景图压暗 60%），标注作为证据一并请设计负责人定。' +
      '其中带 ✅ 的（设计走查认为稿里已经按标注改了）有订单页的 5862:21682（「…目前分割线太浅了，看不见」）、5834:21113、5834:21153、5834:23108、5834:21941；' +
      '分割线一问设计负责人 2026-10-14 已按这些标注决定取 #515151（见上）。' +
      `同一组件里成对的「字 / 底」夜间对比度低于 3:1、列为推不出的 ${lowContrast.length} 条（底线 3:1 取 WCAG 非文字内容与大号文字的标准）：` +
      lowContrast.map((e) => e.path).join('、') +
      '——TOP 字样白天也低于 3:1。D2 时另有两组，D4 已修：会员券主色拆成面额文字与按钮文字两个组件值、按优惠券夜间稿取色（面额文字 12.43:1）；字母键底单独登记为 keyboard.key-bg、夜间整套键盘保持浅色（黑字 21:1），要不要出深色键盘稿仍等设计负责人定。' +
      '按规则推出的依据是对照表写明的规则：彩色夜间不变（由整屏 16% 黑蒙层统一压暗）、按钮填充色不变、所有分割线换 6 号色 #2D2D2D（设计负责人 2026-10-14 改为 5 号色 #515151，见上）、文字颜色或透明度需特殊处理；' +
      '会员文字（color.member.text、color.price.member）设计负责人 2026-10-14 决定夜间对比度不低于 4.5:1，取会员绿色阶里更浅的一档 #5EBC79（color.member-green.300，卡片底上 7.02:1），「我的」页子卡的会员价改用 价格·会员（浅色同值），会员·默认 不变（会员年限角标的字写在不随主题变的浅金底切图上）；' +
      '另有一条「浅色取值与对照表某一行色差小于 2 时，把它归到对照表的这一行」，只用来找对照表的行（color.member.subtle），夜间值仍取那一行的原值，与暗色色板不按色差复用不矛盾；' +
      `夜间整屏蒙层与背景图压暗（D3）：color.overlay.night-dim、color.overlay.image-dim 白天全透明，夜间按对照表的规则取黑色 16%、60%，夜间稿各处背景的压暗并不统一（54%–80%），统一按规则取 60%。` +
      `Icon 里写死颜色的图标 ${icons.length} 个（D3：单色图标都换成了 currentColor，夜间跟着颜色变；这几个换完仍写死了颜色，Figma 里没有夜间版，保留原样）：${icons.map((i) => i.name).join('、')}。` +
      `组件里直接用的切图（D4）：单色的深色、浅灰切图（底部导航、今日疯抢标题字、「我的」页设置与通知与账号图标、骑手联系图标、提单页箭头与页签连接块、灵魂菜谱难度图标、商详规格占位图标）夜间换成同形状、颜色取设计变量的单色图层；保持原样、等设计负责人定的 ${assets.length} 张：${assets.map((a) => a.path.split('/').at(-1)).join('、')}（榜单选中图标、展开箭头、今日疯抢翻牌卡、会员年限徽章、「免配送费」子卡底图、广告位占位图、真诚卡）。` +
      '推不出的先取最接近规则的取值（D4 把暗色截图里三处浅色块也改成这样：绿卡单选未选中底取色板对比 yellow-opacity02 一行 #8A650F 40%，「我的」页子卡光晕取对照表绿色描边一行 #1F723C、透明度沿用白天，品控溯源卡片的白色提亮层取全透明，卡片底变深后近黑深绿的标题字看不清，标题字取品牌绿 #00B740、黑色叠加层取全透明）：设计负责人 2026-10-16 确认遮罩浅深色统一黑色 60%（夜间稿的弹框遮罩各处 50%–70% 不统一，分类页底部弹框的遮罩 2102:33452 是 60%；同一帧的面板底 2102:33453 是 #2D2D2D，Sheet 用的卡片底夜间是 #1F1F1F，订单页、疯抢页夜间稿的弹窗底也是 #1F1F1F，D4 回写），黄色的浅底与描边借对照表里最接近的橙色浅底、棕色描边，' +
      '会员深绿与会员金两个渐变保留浅色取值；组件值推不出的（夜间稿里没有，或夜间稿明显没改），浅底有对照表相近一行的先取那一行的夜间值，其余暂保留浅色取值。每条的取值与理由见 detail，全部标暂定。' +
      '选项：A. 逐条认可；B. 逐条给出夜间取值（在 Figma 配色方案里补行，或直接指定）。' +
      `建议：先看「推不出」的 ${unresolved.length} 条，按规则推出的建议认可。` +
      '决定前的做法：按 detail 的取值实现，取值都经设计变量，改值不改组件代码。',
    ref: REF,
    detail,
    digest: computeItemDigest({ detail }),
  }
}

/** 阶段 6 的固定项（seeds.ts 里懒加载：只有访问 SEEDS[6] 才读文件） */
export function buildPhase6(root: string = REPO_ROOT): PendingItem[] {
  const detail = '旧弹窗遮罩 50% 已统一为 60%，由 color.overlay.mask 替代（设计负责人 2026-10-16）'
  return [buildDarkPaletteItem(root), buildDarkDerivedItem(root), {
    id: 'exception.mask-50-replaced-by-overlay-mask',
    phase: 6,
    kind: 'exception',
    title: '旧弹窗遮罩 50% 由统一 60% 遮罩替代',
    summary: detail + '。现状：旧普查值无法再精确匹配。选项：接受此替代例外或进一步核对。建议接受。决定前仅登记待确认，由设计负责人本人接受后重算覆盖率。',
    ref: REF,
    detail,
    digest: computeItemDigest({ detail }),
    values: [{ group: 'color', key: '#000000@0.5' }],
  }]
}
