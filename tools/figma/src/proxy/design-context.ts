import { round2 } from '../color.js'
import type { FigmaColor, FigmaNode, FigmaPaint, FigmaTypeStyle } from '../types.js'

interface ParsedShadow {
  x: number
  y: number
  blur: number
  spread: number
  color: FigmaColor
}

// ─── 通用小工具 ───

/** var(--token) 或 var(--token, 兜底值)：能取到兜底值时返回兜底值文本并标记「已绑定变量」，否则原样返回 */
function resolveVarRef(raw: string): { value: string; bound: boolean } {
  const m = /^var\(\s*--[\w-]+\s*(?:,\s*([\s\S]+))?\)$/.exec(raw.trim())
  if (!m) return { value: raw, bound: false }
  return { value: (m[1] ?? '').trim(), bound: true }
}

/**
 * 严格的「数字 + px」：不识别百分比、hypot()、min-content 等非字面量单位——这些不是可入普查的具体取值。
 * 另外兼容 Tailwind 间距刻度里两个没有方括号的裸关键字：`px`（固定 1px）与 `0`。
 * 导出给 ddds-source.ts 复用：旧仓库源码里内联样式/CSS 声明的数值取值用同一套解释规则。
 */
export function parsePx(raw: string): number | null {
  const { value } = resolveVarRef(raw)
  const trimmed = value.trim()
  if (trimmed === 'px') return 1
  if (trimmed === '0') return 0
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec(trimmed)
  return m ? round2(Number(m[1])) : null
}

const NAMED_COLORS: Record<string, string> = { white: '#FFFFFF', black: '#000000' }

/**
 * #RGB / #RRGGBB / #RRGGBBAA / rgb() / rgba() → 归一化的 Figma 颜色（0–1 浮点）。
 * 导出给 ddds-source.ts 复用：颜色字面量（Tailwind 任意值、内联样式字符串、CSS 声明）统一走这一套解析。
 */
export function parseColorToken(raw: string): { color: FigmaColor; bound: boolean } | null {
  const { value, bound } = resolveVarRef(raw)
  const s = value.trim()
  if (s === 'transparent') return null
  let m = /^#([0-9A-Fa-f]{3})$/.exec(s)
  if (m) {
    const [r, g, b] = m[1].split('').map((c) => parseInt(c + c, 16) / 255)
    return { color: { r, g, b, a: 1 }, bound }
  }
  m = /^#([0-9A-Fa-f]{6})$/.exec(s)
  if (m) {
    const n = parseInt(m[1], 16)
    return { color: { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 }, bound }
  }
  m = /^#([0-9A-Fa-f]{8})$/.exec(s)
  if (m) {
    const hex = m[1]
    const r = parseInt(hex.slice(0, 2), 16) / 255
    const g = parseInt(hex.slice(2, 4), 16) / 255
    const b = parseInt(hex.slice(4, 6), 16) / 255
    const a = parseInt(hex.slice(6, 8), 16) / 255
    return { color: { r, g, b, a: round2(a) }, bound }
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s)
  if (m) {
    const [, r, g, b, a] = m
    return { color: { r: Number(r) / 255, g: Number(g) / 255, b: Number(b) / 255, a: a !== undefined ? round2(Number(a)) : 1 }, bound }
  }
  const named = NAMED_COLORS[s]
  return named ? parseColorToken(named) : null
}

function paint(color: FigmaColor, bound: boolean): FigmaPaint {
  return bound ? { type: 'SOLID', color, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: 'proxy' } } } : { type: 'SOLID', color }
}

/**
 * 按顶层逗号切分（不切括号内的逗号），供渐变函数列表、渐变色标共用。
 * 导出给 ddds-source.ts 复用：旧仓库源码里字面量渐变字符串的色标切分要用同一套规则。
 */
export function splitTopLevel(s: string, sep = ','): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '(') depth++
    else if (c === ')') depth = Math.max(0, depth - 1)
    else if (c === sep && depth === 0) {
      out.push(s.slice(start, i))
      start = i + 1
    }
  }
  out.push(s.slice(start))
  return out
}

/**
 * CSS 渐变角度（0deg=向上，顺时针）归一化为设计系统约定的 0–359 整数——与 paint.ts 的 gradientAngle 同一套约定。
 * 导出给 ddds-source.ts 复用。
 */
export function normalizeAngle(deg: number): number {
  return Math.round(((deg % 360) + 360) % 360)
}

/**
 * 反推一组把手位置，使现有 gradientAngle() 重新算出同一个角度——这样渐变可以复用未改动的 REST 抽取逻辑。
 * 导出给 ddds-source.ts 复用，保证两个来源的渐变角度按同一套规则归一化。
 */
export function anglesToHandles(deg: number): { x: number; y: number }[] {
  const rad = (deg * Math.PI) / 180
  return [
    { x: 0.5, y: 0.5 },
    { x: 0.5 + Math.sin(rad) * 0.5, y: 0.5 - Math.cos(rad) * 0.5 },
  ]
}

/** 解析一个 `linear-gradient(...)` 函数调用（不含外层可能的多层逗号）；无法识别时返回 null */
function parseOneGradient(fn: string): FigmaPaint | null {
  const m = /^\s*linear-gradient\((.*)\)\s*$/.exec(fn.trim())
  if (!m) return null
  const parts = splitTopLevel(m[1]).map((p) => p.trim())
  if (parts.length === 0) return null
  let angle = 180 // CSS 默认方向 to bottom
  let rest = parts
  const angleMatch = /^(-?[\d.]+)deg$/.exec(parts[0])
  if (angleMatch) {
    angle = normalizeAngle(Number(angleMatch[1]))
    rest = parts.slice(1)
  }
  const stops: { position: number; color: FigmaColor }[] = []
  for (const part of rest) {
    const stopMatch = /^(.*)\s+(-?[\d.]+)%$/.exec(part.trim())
    const colorRaw = stopMatch ? stopMatch[1] : part.trim()
    const position = stopMatch ? round2(Number(stopMatch[2]) / 100) : stops.length === 0 ? 0 : 1
    const c = parseColorToken(colorRaw)
    if (!c) continue
    stops.push({ position, color: c.color })
  }
  if (stops.length === 0) return null
  return { type: 'GRADIENT_LINEAR', gradientStops: stops, gradientHandlePositions: anglesToHandles(angle) }
}

/** style={{ backgroundImage: "..." }} 的值：可能是多层用逗号分隔的 linear-gradient(...) 叠加 */
function parseBackgroundImage(css: string): FigmaPaint[] {
  return splitTopLevel(css)
    .map((fn) => parseOneGradient(fn))
    .filter((p): p is FigmaPaint => p !== null)
}

const DIRECTION_ANGLES: Record<string, number> = { t: 0, tr: 45, r: 90, br: 135, b: 180, bl: 225, l: 270, tl: 315 }

/** Tailwind 的 bg-gradient-to-X + from-/via-/to-[...]（没有内联 style 时的备选写法） */
function classGradient(direction: string, from: string, via: string | undefined, to: string | undefined): FigmaPaint | null {
  const angle = DIRECTION_ANGLES[direction]
  const fromColor = parseColorToken(from)
  if (angle === undefined || !fromColor) return null
  const stops: { position: number; color: FigmaColor }[] = [{ position: 0, color: fromColor.color }]
  if (via) {
    const c = parseColorToken(via)
    if (c) stops.push({ position: 0.5, color: c.color })
  }
  const toColor = to ? parseColorToken(to) : null
  stops.push({ position: 1, color: toColor ? toColor.color : { ...fromColor.color, a: 0 } })
  return { type: 'GRADIENT_LINEAR', gradientStops: stops, gradientHandlePositions: anglesToHandles(angle) }
}

/** Tailwind 任意值 shadow-[...] / text-shadow-[...]：下划线分隔 x_y_blur[_spread]_颜色 */
function parseShadowToken(content: string): ParsedShadow | null {
  const parts = content.split('_')
  if (parts.length < 4) return null
  const colorRaw = parts[parts.length - 1]
  const nums = parts.slice(0, -1).map(parsePx)
  if (nums.some((n) => n === null)) return null
  const c = parseColorToken(colorRaw)
  if (!c) return null
  const [x, y, blur, spread] = nums.length === 3 ? [nums[0]!, nums[1]!, nums[2]!, 0] : (nums as number[])
  return { x, y, blur, spread, color: c.color }
}

/**
 * font-['Family:Weight'] 或 font-["Family:Weight",fallback]：字重关键字必须按此顺序匹配（Semibold 也包含 "bold」子串）。
 * 导出给 ddds-source.ts 复用：旧仓库源码里同样写法的 Tailwind 字族类。
 */
export function parseFontToken(inner: string): { family: string; weight: number } {
  const [family, weightWord] = inner.split(':')
  const w = (weightWord ?? '').toLowerCase()
  const weight = w.includes('semibold') ? 600 : w.includes('bold') ? 700 : w.includes('medium') ? 500 : 400
  return { family: family.replace(/_/g, ' '), weight }
}

// ─── 逐类名映射到普查字段 ───

interface LayoutFlags {
  vertical: boolean
  wrap: boolean
  spaceBetween: boolean
}

function detectLayout(tokens: string[]): LayoutFlags {
  return {
    vertical: tokens.includes('flex-col') || tokens.includes('flex-col-reverse'),
    wrap: tokens.includes('flex-wrap'),
    spaceBetween: tokens.includes('justify-between'),
  }
}

function ensureRadii(node: FigmaNode): number[] {
  if (!node.rectangleCornerRadii) node.rectangleCornerRadii = [0, 0, 0, 0]
  return node.rectangleCornerRadii
}

function ensureStyle(node: FigmaNode): FigmaTypeStyle {
  if (!node.style) node.style = {}
  return node.style
}

const CORNER_SIDES: Record<string, number[]> = { t: [0, 1], b: [2, 3], l: [0, 3], r: [1, 2], tl: [0], tr: [1], br: [2], bl: [3] }

/**
 * final-fix-B1（混合样式文字）：解析「没有 data-node-id 的内层元素」（典型是 <span>/<p> 文字运行段）
 * 自己的 class 列表，只挑与文字直接相关的几个属性——行高、字号、字距、字族/字重、颜色——组成一个
 * 局部样式片段（run）。只认这几类是因为这类内层元素在真实语料里就是拿来切分文字样式的（Figma 混排
 * 文本导出成多个 <span>），其余属性（flex 布局、间距等）一律不识别，避免把变体切换包装层的样式错记
 * 到祖先节点上——与此前 applyBubbleToken 只认 leading 的保守原则一致，只是把"文字相关"的范围从单一
 * 行高扩到了完整的文字样式子集。
 */
function parseRunClasses(className: string): FigmaTypeStyle {
  const style: FigmaTypeStyle = {}
  for (const token of className.split(/\s+/).filter(Boolean)) {
    let m: RegExpExecArray | null
    if ((m = /^text-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) style.fontSize = px
      else if (px === null) {
        const c = parseColorToken(m[1])
        if (c) style.fills = [paint(c.color, c.bound)]
      }
    } else if ((m = /^text-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) style.fills = [paint(c.color, false)]
    } else if ((m = /^leading-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) style.lineHeightPx = px
    } else if ((m = /^tracking-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) style.letterSpacing = px
    } else if ((m = /^font-\[['"]([^'"]+)['"]/.exec(token))) {
      const { family, weight } = parseFontToken(m[1])
      style.fontFamily = family
      style.fontWeight = weight
    }
  }
  return style
}

/** 把一个真实节点自身的 class 列表映射到普查字段；layout 由 detectLayout 提前一遍扫出，供内边距/间距分组用 */
function applyOwnClasses(node: FigmaNode, className: string, layout: LayoutFlags): void {
  const tokens = className.split(/\s+/).filter(Boolean)

  if (tokens.includes('flex-col') || tokens.includes('flex-col-reverse')) node.layoutMode = 'VERTICAL'
  else if (tokens.includes('grid') || tokens.includes('inline-grid')) node.layoutMode = 'GRID'
  else if (tokens.includes('flex') || tokens.includes('inline-flex') || tokens.includes('flex-row')) node.layoutMode = 'HORIZONTAL'
  if (layout.wrap) node.layoutWrap = 'WRAP'
  if (layout.spaceBetween) node.primaryAxisAlignItems = 'SPACE_BETWEEN'

  let gradientDirection: string | undefined
  let gradientFrom: string | undefined
  let gradientVia: string | undefined
  let gradientTo: string | undefined

  for (const token of tokens) {
    let m: RegExpExecArray | null

    // 背景色 / 背景渐变（class 写法，没有内联 style 时的备选）
    if ((m = /^bg-\[(.+)\]$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c && c.color.a > 0) (node.fills ??= []).push(paint(c.color, c.bound))
    } else if ((m = /^bg-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) (node.fills ??= []).push(paint(c.color, false))
    } else if ((m = /^bg-gradient-to-([a-z]+)$/.exec(token))) {
      gradientDirection = m[1]
    } else if ((m = /^from-\[(.+)\]$/.exec(token))) {
      gradientFrom = m[1]
    } else if ((m = /^via-\[(.+)\]$/.exec(token))) {
      gradientVia = m[1]
    } else if ((m = /^to-\[(.+)\]$/.exec(token))) {
      gradientTo = m[1]

      // 描边颜色 / 描边宽度
    } else if ((m = /^border-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) node.strokeWeight = px
      else {
        const c = parseColorToken(m[1])
        if (c) (node.strokes ??= []).push(paint(c.color, c.bound))
      }
    } else if ((m = /^border-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) (node.strokes ??= []).push(paint(c.color, false))
    } else if (token === 'border') {
      node.strokeWeight = 1
    } else if ((m = /^border-(\d+)$/.exec(token))) {
      node.strokeWeight = Number(m[1])

      // 按边描边（final-fix-B1）：border-b/border-t-[…] 等此前完全不识别；类型里没有按边描边宽度这个
      // 字段，统一落到 strokeWeight 上（与不分边的 border-[…] 一致），颜色仍走同节点的 border-[hex] 分支
    } else if ((m = /^border-[tblr]-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) node.strokeWeight = px
      else {
        const c = parseColorToken(m[1])
        if (c) (node.strokes ??= []).push(paint(c.color, c.bound))
      }
    } else if ((m = /^border-[tblr]-(\d+)$/.exec(token))) {
      node.strokeWeight = Number(m[1])
    } else if (/^border-[tblr]$/.test(token)) {
      node.strokeWeight = 1

      // 圆角
    } else if ((m = /^rounded-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) node.cornerRadius = px
    } else if ((m = /^rounded-(t|r|b|l|tl|tr|bl|br)-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[2])
      if (px !== null) {
        const radii = ensureRadii(node)
        for (const idx of CORNER_SIDES[m[1]]) radii[idx] = px
      }

      // 内边距（Tailwind 间距刻度除了 [Npx]，还有两个裸关键字：0 与 px＝固定 1px）
    } else if ((m = /^p-\[(.+)\]$/.exec(token)) || (m = /^p-(0|px)$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) {
        node.paddingLeft = px
        node.paddingRight = px
        node.paddingTop = px
        node.paddingBottom = px
      }
    } else if ((m = /^p([xytrbl])-\[(.+)\]$/.exec(token)) || (m = /^p([xytrbl])-(0|px)$/.exec(token))) {
      const px = parsePx(m[2])
      if (px !== null) {
        if (m[1] === 'x' || m[1] === 'l') node.paddingLeft = px
        if (m[1] === 'x' || m[1] === 'r') node.paddingRight = px
        if (m[1] === 'y' || m[1] === 't') node.paddingTop = px
        if (m[1] === 'y' || m[1] === 'b') node.paddingBottom = px
      }

      // 间距（gap）：按主轴/交叉轴分配到 itemSpacing / counterAxisSpacing；同样要兼容 0 与 px 两个裸关键字
    } else if ((m = /^gap-\[(.+)\]$/.exec(token)) || (m = /^gap-(0|px)$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) {
        node.itemSpacing = px
        node.counterAxisSpacing = px
      }
    } else if ((m = /^gap-([xy])-\[(.+)\]$/.exec(token)) || (m = /^gap-([xy])-(0|px)$/.exec(token))) {
      const px = parsePx(m[2])
      if (px !== null) {
        const isPrimary = layout.vertical ? m[1] === 'y' : m[1] === 'x'
        if (isPrimary) node.itemSpacing = px
        else node.counterAxisSpacing = px
      }

      // 文字：字号 / 颜色（同一个 text-[…] 语法身兼二职，用内容形态区分）。final-fix-B1：
      // 1) 字号加 px>0 保护——text-[0px] 是「多段混排文字」的占位值（配合子级 span 分别定字号），
      //    不是真的 0 号字，与 leading-[0] 的占位保护同理；
      // 2) 颜色不再直接推进 node.fills（那样会把祖先容器上的文字色误记成它的背景填充，:327-333），
      //    改存到 style.fills——只有这个节点最终确实是文字叶子时才会被提升为 node.fills（见 finalizeTextStyle），
      //    容器本身（有真实子节点）永远不会因为这行 text-[…] 产生自己的 fill
    } else if ((m = /^text-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) ensureStyle(node).fontSize = px
      else if (px === null) {
        const c = parseColorToken(m[1])
        if (c) ensureStyle(node).fills = [paint(c.color, c.bound)]
      }
    } else if ((m = /^text-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) ensureStyle(node).fills = [paint(c.color, false)]
    } else if ((m = /^leading-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) ensureStyle(node).lineHeightPx = px
    } else if ((m = /^tracking-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) ensureStyle(node).letterSpacing = px
    } else if ((m = /^font-\[['"]([^'"]+)['"]/.exec(token))) {
      const { family, weight } = parseFontToken(m[1])
      const style = ensureStyle(node)
      style.fontFamily = family
      style.fontWeight = weight

      // 尺寸
    } else if ((m = /^size-\[(.+)\]$/.exec(token))) {
      const [wRaw, hRaw] = m[1].split('_')
      const w = parsePx(wRaw)
      const h = hRaw !== undefined ? parsePx(hRaw) : w
      if (w !== null && h !== null) setBox(node, w, h)
    } else if ((m = /^w-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) setBox(node, px, node.absoluteBoundingBox?.height ?? px)
    } else if ((m = /^h-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) setBox(node, node.absoluteBoundingBox?.width ?? px, px)

      // 透明度
    } else if ((m = /^opacity-\[(.+)\]$/.exec(token))) {
      const v = Number(resolveVarRef(m[1]).value)
      if (Number.isFinite(v)) node.opacity = round2(v)
    } else if ((m = /^opacity-(\d+)$/.exec(token))) {
      node.opacity = round2(Number(m[1]) / 100)

      // 阴影 / 文字投影
    } else if ((m = /^(?:text-)?shadow-\[(.+)\]$/.exec(token))) {
      const shadow = parseShadowToken(m[1])
      if (shadow) (node.effects ??= []).push({ type: 'DROP_SHADOW', offset: { x: shadow.x, y: shadow.y }, radius: shadow.blur, spread: shadow.spread, color: shadow.color })
    }
  }

  if (gradientDirection && gradientFrom) {
    const gradient = classGradient(gradientDirection, gradientFrom, gradientVia, gradientTo)
    if (gradient) (node.fills ??= []).push(gradient)
  }
}

function setBox(node: FigmaNode, width: number, height: number): void {
  node.absoluteBoundingBox = { x: 0, y: 0, width, height }
}

/** style={{ backgroundImage: "..." }}：目前只关心背景渐变（其余如 containerType、fontVariationSettings 与普查字段无关） */
function applyStyle(node: FigmaNode, styleRaw: string): void {
  const m = /backgroundImage\s*:\s*(["'`])([\s\S]*?)\1/.exec(styleRaw)
  if (!m) return
  const gradients = parseBackgroundImage(m[2])
  if (gradients.length > 0) node.fills = [...(node.fills ?? []), ...gradients]
}

// ─── 标签级词法扫描：把设计上下文文本切成开始/自闭合/结束标签与文本 ───

type Tag = { kind: 'open' | 'selfclose'; name: string; attrs: string } | { kind: 'close'; name: string } | { kind: 'text'; value: string }

function tokenize(text: string): Tag[] {
  const tokens: Tag[] = []
  const n = text.length
  let i = 0
  while (i < n) {
    if (text[i] !== '<') {
      const next = text.indexOf('<', i)
      const end = next === -1 ? n : next
      tokens.push({ kind: 'text', value: text.slice(i, end) })
      i = end
      continue
    }
    if (text[i + 1] === '/') {
      const end = text.indexOf('>', i)
      if (end === -1) break
      tokens.push({ kind: 'close', name: text.slice(i + 2, end).trim() })
      i = end + 1
      continue
    }
    if (!/[A-Za-z]/.test(text[i + 1] ?? '')) {
      tokens.push({ kind: 'text', value: '<' })
      i++
      continue
    }
    let j = i + 1
    while (j < n && /[\w.]/.test(text[j])) j++
    const name = text.slice(i + 1, j)
    let k = j
    let quote: string | null = null
    let depth = 0
    while (k < n) {
      const c = text[k]
      if (quote) {
        if (c === '\\' && quote !== '`') k += 2
        else {
          if (c === quote) quote = null
          k++
        }
        continue
      }
      if (c === '"' || c === "'" || c === '`') {
        quote = c
        k++
        continue
      }
      if (c === '{') {
        depth++
        k++
        continue
      }
      if (c === '}') {
        depth = Math.max(0, depth - 1)
        k++
        continue
      }
      if (c === '>' && depth === 0) break
      k++
    }
    const raw = text.slice(j, k)
    const selfClosing = /\/\s*$/.test(raw)
    tokens.push({ kind: selfClosing ? 'selfclose' : 'open', name, attrs: selfClosing ? raw.replace(/\/\s*$/, '') : raw })
    i = k + 1
  }
  return tokens
}

function extractAttr(attrs: string, name: string): string | undefined {
  const m = new RegExp(`\\b${name}="((?:[^"\\\\]|\\\\.)*)"`).exec(attrs)
  return m?.[1]
}

/**
 * 只认字面量 className：`className="..."` 或变体切换组件常见的 `className={className || "..."}`。
 * 模板字符串写法（如 `` className={`relative ${cond ? "a" : "b"}`} ``）不解析——这类写法目前只出现在
 * 没有字面量 data-node-id 的变体包装层上（真实语料已核对过），不影响现有数据；如果未来出现在真实
 * 节点上，会退化为「拿不到 class」，即该元素除了嵌套关系外不产生任何取值，不会误解析出错误的值。
 */
function extractClassName(attrs: string): string {
  let m = /className=\{\s*className\s*\|\|\s*"((?:[^"\\]|\\.)*)"\s*\}/.exec(attrs)
  if (m) return m[1]
  m = /className="((?:[^"\\]|\\.)*)"/.exec(attrs)
  return m?.[1] ?? ''
}

function extractStyle(attrs: string): string | undefined {
  const m = /style=\{\{([\s\S]*?)\}\}/.exec(attrs)
  return m?.[1]
}

// ─── 构树：只有带字面量 data-node-id 的元素才成为普查节点；其余元素透明，仅供文本/行高冒泡与继续向下遍历 ───

/**
 * Fix round 2 → final-fix-B1：祖先文字上下文继承，与 ddds-source.ts 的同名概念一致——那边是 JSX 祖先，
 * 这里是「带 data-node-id 的祖先节点或透明包装层」，但规则相同：自己声明的优先，否则沿用祖先；某个
 * 字段未定义表示「这层没有继承到任何声明」，交给 toTypography 的缺省值兜底。final-fix-B1 把 Fix round 2
 * 时只有 weight/family 的上下文，扩到完整的文字上下文（字号、行高、字距、颜色），修复子节点因为没有
 * 自己的字号/颜色类而在 toTypography 里判空消失、以及容器自己的文字色被错记成 fill 这两个问题
 * （final-fix-B.md B1）。颜色用 FigmaTypeStyle.fills 表示（与「节点自己声明」的 style.fills 同构），
 * 只有确定这个节点最终是文字叶子时才会被提升为节点级的 node.fills（见 finalizeTextStyle），容器节点
 * （有真实子节点）永远不会因为继承或自己声明的文字色产生一条 fill。导出给 ddds-source.ts 复用，两个
 * 适配器对「祖先」的定义不同，但继承规则本身是同一个概念，用同一个类型能少一处重复。
 */
export interface FontCtx {
  weight?: number
  family?: string
  fontSize?: number
  lineHeightPx?: number
  letterSpacing?: number
  fills?: FigmaPaint[]
}
export const EMPTY_FONT_CTX: FontCtx = {}

interface Frame {
  tagName: string
  node: FigmaNode | null
  text: string[]
  /** 这个节点自己（若是真实节点）与其子孙元素应该继承的文字上下文——自己没有声明就沿用外层传入的 */
  ctx: FontCtx
  /**
   * final-fix-B1（混合样式文字）：没有 data-node-id 的直接内层元素（<span> 一类文字运行段）自己声明的
   * 文字样式片段，按遇到的顺序收集。只有这个 Frame 最终确定是文字叶子时才会用到（finalizeTextStyle）：
   * 第一个 run 并入基础样式（对应 Figma 真实数据里"base style = 首段文字样式"的语义），其余的进
   * styleOverrideTable（提取器 extract/text.ts、extract/paint.ts 已经会读这张表）。
   */
  runs: FigmaTypeStyle[]
}

function nearestReal(stack: Frame[]): Frame | undefined {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].node) return stack[i]
  return undefined
}

/** run 的字段逐个覆盖到 style 上——run 比节点自己声明的、以及祖先继承来的都更具体（离文字最近），只在 run 有声明时才覆盖 */
function overlayRun(style: FigmaTypeStyle, run: FigmaTypeStyle): void {
  if (run.fontSize !== undefined) style.fontSize = run.fontSize
  if (run.lineHeightPx !== undefined) style.lineHeightPx = run.lineHeightPx
  if (run.letterSpacing !== undefined) style.letterSpacing = run.letterSpacing
  if (run.fontFamily !== undefined) style.fontFamily = run.fontFamily
  if (run.fontWeight !== undefined) style.fontWeight = run.fontWeight
}

/**
 * 文字叶子最终定型：先用祖先上下文兜底节点自己没声明的字段，再叠加第一个 run（如果有）作为基础样式
 * 的一部分，其余 run 各自进 styleOverrideTable。颜色（node.fills）优先级：第一个 run 自己的颜色 >
 * 节点自己声明或继承来的颜色；只在 node.fills 还是空的时候才赋值——backgroundImage 渐变
 * （applyStyle 已经写好的 node.fills）不会被这里覆盖掉。
 */
function finalizeTextStyle(node: FigmaNode, ctx: FontCtx, runs: FigmaTypeStyle[]): void {
  const style = ensureStyle(node)
  if (style.fontWeight === undefined && ctx.weight !== undefined) style.fontWeight = ctx.weight
  if (style.fontFamily === undefined && ctx.family !== undefined) style.fontFamily = ctx.family
  if (style.fontSize === undefined && ctx.fontSize !== undefined) style.fontSize = ctx.fontSize
  if (style.lineHeightPx === undefined && ctx.lineHeightPx !== undefined) style.lineHeightPx = ctx.lineHeightPx
  if (style.letterSpacing === undefined && ctx.letterSpacing !== undefined) style.letterSpacing = ctx.letterSpacing
  const ownOrInheritedFills = style.fills ?? ctx.fills

  const [first, ...rest] = runs
  if (first) overlayRun(style, first)
  const resolvedFills = first?.fills ?? ownOrInheritedFills
  if ((!node.fills || node.fills.length === 0) && resolvedFills) node.fills = resolvedFills

  if (rest.length > 0) {
    const table: Record<string, FigmaTypeStyle> = {}
    rest.forEach((r, i) => (table[String(i)] = r))
    node.styleOverrideTable = table
  }
}

/**
 * final-fix-B1（条件 id）：元素用 `id={cond ? "node-A_B" : "node-C_D"}` 代替 data-node-id 时
 * （常见于变体切换组件，两个分支对应设计里两个不同状态各自的真实节点），此前一律当透明元素处理，
 * 元素自己的样式类全部丢失。这里只在「形状可以确认」时才提取：从 `id={...}` 里找出所有带引号的
 * 字符串候选，要求全部形如 `node-<数字>_<数字>`（与真实语料 data-node-id 的转换关系一致）——全部
 * 满足才算"无歧义"，取第一个分支；不满足（有非字面量分支、或字面量不是这个形状）时不猜测，保持透明。
 */
function extractConditionalNodeId(attrs: string): string | undefined {
  const m = /\bid=\{([^}]*)\}/.exec(attrs)
  if (!m) return undefined
  const literals = [...m[1].matchAll(/"([^"]*)"/g)].map((x) => x[1])
  if (literals.length === 0 || !literals.every((l) => /^node-\d+_\d+$/.test(l))) return undefined
  return literals[0]!.replace(/^node-(\d+)_(\d+)$/, '$1:$2')
}

/**
 * 解析一份设计上下文文本（React + Tailwind），还原出带 data-node-id 的元素构成的节点树。
 * 顶层返回值是「没有带 id 的祖先」的那些节点——可能来自同一个文件里多个独立的顶层组件函数。
 */
export function parseDesignContext(text: string, fileLabel: string): FigmaNode[] {
  const roots: FigmaNode[] = []
  const stack: Frame[] = []

  const finalizeText = (frame: Frame, node: FigmaNode): void => {
    if (node.children && node.children.length > 0) return // 有真实子节点，不是文字叶子
    const hasText = frame.text.join('').trim().length > 0
    if (hasText) {
      node.type = 'TEXT'
      finalizeTextStyle(node, frame.ctx, frame.runs)
    }
  }

  for (const tok of tokenize(text)) {
    if (tok.kind === 'text') {
      const target = nearestReal(stack)
      if (target && tok.value.trim()) target.text.push(tok.value)
      continue
    }
    if (tok.kind === 'close') {
      const frame = stack.pop()
      if (frame?.node) finalizeText(frame, frame.node)
      continue
    }

    // open / selfclose：共用同一套属性解析。final-fix-B1：没有字面量 data-node-id 时，再尝试从
    // id={cond ? "node-…" : …} 这种条件表达式里取一个无歧义的节点 id（见 extractConditionalNodeId）
    const id = extractAttr(tok.attrs, 'data-node-id') ?? extractConditionalNodeId(tok.attrs)
    const name = extractAttr(tok.attrs, 'data-name')
    const className = extractClassName(tok.attrs)
    const styleRaw = extractStyle(tok.attrs)
    // Fix round 2：外层传入的祖先文字上下文——栈顶就是当前最近的封闭元素（无论是否真实节点），
    // 栈为空说明在根层级，没有任何祖先可继承
    const parentCtx = stack.length > 0 ? stack[stack.length - 1]!.ctx : EMPTY_FONT_CTX

    if (id) {
      const node: FigmaNode = { id, name: name ?? id, type: 'FRAME' }
      const layout = detectLayout(className.split(/\s+/))
      if (className) applyOwnClasses(node, className, layout)
      if (styleRaw) applyStyle(node, styleRaw)
      // 自己声明的优先，否则沿用祖先传入的；这个 ctx 既用来兜底节点自己（finalizeText 里，
      // 如果它最终是文字叶子），也继续传给它自己的子孙元素
      const ctx: FontCtx = {
        weight: node.style?.fontWeight ?? parentCtx.weight,
        family: node.style?.fontFamily ?? parentCtx.family,
        fontSize: node.style?.fontSize ?? parentCtx.fontSize,
        lineHeightPx: node.style?.lineHeightPx ?? parentCtx.lineHeightPx,
        letterSpacing: node.style?.letterSpacing ?? parentCtx.letterSpacing,
        fills: node.style?.fills ?? parentCtx.fills,
      }
      const parent = nearestReal(stack)
      if (parent) (parent.node!.children ??= []).push(node)
      else roots.push(node)
      const frame: Frame = { tagName: tok.name, node, text: [], ctx, runs: [] }
      if (tok.kind === 'selfclose') finalizeText(frame, node)
      else stack.push(frame)
    } else {
      // 透明元素：只吸收文字相关的 run 样式（parseRunClasses），继续维持标签嵌套栈以保证配对正确；
      // 透明元素自己不声明文字上下文（真实语料里没有这种写法），原样传递祖先的 ctx
      const target = nearestReal(stack)
      if (target?.node && className) {
        const run = parseRunClasses(className)
        if (Object.keys(run).length > 0) target.runs.push(run)
      }
      if (tok.kind === 'open') stack.push({ tagName: tok.name, node: null, text: [], ctx: parentCtx, runs: [] })
    }
  }

  void fileLabel // 目前解析不区分来源文件，保留参数是为了让调用方（去重/溯源）传入文件名，接口更贴合未来按来源展示的需要
  return roots
}
