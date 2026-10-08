// 文档站「只缩小汉字」的字体别名（跟进计划 F3；设计负责人 2026-09-30 的决定：「正文改为 14 号字，其他字号相应降级」→「仅针对中文部分」→
// 「对，就按这个做，字号值取整」，计划 R3）。生成 dist/docs-cjk-fonts.css，文档站的 apps/docs/src/docs.css 引入它。
//
// 做法：每个 docs.text.<层级> 的字体列表最前面是一个别名 ddmc-docs-cjk-<层级>。这里给每个别名按字重各写一条 @font-face：
// - unicode-range 只有汉字与全角标点（docs.font.cjk-unicode-range）：英文、数字、半角标点不归它管，落到字体列表里的下一个字体（原来的基础字体），
//   字号不变；浏览器排版用的「第一个可用字体」也是看空格（U+0020）落在哪个字体上，所以行高、基线仍按原来的字体算；
// - size-adjust = 中文字号（docs.font.cjk-size.<层级>）÷ 原字号（docs.text.<层级> 的字号），汉字按中文字号显示，计算出的 font-size 不变；
// - src 只有 local()（docs.font.cjk-local.<字重>：本机的苹方、微软雅黑、Noto Sans CJK SC……），没有网络请求；
// - 字重：docs.font.cjk-local 下登记了哪几档（今天是 regular/medium/semibold，就是 docs.text.* 用到的 400、500、600）就写哪几条，
//   数值取 font.weight.<档>。每档都是真的字面，600 以上（正文里的 <strong> 是 700）落到 600 那条，浏览器不会拿常规字面去合成粗体。
//
// 为什么在构建期生成：@font-face 的描述符不支持 var()（它不是元素，没有级联），size-adjust、unicode-range、src 只能是字面量；
// 由设计变量算出来写进产物，apps/*/src 里不写这些数（零写死数值）。
//
// 构建期校验（对不上就让 pnpm tokens:build 失败，不悄悄产出一份没用的别名）：登记了中文字号的层级在 docs.text 里必须存在，
// 字体列表最前面必须是该层级的别名；反过来，用了别名的层级必须登记了中文字号；字号必须是像素值；登记了中文字号就必须有覆盖范围与本机字体名。
import type { TokenEntry } from '../src/manifest.js'

export const DOCS_CJK_FONTS_FILE = 'docs-cjk-fonts.css'
export const DOCS_CJK_ALIAS_PREFIX = 'ddmc-docs-cjk-'

const CJK_SIZE_PREFIX = 'docs.font.cjk-size.'
const CJK_LOCAL_PREFIX = 'docs.font.cjk-local.'
const CJK_RANGE_PATH = 'docs.font.cjk-unicode-range'
const TEXT_PREFIX = 'docs.text.'

/** 某个层级的别名（字体族名） */
export function docsCjkAlias(level: string): string {
  return `${DOCS_CJK_ALIAS_PREFIX}${level}`
}

/** size-adjust：中文字号 ÷ 原字号，写成百分比，四位小数、只进不舍，去掉多余的 0（14/16 → 87.5%，25/28 = 89.28571…% → 89.2858%）。
 * 只进不舍是为了让渲染出的汉字字号正好落在整数像素上：浏览器按 1/64 像素向下取整排版，25/28 若舍成 89.2857%，一级标题的汉字是
 * 24.999996 像素，两个字量出来 49.984、十个字 249.906；进成 89.2858% 则是 50、250（本机 Chromium 实测）。多出的部分不到万分之一像素。
 * 用整数算（中文字号 × 10⁶ ÷ 原字号再向上取整），避开 0.9 × 100 = 90.00000000000001 这类浮点误差被进位成 90.0001 */
export function sizeAdjustPercent(cjkPx: number, basePx: number): string {
  return `${Math.ceil((cjkPx * 1_000_000) / basePx) / 10_000}%`
}

function pixels(value: unknown, what: string): number {
  const match = typeof value === 'string' ? /^(\d+(?:\.\d+)?)px$/.exec(value) : null
  if (!match) throw new Error(`${what} 必须是像素值（如 "14px"），实际是 ${JSON.stringify(value)}`)
  return Number(match[1])
}

/** 字体列表里的第一个字体族名（去掉引号） */
function firstFamily(fontFamily: string): string {
  return (fontFamily.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, '')
}

const HEADER = `/* 由 packages/tokens/scripts/build.ts 生成（scripts/docs-cjk-fonts.ts），请勿手改。
 * 文档站「只缩小汉字」的字体别名（设计负责人 2026-09-30 的决定；跟进计划 R3、F3）：docs.text.<层级> 的字体列表最前面是 ${DOCS_CJK_ALIAS_PREFIX}<层级>，
 * 这里按字重给每个别名一条 @font-face——unicode-range 只有汉字与全角标点（docs.font.cjk-unicode-range），
 * size-adjust = docs.font.cjk-size.<层级> ÷ docs.text.<层级> 的字号，src 是本机的中文字体（docs.font.cjk-local.<字重>）。
 * 英文、数字不在 unicode-range 里，落到原来的字体，字号不变。apps/docs/src/docs.css 引入这份文件。 */
`

export function buildDocsCjkFontsCss(entries: readonly TokenEntry[]): string {
  const byPath = new Map(entries.map((e) => [e.path, e]))
  const sizes = entries.filter((e) => e.path.startsWith(CJK_SIZE_PREFIX))
  const texts = entries.filter((e) => e.path.startsWith(TEXT_PREFIX) && e.type === 'typography')
  const sizeLevels = new Set(sizes.map((e) => e.path.slice(CJK_SIZE_PREFIX.length)))

  // 用了别名却没有登记中文字号：别名指向一个不存在的字体，浏览器会悄悄跳过它，汉字退回原字号
  for (const text of texts) {
    const level = text.path.slice(TEXT_PREFIX.length)
    const family = firstFamily(String((text.value as { fontFamily?: unknown }).fontFamily ?? ''))
    if (family.startsWith(DOCS_CJK_ALIAS_PREFIX) && !sizeLevels.has(level)) {
      throw new Error(`${text.path} 的字体列表用了中文别名 ${family}，但没有登记它的中文字号 ${CJK_SIZE_PREFIX}${level}（别名不会生成，汉字会退回原字号）`)
    }
  }
  if (sizes.length === 0) return HEADER

  const range = byPath.get(CJK_RANGE_PATH)
  if (!range || typeof range.value !== 'string' || range.value.trim() === '') {
    throw new Error(`登记了中文字号（${CJK_SIZE_PREFIX}*），却没有覆盖范围 ${CJK_RANGE_PATH}（unicode-range 字符串）`)
  }
  const faces = entries
    .filter((e) => e.path.startsWith(CJK_LOCAL_PREFIX))
    .map((e) => {
      const key = e.path.slice(CJK_LOCAL_PREFIX.length)
      const weight = byPath.get(`font.weight.${key}`)?.value
      if (typeof weight !== 'number') throw new Error(`${e.path} 的字重名「${key}」在 font.weight.${key} 里找不到（要用原始字重的名字：regular、medium、semibold……）`)
      const names = e.value
      if (!Array.isArray(names) || names.length === 0 || !names.every((n) => typeof n === 'string' && n.trim() !== '')) {
        throw new Error(`${e.path} 必须是一串本机字体名（PostScript 名或全名），实际是 ${JSON.stringify(names)}`)
      }
      return { weight, src: names.map((n: string) => `local("${n}")`).join(', ') }
    })
    .sort((a, b) => a.weight - b.weight)
  if (faces.length === 0) throw new Error(`登记了中文字号（${CJK_SIZE_PREFIX}*），却没有本机字体名 ${CJK_LOCAL_PREFIX}<字重>`)

  const blocks: string[] = []
  for (const size of [...sizes].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    const level = size.path.slice(CJK_SIZE_PREFIX.length)
    const text = byPath.get(`${TEXT_PREFIX}${level}`)
    if (!text || text.type !== 'typography') throw new Error(`${size.path} 登记了中文字号，但文字样式 ${TEXT_PREFIX}${level} 不存在`)
    const value = text.value as { fontFamily?: unknown; fontSize?: unknown }
    const alias = docsCjkAlias(level)
    if (firstFamily(String(value.fontFamily ?? '')) !== alias) {
      throw new Error(`${text.path} 的字体列表最前面应该是中文别名 ${alias}（实际是 ${JSON.stringify(value.fontFamily)}），否则 ${size.path} 不起作用`)
    }
    const base = pixels(value.fontSize, `${text.path} 的字号`)
    const cjk = pixels(size.value, size.path)
    const sizeAdjust = sizeAdjustPercent(cjk, base)
    for (const face of faces) {
      blocks.push(
        [
          '@font-face {',
          `  font-family: "${alias}";`,
          `  src: ${face.src};`,
          `  font-weight: ${face.weight};`,
          `  size-adjust: ${sizeAdjust};`,
          `  unicode-range: ${range.value};`,
          '}',
        ].join('\n'),
      )
    }
  }
  return `${HEADER}\n${blocks.join('\n\n')}\n`
}
