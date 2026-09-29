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
  /** 契约名 → 第一张示例截图基准图，相对仓库根 */
  export const thumbnailPaths: Record<string, string>
}

declare module 'virtual:ddmc-block-usage' {
  export interface BlockUsage {
    file: string
    snippet: string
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
