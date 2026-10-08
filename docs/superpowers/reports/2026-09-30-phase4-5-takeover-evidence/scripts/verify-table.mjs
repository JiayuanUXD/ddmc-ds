#!/usr/bin/env node
// 接手 T14：逐行复核 ddds/Figma 对照表（docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md）。
// 用法（在工作树根运行）：node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs > …/t14-table/verify.txt
// 只读：ddds（默认 ~/App/ddds，可用环境变量 DDDS_DIR 覆盖）、T10 的 Figma 树、packages/tokens/dist/tokens.json 与 theme.css、各节「实现文件」。
//
// 表格约定（表头说明里也写了）：每个对照小节是 `### <节号> <名字>`，小节里有一行 `- **实现文件**：` 列出实现所在目录/文件（反引号）；
// 每一行六列 `| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |`：
//   出处      `ddds:<ddds 仓库内路径>:行` 或 `ddds:…:起-止`，或 `figma:<节点 id>`；其它写法（如「无出处（…）」）整行进人工核对。
//   出处原文取值 反引号里照抄源码/树里的原文，可以有多段。
//   实现      反引号里的设计变量路径或组件名，多个用「、」分隔。
//   解析值    每个设计变量的解析结果都要出现在这一列。
//   结论      「一致」或「偏差：…」开头。
//
// 每行的检查：
//   A 出处：ddds 行——打开文件，每段原文（空白归一后）都出现在第 行−1 … 行+1（区间则 起−1 … 止+1）的拼接文本里，原文里的每个十六进制颜色
//     （忽略大小写）与每个数字（按「数」匹配，不是子串）也都出现在这个窗口里；figma 行——在 t10-figma/trees/ 与 t10-figma/remote/trees/
//     里找到含「(<节点 id>)」的那一行，每段原文与每个颜色、数字都出现在这一行。
//   B 实现：反引号里能在 tokens.json 找到的路径按设计变量解析，解析值必须出现在「解析值」列；还要在「实现文件」里找到它被用到
//     （vars 访问路径、CSS 变量名、theme.css 里引用该变量的 @utility 类名，或 Tailwind 间距/圆角类）。
//   C 结论：以「一致」或「偏差：」开头；写「一致」的行，原文里的每个颜色（含 ddds 色板名，按 src/tokens/colors.ts 换算）都必须等于
//     某个设计变量的解析颜色（有设计变量时）；尺寸、间距、圆角、字号、行高、字重、数字类设计变量的解析值都必须在原文里找到相等的
//     数值（规则见「数值类『一致』行」一节，修复轮 1 加）。
//   出处不是 ddds/figma 写法、或实现里有不是设计变量的项（组件名、layers.ts 等），该行（或该行的实现部分）列为 MANUAL，
//   必须在 t14-table/manual-check.md 里有同一行号的人工结论（「| <节>#<行> | … | 结论 |」），否则 FAIL。
//
// 输出：每行一条 `PASS|FAIL|MANUAL <节>#<行> <属性>[ 原因]`，最后一行汇总；有 FAIL 时以 1 退出。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const EVI = resolve(HERE, '..')
const WT = resolve(EVI, '../../../..')
const DDDS = process.env.DDDS_DIR ?? join(homedir(), 'App/ddds')
// 反证（t14-table/counterproof.log）时用环境变量换成改坏的副本；平时不设
const TABLE = process.env.VERIFY_TABLE ?? join(WT, 'docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md')
const MANUAL = process.env.VERIFY_MANUAL ?? join(EVI, 't14-table/manual-check.md')
const TREE_DIRS = [join(EVI, 't10-figma/trees'), join(EVI, 't10-figma/remote/trees')]

// ---------- 设计变量 ----------
const tokenList = JSON.parse(readFileSync(join(WT, 'packages/tokens/dist/tokens.json'), 'utf8')).tokens
const tokens = new Map(tokenList.map((t) => [t.path, t]))
const themeCss = readFileSync(join(WT, 'packages/tokens/dist/theme.css'), 'utf8')
/** @utility 名 → 它引用的 CSS 变量 */
const utilities = []
for (const m of themeCss.matchAll(/@utility\s+([\w-]+)\s*\{([^}]*)\}/g)) utilities.push({ name: m[1], vars: [...m[2].matchAll(/var\((--[\w-]+)\)/g)].map((x) => x[1]) })
const themeVars = new Set([...themeCss.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]))

const normColor = (c) => {
  let s = c.trim().toUpperCase().replace(/\s+/g, '')
  if (/^#[0-9A-F]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((x) => x + x).join('')
  return s
}
function formatToken(t) {
  const v = t.value
  switch (t.type) {
    case 'color':
      return normColor(String(v))
    case 'typography':
      return `${v.fontSize}/${v.lineHeight}/${v.fontWeight}`
    case 'gradient':
      return v.map((s) => normColor(s.color)).join('→')
    case 'shadow': {
      const list = Array.isArray(v) ? v : [v]
      return list.map((s) => `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${String(s.color).replace(/\s+/g, '')}`).join(', ')
    }
    default:
      return String(v)
  }
}
const squash = (s) => s.toUpperCase().replace(/\s+/g, '')

// ---------- 实现文件里的用法 ----------
/** vars 的键（与 packages/tokens 的生成规则一致）：连字符后是字母的去掉并大写（`14-loose` → `14Loose`），字母后接「-数字」的去掉连字符
 * （`card-bg-gradient-1` → `cardBgGradient1`），数字之间的保留（`0-5`）；不是合法标识符的键只能用方括号访问 */
const accessName = (seg) => seg.replace(/(?<=[A-Za-z])-(\d)/g, '$1').replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const isIdent = (name) => /^[A-Za-z_$][\w$]*$/.test(name)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function usagePatterns(t) {
  const segs = t.path.split('.')
  const access = segs
    .map((seg) => {
      const name = accessName(seg)
      return isIdent(name) ? `(?:\\.${esc(name)}|\\[['"]${esc(name)}['"]\\])` : `\\[['"]${esc(name)}['"]\\]`
    })
    .join('')
  // vars 访问、CSS 变量名、以字符串传给组件的设计变量路径（如 ui Tag 的 tone={{ border: 'checkout-price-detail.tag-border' }}）
  const pats = [new RegExp(`vars${access}(?![\\w$])`), new RegExp(`${esc(t.cssVar)}(?![\\w-])`), new RegExp(`['"]${esc(t.path)}['"]`)]
  for (const u of utilities) if (u.vars.includes(t.cssVar)) pats.push(new RegExp(`(?<![\\w-])${esc(u.name)}(?![\\w-])`))
  const rest = t.cssVar.replace(/^--[a-z]+-/, '')
  if (themeVars.has(`--spacing-${rest}`) && /^--(space|size|dimension)-/.test(t.cssVar)) {
    pats.push(new RegExp(`(?<![\\w-])-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy]|w|h|size|top|left|right|bottom|inset(?:-[xy])?|min-[wh]|max-[wh]|translate-[xy]|basis)-${esc(rest)}(?![\\w-])`))
  }
  if (themeVars.has(`--radius-${rest}`) && t.cssVar.startsWith('--radius-')) {
    pats.push(new RegExp(`(?<![\\w-])rounded(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?-${esc(rest)}(?![\\w-])`))
  }
  return pats
}
const fileCache = new Map()
function implText(paths) {
  const key = paths.join('|')
  if (fileCache.has(key)) return fileCache.get(key)
  const out = []
  const walk = (p) => {
    if (!existsSync(p)) {
      out.push({ missing: p })
      return
    }
    if (statSync(p).isDirectory()) {
      for (const e of readdirSync(p)) if (e !== 'node_modules' && e !== '__screenshots__') walk(join(p, e))
      return
    }
    if (!/\.(tsx?|css)$/.test(p) || /\.(demos|contract|meta)\.tsx?$/.test(p) || /\.test\./.test(p)) return
    out.push({ file: p, text: readFileSync(p, 'utf8') })
  }
  for (const p of paths) walk(join(WT, p))
  fileCache.set(key, out)
  return out
}

// ---------- 出处 ----------
const NUM = /-?\d+(?:\.\d+)?/g
const HEX = /#[0-9A-Fa-f]{8}\b|#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g
const backticks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1])
const ws = (s) => s.replace(/\s+/g, ' ').trim()
function hasNumber(text, n) {
  const v = n.replace(/^-/, '')
  return new RegExp(`(?<![\\d.])${esc(v)}(?![\\d])(?!\\.\\d)`).test(text)
}
function checkValues(window, quotes) {
  const problems = []
  const flat = ws(window)
  for (const q of quotes) {
    if (!flat.includes(ws(q))) problems.push(`原文「${q}」不在出处里`)
    for (const h of q.match(HEX) ?? []) if (!flat.toUpperCase().includes(h.toUpperCase())) problems.push(`颜色 ${h} 不在出处里`)
    for (const n of q.replace(HEX, ' ').match(NUM) ?? []) if (!hasNumber(flat, n)) problems.push(`数字 ${n} 不在出处里`)
  }
  return problems
}
const ddCache = new Map()
function dddsLines(rel) {
  if (!ddCache.has(rel)) {
    const p = join(DDDS, rel)
    ddCache.set(rel, existsSync(p) ? readFileSync(p, 'utf8').split('\n') : null)
  }
  return ddCache.get(rel)
}
let treeLines = null
function figmaLines(id) {
  if (!treeLines) {
    treeLines = []
    for (const d of TREE_DIRS) for (const f of readdirSync(d)) for (const line of readFileSync(join(d, f), 'utf8').split('\n')) treeLines.push(line)
  }
  return treeLines.filter((l) => l.includes(`(${id})`))
}

// ---------- ddds 色板（src/tokens/colors.ts）：原文里写色板名（如 text-dark-black70、dark.black50）时，换算成色值参与「一致」的颜色检查 ----------
const palette = new Map()
{
  const p = join(DDDS, 'src/tokens/colors.ts')
  if (existsSync(p)) {
    for (const m of readFileSync(p, 'utf8').matchAll(/export const (\w+) = \{([^}]*)\}/g)) {
      const kebabObj = m[1].replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
      for (const e of m[2].matchAll(/(\w+):\s*'([^']+)'/g)) {
        palette.set(`${m[1]}.${e[1]}`, e[2])
        palette.set(`${kebabObj}-${e[1]}`, e[2])
      }
    }
  }
}
function paletteColors(text) {
  const out = []
  for (const [name, value] of palette) if (new RegExp(`(?<![\\w.])${esc(name)}(?![\\w])`).test(text)) out.push({ name, value: normColor(value) })
  return out
}

// ---------- 数值类「一致」行：出处原文里的数值与设计变量的解析值比较（接手 T14 修复轮 1，评审 Important-1） ----------
// 规则（写「一致」的行，逐个设计变量检查；颜色、渐变、阴影由上面的颜色检查管，这里跳过）：
//   - 尺寸/间距/圆角/边长类（type dimension、size）：解析值（px）必须与原文里某个数字相等（差 < 0.01）；负数按绝对值比
//     （如 ddds `top: -13` 对组件值 13，楼层取负值）。Tailwind 的 `w-px`、`gap-px` 这类写法按 1 计。
//     例外：`radius.full`（G5：全圆角一律用 radius.full，原文写 2.5、100、30、'50%' 都算）。
//   - 数字类（type number，如不透明度 0.3）：必须与原文里某个数字相等。
//   - 文字样式（typography）：从原文里分别读出字号、行高、字重——Figma 的 `14/16/400/0`（含 runs 里的 `"¥":12/14/700/0`）、
//     （Tailwind 不带宽度的 `border`、`border-b` 按 1px 计；同一行另有长度类设计变量正好等于原文行高时，视为行高被它覆盖。）
//     ddds 的 `fontSize: 14`、`text-[14px]`、`lineHeight: '16px'`、`leading-[16px]`、`lineHeight: 1`（= 字号）、`fontWeight: 500`、
//     `font-medium/semibold/bold`。原文写了的那一项必须对得上：字号、字重相等；行高差 ≤ 1px（G5 的行高归并，如 18.2 → 18）。
//     原文没写的项不比（ddds 常常不写行高，浏览器取 normal；字重不写＝400，但原文有多套字号、字重写得比字号少时，400 也算在内）。
//     三项都读不到时 FAIL（没法核对）。
//   不一致却写「一致」的行判 FAIL；应当改写成「偏差：…」。
const WEIGHT_WORD = { 'font-normal': 400, 'font-medium': 500, 'font-semibold': 600, 'font-bold': 700 }
function quoteNumbers(text) {
  const cleaned = text
    .replace(/#[0-9A-Fa-f]{3,8}(@[\d.]+)?/g, ' ')
    .replace(/rgba?\([^)]*\)/g, ' ')
    .replace(/(?<=[a-z]-)px(?![\w-])/g, '1')
    .replace(/(?<![\w-])border(?:-[trblxy])?(?![\w\[-])/g, ' 1 ')
  return (cleaned.match(NUM) ?? []).map((n) => Math.abs(Number(n)))
}
function typographyFacts(text) {
  const sizes = []
  const lines = []
  const weights = []
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\/(\d{3})(?:\/-?[\d.]+)?/g)) {
    sizes.push(Number(m[1]))
    lines.push(Number(m[2]))
    weights.push(Number(m[3]))
  }
  for (const m of text.matchAll(/fontSize:\s*(\d+(?:\.\d+)?)/g)) sizes.push(Number(m[1]))
  for (const m of text.matchAll(/(?<![\w-])text-\[(\d+(?:\.\d+)?)px\]/g)) sizes.push(Number(m[1]))
  for (const m of text.matchAll(/lineHeight:\s*'(\d+(?:\.\d+)?)px'/g)) lines.push(Number(m[1]))
  for (const m of text.matchAll(/lineHeight:\s*(\d+(?:\.\d+)?)(?![\d.]*px)/g)) {
    const n = Number(m[1])
    if (n <= 3) for (const sz of sizes.length ? sizes : []) lines.push(sz * n)
    else lines.push(n)
  }
  for (const m of text.matchAll(/leading-\[(\d+(?:\.\d+)?)px\]/g)) lines.push(Number(m[1]))
  for (const m of text.matchAll(/fontWeight:\s*(\d{3})/g)) weights.push(Number(m[1]))
  for (const [word, w] of Object.entries(WEIGHT_WORD)) if (new RegExp(`(?<![\\w-])${word}(?![\\w-])`).test(text)) weights.push(w)
  if (weights.length > 0 && sizes.length > weights.length) weights.push(400)
  return { sizes, lines, weights }
}
function numericMismatches(text, rowTokens) {
  const out = []
  const nums = quoteNumbers(text)
  const has = (v, tol = 0.01) => nums.some((q) => Math.abs(q - v) < tol)
  for (const t of rowTokens) {
    if (t.type === 'dimension' || t.type === 'size') {
      if (t.path === 'radius.full') continue
      const v = Number.parseFloat(String(t.value))
      if (Number.isNaN(v)) continue
      if (!has(Math.abs(v))) out.push(`结论写一致，但 ${t.path}（${t.value}）在出处原文里找不到相等的数值`)
    } else if (t.type === 'number') {
      if (!has(Math.abs(Number(t.value)))) out.push(`结论写一致，但 ${t.path}（${t.value}）在出处原文里找不到相等的数值`)
    } else if (t.type === 'typography') {
      const { sizes, lines, weights } = typographyFacts(text)
      const size = Number.parseFloat(t.value.fontSize)
      const line = Number.parseFloat(t.value.lineHeight)
      const weight = Number(t.value.fontWeight)
      if (sizes.length + lines.length + weights.length === 0) {
        out.push(`结论写一致，但出处原文里读不到字号、行高、字重，无法核对 ${t.path}`)
        continue
      }
      if (sizes.length && !sizes.some((x) => Math.abs(x - size) < 0.01)) out.push(`结论写一致，但 ${t.path} 字号 ${size} 与原文字号 ${sizes.join('/')} 不符`)
      // 同一行另有一个长度类设计变量正好等于原文行高时，视为实现用它覆盖了文字样式的行高（如 ProductInfoList 左列 14 号字配 18 行高）
      const overridden = rowTokens.some((o) => o.type === 'dimension' && lines.some((x) => Math.abs(x - Number.parseFloat(String(o.value))) < 0.01))
      if (lines.length && !overridden && !lines.some((x) => Math.abs(x - line) <= 1)) out.push(`结论写一致，但 ${t.path} 行高 ${line} 与原文行高 ${lines.join('/')} 相差超过 1px`)
      if (weights.length && !weights.includes(weight)) out.push(`结论写一致，但 ${t.path} 字重 ${weight} 与原文字重 ${weights.join('/')} 不符`)
    }
  }
  return out
}

// ---------- 人工核对 ----------
const manualDone = new Map()
if (existsSync(MANUAL)) {
  for (const line of readFileSync(MANUAL, 'utf8').split('\n')) {
    const m = /^\|\s*(\d+(?:\.\d+)*#\d+)\s*\|(.*)\|\s*$/.exec(line)
    if (!m) continue
    const cells = m[2].split('|').map((c) => c.trim())
    const verdict = cells[cells.length - 1] ?? ''
    if (verdict && !/^-+$/.test(verdict)) manualDone.set(m[1], verdict)
  }
}

// ---------- 解析表格 ----------
const lines = readFileSync(TABLE, 'utf8').split('\n')
let section = null
let implPaths = []
let rowNo = 0
const results = []
for (const raw of lines) {
  if (/^##\s/.test(raw)) {
    // 二级标题（如「## 6. 帧里可见、没有还原的元素」）结束上一个对照小节，后面的表格不是对照行
    section = null
    continue
  }
  const h = /^###\s+(\d+(?:\.\d+)+)\s+(.*)$/.exec(raw)
  if (h) {
    section = h[1]
    implPaths = []
    rowNo = 0
    continue
  }
  if (!section) continue
  const impl = /^- \*\*实现文件\*\*：(.*)$/.exec(raw)
  if (impl) {
    implPaths = backticks(impl[1])
    continue
  }
  if (!raw.startsWith('|') || /^\|\s*-/.test(raw) || /^\|\s*属性\s*\|/.test(raw)) continue
  const cells = raw.replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim())
  rowNo++
  const id = `${section}#${rowNo}`
  const [attr, src, quote, implCell, resolved, verdict] = cells
  const fails = []
  const manual = []
  if (cells.length !== 6) {
    results.push({ status: 'FAIL', id, attr, why: `应为 6 列，实际 ${cells.length} 列` })
    continue
  }
  // A 出处
  const quotes = backticks(quote)
  const srcText = backticks(src)[0] ?? src
  const dd = /^ddds:([^:]+):(\d+)(?:-(\d+))?$/.exec(srcText)
  const fg = /^figma:(I?[\d:;I]+)$/.exec(srcText)
  if (dd) {
    const fileLines = dddsLines(dd[1])
    if (!fileLines) fails.push(`ddds 文件不存在：${dd[1]}`)
    else {
      const from = Number(dd[2])
      const to = Number(dd[3] ?? dd[2])
      if (to > fileLines.length) fails.push(`行号超出文件（共 ${fileLines.length} 行）`)
      const window = fileLines.slice(Math.max(0, from - 2), Math.min(fileLines.length, to + 1)).join(' ')
      if (quotes.length === 0) fails.push('出处原文取值没有反引号原文')
      fails.push(...checkValues(window, quotes))
    }
  } else if (fg) {
    const found = figmaLines(fg[1])
    if (found.length === 0) fails.push(`T10 的 Figma 树里没有节点 ${fg[1]}`)
    else {
      if (quotes.length === 0) fails.push('出处原文取值没有反引号原文')
      const ok = found.some((l) => checkValues(l, quotes).length === 0)
      if (!ok) fails.push(...checkValues(found[0], quotes).map((p) => `${p}（节点 ${fg[1]}）`))
    }
  } else {
    manual.push('出处不是 ddds/figma 写法')
  }
  // B 实现
  const items = implCell.split('、').map((s) => s.trim()).filter(Boolean)
  const tokenColors = []
  const rowTokens = []
  let tokenCount = 0
  for (const item of items) {
    const name = backticks(item)[0]
    const t = name ? tokens.get(name) : undefined
    if (!t) {
      manual.push(`实现「${item}」不是设计变量`)
      continue
    }
    tokenCount++
    rowTokens.push(t)
    const val = formatToken(t)
    if (t.type === 'color') tokenColors.push(normColor(val))
    if (t.type === 'gradient') tokenColors.push(...val.split('→'))
    if (!squash(resolved).includes(squash(val))) fails.push(`${name} 解析为 ${val}，解析值列没有它`)
    if (implPaths.length === 0) fails.push('本节没有「实现文件」行')
    else {
      const files = implText(implPaths)
      const missing = files.filter((f) => f.missing).map((f) => f.missing)
      if (missing.length) fails.push(`实现文件不存在：${missing.join('、')}`)
      const pats = usagePatterns(t)
      if (!files.some((f) => f.text && pats.some((p) => p.test(f.text)))) fails.push(`实现文件里找不到 ${name} 的用法`)
    }
  }
  // C 结论
  if (!/^(一致|偏差：)/.test(verdict)) fails.push('结论不是「一致」或「偏差：…」')
  if (verdict.startsWith('一致') && tokenCount > 0) {
    // Figma 树里带不透明度的颜色写作「#RRGGBB@0.75」，换成 rgba(r,g,b,a) 再比
    // 图层不透明度写在 fill 前面的（「op=0.6 fill=#CCCCCC」）同样换成 rgba
    const joined = quotes.join(' ').replace(/op=([\d.]+) fill=#([0-9A-Fa-f]{6})(?!@)/g, 'fill=#$2@$1')
    for (const m of joined.matchAll(/#([0-9A-Fa-f]{6})@([\d.]+)/g)) {
      const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(m[1].slice(i, i + 2), 16))
      const rgba = `RGBA(${r},${g},${b},${Number(m[2])})`
      if (!tokenColors.includes(rgba)) fails.push(`结论写一致，但原文颜色 ${m[0]}（${rgba}）不等于任何设计变量的解析颜色`)
    }
    for (const h of joined.replace(/#[0-9A-Fa-f]{6}@[\d.]+/g, ' ').match(HEX) ?? []) {
      if (!tokenColors.includes(normColor(h))) fails.push(`结论写一致，但原文颜色 ${h} 不等于任何设计变量的解析颜色`)
    }
    for (const { name, value } of paletteColors(quotes.join(' '))) {
      if (!tokenColors.includes(value)) fails.push(`结论写一致，但原文色板 ${name}（${value}）不等于任何设计变量的解析颜色`)
    }
    fails.push(...numericMismatches(quotes.join(' '), rowTokens))
  }
  if (manual.length && !manualDone.has(id)) fails.push(`需要人工核对（${manual.join('；')}），manual-check.md 里没有 ${id} 的结论`)
  const status = fails.length ? 'FAIL' : manual.length ? 'MANUAL' : 'PASS'
  results.push({ status, id, attr, why: fails.length ? fails.join('；') : manual.length ? `${manual.join('；')} → 人工结论：${manualDone.get(id)}` : '' })
}

const count = (s) => results.filter((r) => r.status === s).length
for (const r of results) console.log(`${r.status} ${r.id} ${r.attr}${r.why ? ' ' + r.why : ''}`)
const sections = new Set(results.map((r) => r.id.split('#')[0]))
console.log(`合计 ${results.length} 行（${sections.size} 节）：PASS ${count('PASS')}，MANUAL ${count('MANUAL')}，FAIL ${count('FAIL')}`)
const orphanManual = [...manualDone.keys()].filter((k) => !results.some((r) => r.id === k && r.status === 'MANUAL'))
if (orphanManual.length) console.log(`提示：manual-check.md 里有不需要人工核对的行号：${orphanManual.join('、')}`)
process.exit(count('FAIL') ? 1 : 0)
