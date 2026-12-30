// 页面暗色采样（组件暗黑模式 D5，主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 1）：在暗黑模式下渲染好的页面上按格点取色，
// 找「浅色残留」——夜间还是浅色的大块底色（白卡片、#F5F5F5 页面底、没压暗的浅色渐变）。
//
// 判据（每一条都可以在报告里逐点复核）：
// 1. 取色用真实截图：对设备容器（[data-ddmc-device]）截图（整屏 16% 蒙层也在里面），连续两张一模一样才用（刚改过滚动位置时，第一张偶尔还是改之前的画面，
//    第一版因此在首页最后一屏误报过一次：截图是滚动前的特色专区，元素却是滚动后的瀑布流空隙），在设备框里均匀取 COLUMNS × ROWS 个格点（每格的中心）。
//    每个格点取以它为中心、PATCH × PATCH 像素的小块，取小块里出现次数最多的颜色当这一点的底色——小块比页面上 11–14 号汉字的字身大一圈，
//    笔画再密也占少数，不会被当成底色（11 像素的小块落在 12 号的「领」字上时，出现最多的是字色，第一版就因此误报过）。
// 2. 底色的相对亮度（WCAG 2 的算法）不高于 LIGHT_LUMINANCE 的点算暗，通过。阈值的由来：夜间所有底色里最亮的是 #5C5C5C（叠了 16% 蒙层后约 0.07），
//    浅色模式的白卡片、页面底叠了 16% 蒙层后是 0.67、0.61，#CCCCCC 叠完是 0.41——取 0.4，比 #CCCCCC 还浅的底色都会被抓到，夜间的底色离它很远。
// 3. 比阈值亮的点必须说得出来源。在小块里离中心最近、正好是这个底色的像素上，从最上面的元素往下找（整屏蒙层、背景图压暗层跳过）：先碰到图片就算图片；先碰到不透明的 CSS 底色
//    （不透明的 background-color，或每个色标都不透明的渐变）就停下，按 CSS 底色算；半透明的叠层（商品图上的浅灰叠色、主图顶上的渐变暗角）不挡住下面，接着往下找：
//    - 图片：<img>、<svg>、<canvas>、<video>，带 url() 背景图的元素，用切图当遮罩的单色图层（mask-image）——内容图片不压暗（色板对比「商品图片蒙层」夜间 0%），
//      保持原样的切图列在治理项 tokens.darkDerived；
//    - CSS 底色里的品牌色、状态色：底色的 HSV 饱和度不低于 BRAND_SATURATION——品牌绿、价格红、橙、金色按钮的渐变（规则「按钮填充色不变」）实测都在 0.43 以上；
//      浅色模式的浅底叠上 16% 蒙层后：最浅一档 #F2FBF5、#EBF8F0、#FFF5F5、#FFF8F2、#F2FAFF、#FFF9E5 在 0.04–0.10，第二档 #FFC1C2 0.24、#B3E9C6 0.24、
//      #FFF1BF 0.25、#FFD7B3 0.30、#B3E1FF 0.30，棕色描边 #E3CA9E 0.30。取两类中间的 0.35（D5 评审 Minor 3：原来取 0.3，第二档浅底只差 0.001）。
//      高饱和的浅色（如警示描边 #FFD86E，0.57）会被当成品牌色放过，这类颜色只用在描边上，不是大块底色；
//    - 其余（不饱和的浅色 CSS 底色或渐变，或者一直找不到画东西的元素）都是浅色残留，用例失败。
// 元素查找用 document.elementsFromPoint：取的时候临时让所有元素接收指针（不接收指针的元素 elementsFromPoint 会跳过），取完就去掉。
import { page } from 'vitest/browser'

/** 每屏的格点：5 列 × 8 行 */
export const COLUMNS = 5
export const ROWS = 8
/** 取底色的小块边长（像素，奇数，以格点为中心） */
export const PATCH = 21
/** 比它亮的底色要说得出来源（相对亮度，0–1） */
export const LIGHT_LUMINANCE = 0.4
/** 不低于它的算品牌色、状态色（HSV 饱和度，0–1） */
export const BRAND_SATURATION = 0.35

export type SampleKind = 'dark' | 'image' | 'brand' | 'business' | 'residue'

export interface Sample {
  /** 格点在设备框里的坐标（CSS 像素） */
  x: number
  y: number
  /** 这一点的底色 */
  rgb: [number, number, number]
  luminance: number
  saturation: number
  kind: SampleKind
  /** 比阈值亮时，认出来源的那个元素（标签名、data-part、类名的前几个） */
  source?: string
}

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** WCAG 2 相对亮度 */
export function relativeLuminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** HSV 饱和度 */
export function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : (max - min) / max
}

async function decodePng(base64: string): Promise<ImageData> {
  const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob()
  const bitmap = await createImageBitmap(blob)
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  return context.getImageData(0, 0, bitmap.width, bitmap.height)
}

/** 小块里出现次数最多的颜色，以及小块里离中心最近的、正好是这个颜色的像素（查元素用它，不用格点本身：格点落在两块图片之间的空隙上时，
 * 小块里出现最多的可能是两边图片的白底，查元素却要查到白底所在的图片上，不能查到空隙里的页面底） */
function dominantColor(image: ImageData, cx: number, cy: number): { rgb: [number, number, number]; px: number; py: number } {
  const counts = new Map<number, number>()
  const half = (PATCH - 1) / 2
  const keyAt = (x: number, y: number) => {
    const i = (y * image.width + x) * 4
    return (image.data[i]! << 16) | (image.data[i + 1]! << 8) | image.data[i + 2]!
  }
  const [x0, x1, y0, y1] = [Math.max(0, cx - half), Math.min(image.width - 1, cx + half), Math.max(0, cy - half), Math.min(image.height - 1, cy + half)]
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const key = keyAt(x, y)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  let best = 0
  let bestCount = -1
  for (const [key, count] of counts) {
    if (count > bestCount) [best, bestCount] = [key, count]
  }
  let [px, py, nearest] = [cx, cy, Number.POSITIVE_INFINITY]
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const distance = (x - cx) ** 2 + (y - cy) ** 2
      if (keyAt(x, y) === best && distance < nearest) [px, py, nearest] = [x, y, distance]
    }
  }
  return { rgb: [(best >> 16) & 255, (best >> 8) & 255, best & 255], px, py }
}

const OVERLAY_PARTS = new Set(['night-dim', 'image-dim'])

function describeElement(element: Element): string {
  const part = element.getAttribute('data-part')
  const classes = typeof element.className === 'string' ? element.className.split(/\s+/).filter(Boolean).slice(0, 4).join('.') : ''
  return `${element.tagName.toLowerCase()}${part ? `[data-part=${part}]` : ''}${classes ? `.${classes}` : ''}`
}

/** 一段 CSS 颜色（rgb()/rgba()）的不透明度 */
function alphaOf(color: string): number {
  if (color === 'transparent') return 0
  const match = /rgba?\(([^)]*)\)/.exec(color)
  if (!match) return 1
  const parts = match[1]!.split(/[\s,/]+/).filter(Boolean)
  return parts.length >= 4 ? Number.parseFloat(parts[3]!) : 1
}

/** 元素自己画的底：没有、半透明（叠层）、不透明 */
function paintOf(style: CSSStyleDeclaration): 'none' | 'translucent' | 'opaque' {
  const colorAlpha = alphaOf(style.backgroundColor)
  if (colorAlpha >= 1) return 'opaque'
  if (style.backgroundImage !== 'none') {
    const stops = [...style.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map((m) => alphaOf(m[0]))
    return stops.length > 0 && stops.every((alpha) => alpha >= 1) ? 'opaque' : 'translucent'
  }
  return colorAlpha > 0 ? 'translucent' : 'none'
}

/** 这一点上从上往下：先碰到图片（或单色图层）就是图片，先碰到不透明的 CSS 底色就是 CSS 底色，半透明的叠层接着往下找 */
function sourceAt(clientX: number, clientY: number): { kind: 'image' | 'css' | 'business' | 'none'; element?: Element } {
  const style = document.createElement('style')
  style.textContent = '* { pointer-events: auto !important; }'
  document.head.append(style)
  try {
    for (const element of document.elementsFromPoint(clientX, clientY)) {
      if (OVERLAY_PARTS.has(element.getAttribute('data-part') ?? '')) continue
      // 用户确认的浅色业务与原稿明确未支持暗黑模式的品质之爱。其余白色 CSS 仍判残留。
      const fixedLight = element.closest('[data-ddmc-theme-support="light-only"][data-theme="light"]')
      const component = fixedLight?.closest('[data-ddmc-component]')?.getAttribute('data-ddmc-component')
      const block = fixedLight?.closest('[data-ddmc-block]')?.getAttribute('data-ddmc-block')
      if (fixedLight && (['SearchPromotionCard', 'TitleTag', 'SearchRankingCard', 'CouponCard'].includes(component ?? '') || ['PaymentResultContent', 'QualityChannelHeader', 'QualityChannelFeed'].includes(block ?? ''))) return { kind: 'business', element }
      if (element instanceof HTMLImageElement || element instanceof HTMLCanvasElement || element instanceof HTMLVideoElement || element instanceof SVGElement) {
        return { kind: 'image', element }
      }
      const computed = getComputedStyle(element)
      // 正片叠底是商品图的乘色蒙层，不是不透明的界面底色；仍要向下找到实际加载的图片。
      if (computed.mixBlendMode === 'multiply' && [...(element.parentElement?.querySelectorAll('img') ?? [])].some(img => {
        const r = img.getBoundingClientRect()
        return img.complete && img.naturalWidth > 0 && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom
      })) continue
      if (computed.maskImage !== 'none' || /url\(/.test(computed.backgroundImage)) return { kind: 'image', element }
      if (paintOf(computed) === 'opaque') {
        const r = element.getBoundingClientRect()
        // 透明 ::before 触控热区（如 hit-area-min-*）可能超出宿主自身盒子：宿主底色并不画在溢出区，继续向下找实际绘出像素的元素。
        if (clientX >= r.left - 0.5 && clientX <= r.right + 0.5 && clientY >= r.top - 0.5 && clientY <= r.bottom + 0.5) {
          return { kind: 'css', element }
        }
      }
    }
    return { kind: 'none' }
  } finally {
    style.remove()
  }
}

/** 画面稳定：最多截几次。是等待的节奏，不是判据 */
const STABLE_ATTEMPTS = 20

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

/** 连续两张一模一样的截图（base64 PNG） */
async function stableScreenshot(element: HTMLElement): Promise<string> {
  let previous: string | undefined
  for (let attempt = 0; attempt < STABLE_ATTEMPTS; attempt++) {
    const shot = await page.screenshot({ element, save: false })
    if (shot === previous) return shot
    previous = shot
    await nextFrame()
    await nextFrame()
  }
  throw new Error(`连续截了 ${STABLE_ATTEMPTS} 次，画面一直在变，没有稳定下来`)
}

/** 对设备容器截图，按格点取色并分类（只看设备框当前显示的这一屏） */
export async function sampleScreen(device: HTMLElement): Promise<Sample[]> {
  const image = await decodePng(await stableScreenshot(device))
  const rect = device.getBoundingClientRect()
  const scaleX = image.width / rect.width
  const scaleY = image.height / rect.height
  const samples: Sample[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const x = ((column + 0.5) * rect.width) / COLUMNS
      const y = ((row + 0.5) * rect.height) / ROWS
      const { rgb, px, py } = dominantColor(image, Math.round(x * scaleX), Math.round(y * scaleY))
      const luminance = relativeLuminance(rgb)
      const sat = saturation(rgb)
      if (luminance <= LIGHT_LUMINANCE) {
        samples.push({ x, y, rgb, luminance, saturation: sat, kind: 'dark' })
        continue
      }
      const source = sourceAt(rect.left + px / scaleX, rect.top + py / scaleY)
      const kind: SampleKind = source.kind === 'image' ? 'image' : source.kind === 'business' ? 'business' : sat >= BRAND_SATURATION ? 'brand' : 'residue'
      samples.push({ x, y, rgb, luminance, saturation: sat, kind, source: source.element ? describeElement(source.element) : '（没有画东西的元素）' })
    }
  }
  return samples
}

/** 设备框里能竖向滚动的容器（页面骨架的内容区），没有就是 undefined */
export function scrollContainerOf(device: HTMLElement): HTMLElement | undefined {
  return [...device.querySelectorAll<HTMLElement>('*')].find((element) => {
    const overflowY = getComputedStyle(element).overflowY
    return (overflowY === 'auto' || overflowY === 'scroll') && element.scrollHeight > element.clientHeight
  })
}

export const hex = ([r, g, b]: [number, number, number]) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`
