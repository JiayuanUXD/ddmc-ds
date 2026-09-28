// Track C（fix-wave.md、final-review.md minor「层图助手在 TabBar 与 LocationBar 里各写一份」）：
// TabBar（tab 图标精确复刻资产、AI 广告位文字层）与 LocationBar（福利中心装饰图形）都照抄 ddds
// `底部导航.tsx:51-55` 的同一个 LayerImg 写法——一个 `position:absolute` 的包装 div（`inset` 定位）
// 套一个 `alt=""` `aria-hidden` 铺满 100%×100% 的 `<img>`。收口成这一份共享实现，两处改用它。
//
// 不放进 `behavior/`（那个目录是交互行为 hook，不是渲染 helper）；也不放进 `assets/`（那里目前只放
// 静态字体文件，不放组件代码）。作为顶层的一个纯展示、零依赖的小文件，与同样直接放在 `src/` 下的
// `token-values.ts` 同一种归类（共享基础设施，不是一个有 Figma 节点的注册组件，不需要
// contract/demos/rules.md）。
export interface LayeredImageLayer {
  src: string
  /** CSS `inset` 简写（1~4 段百分比/长度），与 ddds LayerImg 的 `inset` 参数同一种写法 */
  inset: string
}

/** 单层：绝对定位的包装 div + 铺满 100%×100% 的纯装饰 `<img>` */
export function LayerImg({ src, inset }: LayeredImageLayer) {
  return (
    <div style={{ position: 'absolute', inset }}>
      <img src={src} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}

/** 一组层，顺序即绘制顺序（后一项叠在前一项上面）；宿主自己负责 `position: relative` 的定位上下文。 */
export function LayeredImage({ layers }: { layers: LayeredImageLayer[] }) {
  return (
    <>
      {layers.map((layer, index) => (
        <LayerImg key={index} src={layer.src} inset={layer.inset} />
      ))}
    </>
  )
}
