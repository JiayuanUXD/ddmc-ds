/**
 * 超椭圆（squircle / iOS 连续圆角）路径算法。
 *
 * 参考 Figma 官方博客《Desperately Seeking Squircles》
 * （https://www.figma.com/blog/desperately-seeking-squircles/）公开的几何推导，
 * 以及该推导的开源实现 figma-squircle（https://github.com/phamfoo/figma-squircle ，MIT）。
 * 本文件是基于同一套公开几何公式的独立实现（变量命名、结构按本仓库风格重写），
 * 只支持四角同半径（`<Squircle radius>` 只暴露一个 radius），
 * 因此略去了原实现中处理四角不同半径的 `distribute.ts` 归一化步骤。
 *
 * 角度、比例（90°、45°、√2、三等分…）是这套连续圆角几何本身的常数，不是设计变量，
 * 不受「禁止写死数值」约束（该约束针对颜色/间距/尺寸等设计取值，见 CLAUDE.md 全局规则）；
 * 唯一的设计取值输入是 `radius`（像素）与 `smoothing`（0~1），由调用方从 `values.radius.*` 读取后传入。
 */

interface CornerGeometry {
  /** 圆弧半径（已按可用空间裁剪） */
  radius: number
  /** 三段贝塞尔中，直线段→曲线段的控制点距离（图中 a、b 段） */
  a: number
  b: number
  /** 圆弧与直线段之间的过渡控制点距离（图中 c、d 段） */
  c: number
  d: number
  /** 该角在两条边上各自占用的长度 */
  p: number
  /** 圆弧本身跨越的弦长 */
  arcLength: number
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180
}

/** 数字格式化：保留 4 位小数，并把 -0 归一成 0，方便得到干净、确定性的输出 */
function fmt(n: number): string {
  const rounded = Number(n.toFixed(4))
  return (rounded === 0 ? 0 : rounded).toString()
}

/**
 * 计算一个角的路径参数。budget 是该角在较短边上最多能占用的长度
 * （四角同半径时就是 `min(width, height) / 2`）。
 *
 * smoothing 越大，圆弧本身（arcLength）越短、直线过渡段（a/b/c/d）越长，
 * 曲率变化更平缓，视觉上更接近 iOS 的连续圆角；smoothing = 0 时退化为
 * 一段跨度 90°的标准圆弧，等价于普通 border-radius。
 */
function cornerGeometry(radius: number, smoothing: number, budget: number): CornerGeometry {
  if (radius <= 0) return { radius: 0, a: 0, b: 0, c: 0, d: 0, p: 0, arcLength: 0 }

  // p = (1 + smoothing) * radius：这个角在每条边上占用的长度（Figma 博客图 12.2）
  let p = (1 + smoothing) * radius
  let s = smoothing
  const maxSmoothing = budget / radius - 1
  if (s > maxSmoothing) s = maxSmoothing
  if (p > budget) p = budget

  // smoothing 越大，圆弧本身跨越的角度越小；s = 0 时是标准的 90°
  const arcMeasure = 90 * (1 - s)
  const arcLength = Math.sin(toRadians(arcMeasure / 2)) * radius * Math.SQRT2

  const alpha = (90 - arcMeasure) / 2
  const p3ToP4 = radius * Math.tan(toRadians(alpha / 2))

  const beta = 45 * s
  const c = p3ToP4 * Math.cos(toRadians(beta))
  const d = c * Math.tan(toRadians(beta))

  const b = (p - arcLength - c - d) / 3
  const a = 2 * b

  return { radius, a, b, c, d, p, arcLength }
}

/** 四个角方向各自的三段路径片段（相对坐标，跟随 SVG 路径的当前笔触位置） */
function topRightSegment(g: CornerGeometry): string {
  if (!g.radius) return `l ${fmt(g.p)} 0`
  return (
    `c ${fmt(g.a)} 0 ${fmt(g.a + g.b)} 0 ${fmt(g.a + g.b + g.c)} ${fmt(g.d)} ` +
    `a ${fmt(g.radius)} ${fmt(g.radius)} 0 0 1 ${fmt(g.arcLength)} ${fmt(g.arcLength)} ` +
    `c ${fmt(g.d)} ${fmt(g.c)} ${fmt(g.d)} ${fmt(g.b + g.c)} ${fmt(g.d)} ${fmt(g.a + g.b + g.c)}`
  )
}

function bottomRightSegment(g: CornerGeometry): string {
  if (!g.radius) return `l 0 ${fmt(g.p)}`
  return (
    `c 0 ${fmt(g.a)} 0 ${fmt(g.a + g.b)} ${fmt(-g.d)} ${fmt(g.a + g.b + g.c)} ` +
    `a ${fmt(g.radius)} ${fmt(g.radius)} 0 0 1 ${fmt(-g.arcLength)} ${fmt(g.arcLength)} ` +
    `c ${fmt(-g.c)} ${fmt(g.d)} ${fmt(-(g.b + g.c))} ${fmt(g.d)} ${fmt(-(g.a + g.b + g.c))} ${fmt(g.d)}`
  )
}

function bottomLeftSegment(g: CornerGeometry): string {
  if (!g.radius) return `l ${fmt(-g.p)} 0`
  return (
    `c ${fmt(-g.a)} 0 ${fmt(-(g.a + g.b))} 0 ${fmt(-(g.a + g.b + g.c))} ${fmt(-g.d)} ` +
    `a ${fmt(g.radius)} ${fmt(g.radius)} 0 0 1 ${fmt(-g.arcLength)} ${fmt(-g.arcLength)} ` +
    `c ${fmt(-g.d)} ${fmt(-g.c)} ${fmt(-g.d)} ${fmt(-(g.b + g.c))} ${fmt(-g.d)} ${fmt(-(g.a + g.b + g.c))}`
  )
}

function topLeftSegment(g: CornerGeometry): string {
  if (!g.radius) return `l 0 ${fmt(-g.p)}`
  return (
    `c 0 ${fmt(-g.a)} 0 ${fmt(-(g.a + g.b))} ${fmt(g.d)} ${fmt(-(g.a + g.b + g.c))} ` +
    `a ${fmt(g.radius)} ${fmt(g.radius)} 0 0 1 ${fmt(g.arcLength)} ${fmt(-g.arcLength)} ` +
    `c ${fmt(g.c)} ${fmt(-g.d)} ${fmt(g.b + g.c)} ${fmt(-g.d)} ${fmt(g.a + g.b + g.c)} ${fmt(-g.d)}`
  )
}

/**
 * 计算超椭圆的 SVG 路径（`d` 属性值），四角同半径。
 *
 * @param width 容器宽度（像素）
 * @param height 容器高度（像素）
 * @param radius 圆角半径（像素），来自 `values.radius.*`
 * @param smoothing 平滑度 0~1，来自 `values.radius.smoothing`；0 退化为普通圆角
 */
export function squirclePath(width: number, height: number, radius: number, smoothing: number): string {
  const w = Math.max(0, width)
  const h = Math.max(0, height)
  const budget = Math.min(w, h) / 2
  const r = Math.max(0, Math.min(radius, budget))
  const s = Math.max(0, Math.min(smoothing, 1))

  const g = cornerGeometry(r, s, budget)
  const p = g.p

  return (
    `M ${fmt(w - p)} 0 ` +
    `${topRightSegment(g)} ` +
    `L ${fmt(w)} ${fmt(h - p)} ` +
    `${bottomRightSegment(g)} ` +
    `L ${fmt(p)} ${fmt(h)} ` +
    `${bottomLeftSegment(g)} ` +
    `L 0 ${fmt(p)} ` +
    `${topLeftSegment(g)} ` +
    `Z`
  )
}
