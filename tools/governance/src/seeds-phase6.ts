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
      const svg = stripMasks(readFileSync(join(sub, file), 'utf8').replace(/(fill|stroke)="#[0-9A-Fa-f]{3,8}"/g, '$1="currentColor"'))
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
  'like-filled':
    `大拇指中间那道白色描边是图标自带的分隔线；Figma ${DARK_FILE_KEY} 里没有这个图标的夜间版（商详评价区点赞后的图标 3210:6822 是橙色渐变、中间一道镂空，不是白线），组件里也没有用到它，保留原样，等设计负责人定（放在深色底上白线很显眼）`,
  'Dislike-filled': '与 like-filled 同一个图形的倒置版本，同样保留原样，等设计负责人定',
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
  // 说明引用对照表（7256:28010）的：D1 按对照表登记的（说明以「暗黑模式新登记」开头），与 D3 按对照表写明的规则登记的遮罩黑（D3 评审 Minor 3：原来都算成「D1 按对照表」）
  const specAdded = added.filter((t) => (t.description ?? '').includes(DARK_SPEC))
  const d1Added = specAdded.filter((t) => (t.description ?? '').startsWith('暗黑模式新登记'))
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
      `现状：对照表与夜间设计稿的夜间值在原始色层没有的，一律按原值登记，原始色层新登记 ${added.length} 个暗色原始色（对照表与规则 ${specAdded.length} 个（D1 按对照表 ${d1Added.length} 个，D3 按规则 ${specAdded.length - d1Added.length} 个：${specAdded.filter((t) => !d1Added.includes(t)).map((t) => t.path).join('、')}），夜间设计稿 ${added.length - specAdded.length} 个（D2，含评审修复补的深金底上的浅字、黄色 40% 标签底），其中带透明度的 ${added.filter((t) => !/^#[0-9A-F]{6}$/i.test(String(t.value))).length} 个），按取值插进各自色阶（插在两档之间取中间档，如 neutral.25、675、825、850、950）；` +
      '其中 D1 的 #F9F9F9、#515151、#1F1F1F、#0C0C0C 与 D2 的 #272727、#5E4D25、#5A4C28 与已有原始色色差小于自动合并阈值 2（D2 登记 #272727 之后，D1 的 #2D2D2D 与它的色差也小于 2），也按原值登记、不复用——对照表与夜间设计稿都是设计稿明确指定的取值，自动合并只适用于普查里的浅色近似值（主会话 2026-10-09 裁定）；' +
      `白天取值在对照表里有的 ${spec.length} 个设计变量（语义颜色 ${specSemantic}、组件值 ${spec.length - specSemantic}）按对照表原值取夜间值（semantic/color.dark.json 与 component/<组件>.dark.json；tokens.css 输出 [data-theme="dark"] 与跟随系统两块），页面底、卡片底、主要文字分别是 #0C0C0C、#1F1F1F、#F9F9F9；` +
      `另有 ${design.length} 个组件值按夜间设计稿取夜间值（Figma ${DARK_FILE_KEY} 7768:8135「暗夜模式配色方案 — Light / Dark 色板对比」与各业务页的夜间稿，逐条写了节点；其中一半以上是夜间稿里与白天相同的，如商品图上的角标与遮罩、按钮底色）。` +
      `取舍顺序是「对照表与规则 → 对照表外的看夜间稿 → 推不出」，夜间稿与对照表不一致的写成反向证据：${entries.filter((e) => e.basis === 'spec' && e.designOverride?.endsWith('#7B5A1F')).map((e) => e.path).join('、')} 按对照表取 #735520，夜间稿里 4 处深金标签的描边都是 #7B5A1F（与色板对比 gold (yyy) 一致，色差 ΔE2000 2.38），请设计负责人定；` +
      `${entries.filter((e) => e.basis === 'spec' && e.designOverride?.endsWith('#F9F9F9')).map((e) => e.path).join('、')}（D3：横条不传 mode 时跟随页面主题）按对照表 #000000 → #FFFFFF 取白条，夜间稿里的横条是 #F9F9F9（与主要文字的夜间值相同），也请设计负责人定。全部标暂定。` +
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
  const detail = [...rule.map(line('按规则推出')), ...unresolved.map(line('推不出')), ...icons.map(iconLine)].join('\n')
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
      '，反白文字与图标用在彩色填充上，表里那一行是商卡背景；浅描边用作分割线，表里那一行是页面背景；' +
      `组件值 ${overriddenComponent.length} 条——` +
      overriddenComponent.map((e) => `${e.path}（对照表有 ${e.specOverride}）`).join('、') +
      '，横条、灵动岛、键盘文字、按钮与加号的禁用填充、轮播选中点按用途保持原值，分割线与标签底按规则「所有分割线换 6 号色」「标签填充色换 6 号色」取 #2D2D2D，' +
      '棕字 #955931 放在变深的金底上对比度不够（1.70–1.94:1），按同文件夜间稿暂取浅金字 #CEA066、浅棕字 #DCD3B7（D2 评审修复）。' +
      `夜间稿另有取值、按规则没照它取的 ${designOverridden.length} 条——` +
      designOverridden.map((e) => `${e.path}（夜间稿 ${e.designOverride!.replace(' ', ' 是 ')}）`).join('、') +
      '：对照表的规则是「所有分割线换 6 号色」，这几处夜间稿却是 #515151（订单页夜间屏里同款单元格都是），按裁定先取规则，请设计负责人定「分割线夜间是 #2D2D2D 还是 #515151」。' +
      `同一组件里成对的「字 / 底」夜间对比度低于 3:1、列为推不出的 ${lowContrast.length} 条（底线 3:1 取 WCAG 非文字内容与大号文字的标准）：` +
      lowContrast.map((e) => e.path).join('、') +
      '——TOP 字样白天也低于 3:1；会员券主色要拆成面额文字与按钮文字两个组件值（D4）；字母键底跟着卡片底变深，键盘要么整套保持浅色、要么出深色键盘稿。' +
      '按规则推出的依据是对照表写明的规则：彩色夜间不变（由整屏 16% 黑蒙层统一压暗）、按钮填充色不变、所有分割线换 6 号色 #2D2D2D；' +
      '另有一条「浅色取值与对照表某一行色差小于 2 时，把它归到对照表的这一行」，只用来找对照表的行（color.member.subtle），夜间值仍取那一行的原值，与暗色色板不按色差复用不矛盾；' +
      `夜间整屏蒙层与背景图压暗（D3）：color.overlay.night-dim、color.overlay.image-dim 白天全透明，夜间按对照表的规则取黑色 16%、60%，夜间稿各处背景的压暗并不统一（54%–80%），统一按规则取 60%。` +
      `Icon 里写死颜色的图标 ${icons.length} 个（D3：单色图标都换成了 currentColor，夜间跟着颜色变；这几个换完仍写死了颜色，Figma 里没有夜间版，保留原样）：${icons.map((i) => i.name).join('、')}。` +
      '推不出的先取最接近规则的取值：遮罩保留黑色 50%（夜间稿的弹框遮罩各处 50%–70% 不统一，分类页底部弹框的遮罩 2102:33452 是 60%；同一帧的面板底 2102:33453 是 #2D2D2D，Sheet 用的卡片底夜间是 #1F1F1F，订单页、疯抢页夜间稿的弹窗底也是 #1F1F1F，D4 回写），黄色的浅底与描边借对照表里最接近的橙色浅底、棕色描边，会员文字深绿 #006600 保留但对比度不足，' +
      '会员深绿与会员金两个渐变保留浅色取值；组件值推不出的（夜间稿里没有，或夜间稿明显没改），浅底有对照表相近一行的先取那一行的夜间值，其余暂保留浅色取值。每条的取值与理由见 detail，全部标暂定。' +
      '选项：A. 逐条认可；B. 逐条给出夜间取值（在 Figma 配色方案里补行，或直接指定）。' +
      `建议：先看「推不出」的 ${unresolved.length} 条，尤其会员文字的对比度与遮罩深浅；按规则推出的建议认可。` +
      '决定前的做法：按 detail 的取值实现，取值都经设计变量，改值不改组件代码。',
    ref: REF,
    detail,
    digest: computeItemDigest({ detail }),
  }
}

/** 阶段 6 的固定项（seeds.ts 里懒加载：只有访问 SEEDS[6] 才读文件） */
export function buildPhase6(root: string = REPO_ROOT): PendingItem[] {
  return [buildDarkPaletteItem(root), buildDarkDerivedItem(root)]
}
