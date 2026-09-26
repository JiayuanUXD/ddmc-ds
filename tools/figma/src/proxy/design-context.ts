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

/** 只吸收「没有 data-node-id 的内层元素」里与行高相关的类名——其余属性一律不冒泡，避免把变体切换包装层的样式错记到祖先节点上 */
function applyBubbleToken(node: FigmaNode, token: string): void {
  const m = /^leading-\[(.+)\]$/.exec(token)
  if (!m) return
  const px = parsePx(m[1])
  if (px !== null && px > 0) ensureStyle(node).lineHeightPx = px
}

function applyBubbleClasses(node: FigmaNode, className: string): void {
  for (const token of className.split(/\s+/).filter(Boolean)) applyBubbleToken(node, token)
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

      // 文字：字号 / 颜色（同一个 text-[…] 语法身兼二职，用内容形态区分）
    } else if ((m = /^text-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) ensureStyle(node).fontSize = px
      else {
        const c = parseColorToken(m[1])
        if (c) (node.fills ??= []).push(paint(c.color, c.bound))
      }
    } else if ((m = /^text-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) (node.fills ??= []).push(paint(c.color, false))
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
 * Fix round 2：祖先字重（可选带字族）继承上下文，与 ddds-source.ts 的同名概念一致——那边是 JSX 祖先，
 * 这里是「带 data-node-id 的祖先节点」，但规则相同：自己声明的优先，否则沿用祖先；weight/family
 * 未定义表示「这层没有继承到任何声明」，交给 toTypography 的缺省值兜底。导出给 ddds-source.ts
 * 复用，两个适配器对「祖先」的定义不同（一个按 JSX 嵌套、一个按 data-node-id 节点），但继承规则
 * 本身是同一个概念，用同一个类型与空值常量能少一处重复。
 */
export interface FontCtx {
  weight?: number
  family?: string
}
export const EMPTY_FONT_CTX: FontCtx = {}

interface Frame {
  tagName: string
  node: FigmaNode | null
  text: string[]
  /** 这个节点自己（若是真实节点）与其子孙元素应该继承的字重/字族——自己没有声明就沿用外层传入的 */
  ctx: FontCtx
}

function nearestReal(stack: Frame[]): Frame | undefined {
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].node) return stack[i]
  return undefined
}

/** 把祖先继承来的字重/字族兜底到节点自己的样式上——只在节点自己没有声明时才用，节点自己声明的（已经写在 style 里）优先且不会被覆盖 */
function applyFontCtx(node: FigmaNode, ctx: FontCtx): void {
  if (ctx.weight === undefined && ctx.family === undefined) return
  const style = ensureStyle(node)
  if (style.fontWeight === undefined && ctx.weight !== undefined) style.fontWeight = ctx.weight
  if (style.fontFamily === undefined && ctx.family !== undefined) style.fontFamily = ctx.family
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
      applyFontCtx(node, frame.ctx)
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

    // open / selfclose：共用同一套属性解析
    const id = extractAttr(tok.attrs, 'data-node-id')
    const name = extractAttr(tok.attrs, 'data-name')
    const className = extractClassName(tok.attrs)
    const styleRaw = extractStyle(tok.attrs)
    // Fix round 2：外层传入的祖先字重/字族上下文——栈顶就是当前最近的封闭元素（无论是否真实节点），
    // 栈为空说明在根层级，没有任何祖先可继承
    const parentCtx = stack.length > 0 ? stack[stack.length - 1]!.ctx : EMPTY_FONT_CTX

    if (id) {
      const node: FigmaNode = { id, name: name ?? id, type: 'FRAME' }
      const layout = detectLayout(className.split(/\s+/))
      if (className) applyOwnClasses(node, className, layout)
      if (styleRaw) applyStyle(node, styleRaw)
      // 自己声明的字重/字族优先，否则沿用祖先传入的；这个 ctx 既用来兜底节点自己（finalizeText 里，
      // 如果它最终是文字叶子），也继续传给它自己的子孙元素
      const ctx: FontCtx = { weight: node.style?.fontWeight ?? parentCtx.weight, family: node.style?.fontFamily ?? parentCtx.family }
      const parent = nearestReal(stack)
      if (parent) (parent.node!.children ??= []).push(node)
      else roots.push(node)
      const frame: Frame = { tagName: tok.name, node, text: [], ctx }
      if (tok.kind === 'selfclose') finalizeText(frame, node)
      else stack.push(frame)
    } else {
      // 透明元素：只吸收行高一类会冒泡的类名，继续维持标签嵌套栈以保证配对正确；
      // 透明元素自己不声明字重/字族（真实语料里没有这种写法），原样传递祖先的 ctx
      const target = nearestReal(stack)
      if (target?.node && className) applyBubbleClasses(target.node, className)
      if (tok.kind === 'open') stack.push({ tagName: tok.name, node: null, text: [], ctx: parentCtx })
    }
  }

  void fileLabel // 目前解析不区分来源文件，保留参数是为了让调用方（去重/溯源）传入文件名，接口更贴合未来按来源展示的需要
  return roots
}
