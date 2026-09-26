import type { ColorValue, FigmaColor } from './types.js'

export function round2(v: number): number {
  return Math.round(v * 100) / 100
}

function channelToHex(c: number): string {
  const v = Math.max(0, Math.min(255, Math.round(c * 255)))
  return v.toString(16).padStart(2, '0').toUpperCase()
}

/** Figma 颜色（0–1 浮点）转 #RRGGBB（大写），忽略透明度 */
export function toHex(c: FigmaColor): string {
  return `#${channelToHex(c.r)}${channelToHex(c.g)}${channelToHex(c.b)}`
}

/** 归一化颜色值：alpha = 颜色自身 a × 填充 opacity，保留两位小数 */
export function colorValue(c: FigmaColor, paintOpacity = 1): ColorValue {
  return { hex: toHex(c), alpha: round2((c.a ?? 1) * paintOpacity) }
}

/** 颜色值的键：不透明时为 #RRGGBB，否则为 #RRGGBB@alpha */
export function colorKey(v: ColorValue): string {
  return v.alpha === 1 ? v.hex : `${v.hex}@${v.alpha}`
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9A-Fa-f]{6})$/.exec(hex)
  if (!m) throw new Error(`不是 #RRGGBB 格式的颜色：${hex}`)
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** sRGB（0–255）→ CIELAB（D65 白点） */
export function rgbToLab([r, g, b]: [number, number, number]): [number, number, number] {
  const lin = (c: number): number => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const R = lin(r)
  const G = lin(g)
  const B = lin(b)
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const fx = f(x)
  const fy = f(y)
  const fz = f(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

const labCache = new Map<string, [number, number, number]>()

export function hexToLab(hex: string): [number, number, number] {
  let lab = labCache.get(hex)
  if (!lab) {
    lab = rgbToLab(hexToRgb(hex))
    labCache.set(hex, lab)
  }
  return lab
}

/** CIEDE2000 色差（按 Sharma, Wu, Dalal 2005 的实现说明） */
export function deltaE2000(lab1: [number, number, number], lab2: [number, number, number]): number {
  const [L1, a1, b1] = lab1
  const [L2, a2, b2] = lab2
  const rad = Math.PI / 180
  const pow7 = (v: number): number => Math.pow(v, 7)
  const C1 = Math.hypot(a1, b1)
  const C2 = Math.hypot(a2, b2)
  const Cbar = (C1 + C2) / 2
  const G = 0.5 * (1 - Math.sqrt(pow7(Cbar) / (pow7(Cbar) + pow7(25))))
  const a1p = (1 + G) * a1
  const a2p = (1 + G) * a2
  const C1p = Math.hypot(a1p, b1)
  const C2p = Math.hypot(a2p, b2)
  const hue = (b: number, ap: number): number => {
    if (b === 0 && ap === 0) return 0
    const h = Math.atan2(b, ap) / rad
    return h >= 0 ? h : h + 360
  }
  const h1p = hue(b1, a1p)
  const h2p = hue(b2, a2p)
  const dLp = L2 - L1
  const dCp = C2p - C1p
  let dhp: number
  if (C1p * C2p === 0) dhp = 0
  else if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p
  else if (h2p - h1p > 180) dhp = h2p - h1p - 360
  else dhp = h2p - h1p + 360
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad)
  const Lbarp = (L1 + L2) / 2
  const Cbarp = (C1p + C2p) / 2
  let hbarp: number
  if (C1p * C2p === 0) hbarp = h1p + h2p
  else if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2
  else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2
  else hbarp = (h1p + h2p - 360) / 2
  const T =
    1 -
    0.17 * Math.cos((hbarp - 30) * rad) +
    0.24 * Math.cos(2 * hbarp * rad) +
    0.32 * Math.cos((3 * hbarp + 6) * rad) -
    0.2 * Math.cos((4 * hbarp - 63) * rad)
  const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2))
  const Rc = 2 * Math.sqrt(pow7(Cbarp) / (pow7(Cbarp) + pow7(25)))
  const Sl = 1 + (0.015 * Math.pow(Lbarp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbarp - 50, 2))
  const Sc = 1 + 0.045 * Cbarp
  const Sh = 1 + 0.015 * Cbarp * T
  const Rt = -Math.sin(2 * dTheta * rad) * Rc
  return Math.sqrt(
    Math.pow(dLp / Sl, 2) + Math.pow(dCp / Sc, 2) + Math.pow(dHp / Sh, 2) + Rt * (dCp / Sc) * (dHp / Sh),
  )
}

export function deltaEHex(hex1: string, hex2: string): number {
  return deltaE2000(hexToLab(hex1), hexToLab(hex2))
}

// ── 颜色字符串解析：唯一实现（阶段 3 任务 4 需求 3）───────────────────────────
// 合并自三处原本各自维护的重复解析：design-context.ts 的 parseColorToken（Tailwind 任意值/内联
// 样式，支持 3/6/8 位十六进制、var()、具名颜色 white/black、'transparent'）、compare-figma.ts 的
// parseColor（Figma 核对文件颜色字面量，6/8 位十六进制 + rgb()/rgba()，大小写不敏感）、
// coverage.ts 的 parseCssColor（tokens.json 里已解析好的 #RRGGBB/rgba() 取值，不合法时报错）。
// 三处原实现在受支持的写法上有细微差异（是否认 var()/具名颜色/3 位简写，rgb()/rgba() 是否大小写
// 敏感），但没有一处会真的收到另一处才支持、自己不支持的写法（design-context.ts 的输入永远来自
// Tailwind 生成的小写类名；compare-figma.ts/coverage.ts 的输入永远是 6 位十六进制或小写 rgba()）——
// 合并成这一份「支持写法取三者并集」的实现，对三处的真实输入行为不变（tools/figma/test/
// compare-figma.test.ts、proxy-design-context.test.ts、coverage.test.ts 三个既有测试套件零改动
// 全部通过就是证据），只是解析裸颜色字符串这一步不再各自维护一份。
export interface ParsedColorToken {
  color: FigmaColor
  /** 是否解析自 var(--x, 兜底值) 的兜底值——design-context.ts/ddds-source.ts 用来标记「已绑定变量」，
   * compare-figma.ts/coverage.ts 不关心这个字段（它们的输入永远不是 var() 引用） */
  bound: boolean
}

const NAMED_COLORS: Record<string, string> = { white: '#FFFFFF', black: '#000000' }

/** var(--token) 或 var(--token, 兜底值)：能取到兜底值时返回兜底值文本并标记「已绑定变量」，否则原样返回。
 * design-context.ts 的 parsePx（长度解析，不是颜色）也要用这同一份，一并从这里导出。 */
export function resolveVarRef(raw: string): { value: string; bound: boolean } {
  const m = /^var\(\s*--[\w-]+\s*(?:,\s*([\s\S]+))?\)$/.exec(raw.trim())
  if (!m) return { value: raw, bound: false }
  return { value: (m[1] ?? '').trim(), bound: true }
}

/**
 * 十六进制（3/6/8 位）或 rgb()/rgba() 颜色字符串 → 归一化的 Figma 颜色（0–1 浮点）；支持
 * var(--x[, 兜底值])（能取到兜底值按兜底值解析并标记 bound=true，取不到兜底值时原样返回、不是
 * 合法颜色写法，解析为 null）、具名颜色 white/black；'transparent' 返回 null（不产生实色填充，
 * design-context.ts 的既定行为）。大小写、rgb()/rgba() 关键字与逗号间距均不敏感。解析失败返回
 * null，不抛异常——调用方（如 coverage.ts 的 parseCssColor）按自己的需要决定失败时是否报错。
 */
export function parseColorToken(raw: string): ParsedColorToken | null {
  const { value, bound } = resolveVarRef(raw)
  const s = value.trim()
  if (s.toLowerCase() === 'transparent') return null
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
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s)
  if (m) {
    const [, r, g, b, a] = m
    return { color: { r: Number(r) / 255, g: Number(g) / 255, b: Number(b) / 255, a: a !== undefined ? round2(Number(a)) : 1 }, bound }
  }
  const named = NAMED_COLORS[s.toLowerCase()]
  return named ? parseColorToken(named) : null
}
