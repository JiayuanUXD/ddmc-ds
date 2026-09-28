// 环境声明：`virtual:ddmc-nav-index` 不是磁盘上的真实文件，由 apps/docs/scripts/nav-index-plugin.ts
// 的 Vite 插件在构建/开发服务器处理这个说明符时动态生成（见该文件顶部注释）。TypeScript 不认识
// 这个说明符，需要一份环境声明才能编译通过；真实的运行时内容由插件的 load() 钩子决定，这里的类型
// 只是给 data/contracts.ts 用的编译期契约，两边必须保持同步（NavIndexEntry 与插件里的定义一致）。
declare module 'virtual:ddmc-nav-index' {
  export interface NavIndexEntry {
    name: string
    label: string
    layer: 'ui' | 'biz' | 'block'
    status: string
    summary: string
    source: string
  }
  export const navIndex: NavIndexEntry[]
  export const templateContractNames: string[]
}
