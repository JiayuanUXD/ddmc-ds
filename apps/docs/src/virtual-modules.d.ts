// 环境声明：下列说明符不是磁盘上的真实文件，由 apps/docs/scripts/ 下的 Vite 插件在构建/开发服务器处理时
// 动态生成（见各插件顶部注释）。这里的类型是给 src/ 用的编译期契约，必须与插件实际输出保持同步。
declare module 'virtual:ddmc-nav-index' {
  export interface NavIndexEntry {
    name: string
    label: string
    layer: 'ui' | 'biz' | 'block'
    status: string
    summary: string
    source: string
    /** 契约声明了 Figma 节点时才有 */
    figma?: { file: string; node: string }
  }
  export interface PageNavEntry {
    id: string
    title: string
    stateCount: number
    templateType: string
  }
  export const navIndex: NavIndexEntry[]
  export const templateContractNames: string[]
  export const pageNav: PageNavEntry[]
  export const dsVersion: string
}

declare module 'virtual:ddmc-thumbnails' {
  /** 一张截图基准图里组件内容的包围盒，原图像素坐标（截图 1 像素 = 1 个 CSS 像素）。这是这个类型唯一的声明：插件（scripts/thumbnails-plugin.ts）直接引用它 */
  export interface ThumbnailBox {
    /** 原图的宽、高 */
    imageWidth: number
    imageHeight: number
    /** 组件内容（与浅色画布色 docs.color.stage 不同的像素）的左上角与宽、高；整张图都是画布色时、整屏时就是整张图 */
    x: number
    y: number
    width: number
    height: number
    /** 整屏：截图就是整个设备框（layout.screen），内容从顶上起铺满宽度（整屏遮罩的浮层、ImageViewer、骨架）。总览对它不加画布留白 */
    fillsScreen: boolean
  }
  /** 契约名 → 第一张示例截图基准图，相对仓库根 */
  export const thumbnailPaths: Record<string, string>
  /** 契约名 → 那张基准图里组件内容的包围盒（总览卡片按它把组件居中，设计负责人 2026-10-09） */
  export const thumbnailBoxes: Record<string, ThumbnailBox>
}

declare module 'virtual:ddmc-block-usage' {
  /** 楼层、骨架在 content/pages 下各页面 page.json 里的第一处真实用法。这是这个类型唯一的声明：插件（scripts/block-usage-plugin.ts）直接引用它，产出不合就编译不过 */
  export interface BlockUsage {
    /** 出处，相对仓库根，如 content/pages/product-detail/page.json */
    file: string
    /** 那一段配置，JSON.stringify(条目, null, 2) */
    snippet: string
    /**
     * 那一段写在页面配置的哪里。骨架的 template 字段有两处：页面顶层的 `template`（页面自己的骨架），和浮层里的
     * `overlays.<名>.template`（浮层自己的骨架，如 sheet）——写错地方，整页就变成了浮层。楼层是插槽里的一项。
     */
    where: { kind: 'page-template' } | { kind: 'overlay-template'; overlay: string } | { kind: 'block' }
  }
  export const blockUsage: Record<string, BlockUsage>
}

declare module 'virtual:ddmc-search-index' {
  export const searchDocs: {
    group: 'component' | 'block' | 'token' | 'page' | 'guide'
    title: string
    subtitle: string
    href: string
    keywords: string[]
  }[]
}

declare module 'virtual:ddmc-guides' {
  /** 指南列表，按 GUIDE_ORDER 的顺序。只有 slug 与标题：这个模块在外壳常驻的首屏里，小节标题与正文都不能带进来 */
  export const guides: { slug: string; title: string }[]
}

declare module '*.mdx' {
  import type { ComponentType } from 'react'
  /** MDX 编译出来的组件：components 按标签名替换渲染用的元素（指南把 a、h2、h3 换掉，见 pages/guides/guide-components.tsx） */
  const MDXContent: ComponentType<{ components?: Record<string, unknown> }>
  export default MDXContent
}
