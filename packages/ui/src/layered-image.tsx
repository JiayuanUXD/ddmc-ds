// Track C（fix-wave.md、final-review.md minor「层图助手在 TabBar 与 LocationBar 里各写一份」）：
// TabBar（tab 图标精确复刻资产、AI 广告位文字层）与 LocationBar（福利中心装饰图形）都用
// 同一种分层写法——一个 `position:absolute` 的包装 div（`inset` 定位）
// 套一个 `alt=""` `aria-hidden` 铺满 100%×100% 的 `<img>`。收口成这一份共享实现，两处改用它。
//
// 不放进 `behavior/`（那个目录是交互行为 hook，不是渲染 helper）；也不放进 `assets/`（那里目前只放
// 静态字体文件，不放组件代码）。作为顶层的一个纯展示、零依赖的小文件，与同样直接放在 `src/` 下的
// `token-values.ts` 同一种归类（共享基础设施，不是一个有 Figma 节点的注册组件，不需要
// contract/demos/rules.md）。
//
// 组件暗黑模式 D4：单色切图的夜间着色（TintedImg、LayerImg 的 tint）也放在这里——它们同样是「切图怎么画」的共享实现；
// 显示开关用 device/dark-only.css（与整屏夜间蒙层同一套主题选择器）。
import type { CSSProperties, ImgHTMLAttributes } from 'react'
import './device/dark-only.css'

export interface LayeredImageLayer {
  src: string
  /** CSS `inset` 简写（1~4 段百分比/长度） */
  inset: string
  /**
   * 夜间着色（组件暗黑模式 D4）：单色切图（颜色画在图片里，CSS 变量改不了）在暗黑模式下换成同形状、这个颜色的单色图层。
   * 传设计变量（如 `vars.color.icon.primary`），浅色取值要与切图本身的颜色相同。不传就只画切图（彩色、渐变切图保持原样）。
   */
  tint?: string
}

/**
 * 夜间单色图层的样式：背景色取设计变量，切图当遮罩（alpha 遮罩，形状与抗锯齿跟切图一致），拉伸方式与 `<img>` 铺满盒子相同（100% 100%）。
 * 地址用 JSON 字符串写进 url()，导出页面里内联成 data: 地址时也不会被引号截断。
 */
export function tintMaskStyle(src: string, tint: string, size = '100% 100%'): CSSProperties {
  const image = `url(${JSON.stringify(src)})`
  return {
    backgroundColor: tint,
    maskImage: image,
    WebkitMaskImage: image,
    maskSize: size,
    WebkitMaskSize: size,
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
  }
}

/** 单层：绝对定位的包装 div + 铺满 100%×100% 的纯装饰 `<img>`；传 tint 时同一层里再放一个只在暗黑模式显示的单色图层（见 TintedImg） */
export function LayerImg({ src, inset, tint }: LayeredImageLayer) {
  if (!tint) {
    return (
      <div style={{ position: 'absolute', inset }}>
        <img src={src} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
      </div>
    )
  }
  return (
    <div style={{ position: 'absolute', inset }}>
      <TintedImg src={src} tint={tint} alt="" aria-hidden style={{ width: '100%', height: '100%' }} />
    </div>
  )
}

export interface TintedImgProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string
  /** 夜间单色图层的颜色（设计变量，浅色取值要与切图本身的颜色相同） */
  tint: string
  /** 只给单色图层的额外样式：切图靠自身尺寸撑开、`<img>` 没写宽高时，在这里给单色图层同样的盒子（或铺满再用 maskSize: auto 居中） */
  tintStyle?: CSSProperties
}

/**
 * 切图图标的夜间着色（组件暗黑模式 D4）：颜色画在图片里的单色切图（如底部导航、「我的」页设置与通知、提单页箭头），暗黑模式下落在深色底上看不见。
 * - 浅色：原样画 `<img>`（只多一个 display:none 的兄弟节点，像素与布局都不变）；
 * - 暗黑模式：隐藏 `<img>`，显示一个同尺寸的 `<span>`，背景色取 tint（设计变量），切图当遮罩——形状与抗锯齿跟切图一致，颜色跟着主题变；
 * - 显示与否由 dark-only.css 的两个开关决定（与颜色变量同一套主题选择器：就近的 data-theme 说了算、跟随系统、显式浅色压住系统深色），不读 JS。
 * `<img>` 在浅色下是块级（display 开关打开时取 block）：只用在本来就是块级的切图上（`block` 类，或 flex 容器里被块级化的子项）；
 * 不要在 style 里写 display——内联样式会压过显示开关（两个节点会同时显示或同时隐藏）。传了有意义的 alt 时，夜间由单色图层用 role="img" 朗读。
 * 不增加字节：切图地址只引用一次，两个节点共用。
 */
export function TintedImg({ src, tint, tintStyle, className, style, ...rest }: TintedImgProps) {
  // 有意义的 alt（D4 评审 Minor 5）：夜间 <img> 是 display:none、退出无障碍树，单色图层接着用 role="img" + aria-label 朗读同一段文字；alt 为空（装饰图）时单色图层 aria-hidden
  const label = rest.alt ? { role: 'img', 'aria-label': rest.alt } : { 'aria-hidden': true as const }
  return (
    <>
      <img src={src} {...rest} className={['ddmc-light-only', className].filter(Boolean).join(' ')} style={style} />
      <span
        {...label}
        data-part="tinted-img"
        className={['ddmc-dark-only', className].filter(Boolean).join(' ')}
        style={{ ...style, ...tintMaskStyle(src, tint, tintStyle?.maskSize as string | undefined), ...tintStyle }}
      />
    </>
  )
}

/** 一组层，顺序即绘制顺序（后一项叠在前一项上面）；宿主自己负责 `position: relative` 的定位上下文。 */
export function LayeredImage({ layers }: { layers: LayeredImageLayer[] }) {
  return (
    <>
      {layers.map((layer, index) => (
        <LayerImg key={index} src={layer.src} inset={layer.inset} tint={layer.tint} />
      ))}
    </>
  )
}
