// `virtual:ddmc-page` 由 ../../scripts/page-plugin.ts 在构建时生成（每个页面各生成一次内容不同的
// 模块），供 Viewer 消费。这里只声明形状，供 tsc 检查用；实际内容见该插件的 `load()`。
declare module 'virtual:ddmc-page' {
  import type { PageConfig } from '@ddmc-ds/page/core'
  import type { Registry } from '@ddmc-ds/page'

  /** 本页配置（共享接口 D），已经过 `validatePage` 校验（构建时若有 E_ 级别问题会直接中止导出） */
  export const config: PageConfig
  /** 只含本页用到的楼层与骨架 */
  export const registry: Registry
  /** 本页引用到的模拟数据组：文件名（不含扩展名）→ 该文件内容 */
  export const mocks: Record<string, unknown>
  /** 本页引用到的资源：相对 content/assets 的路径 → 压缩后的 data URL */
  export const assets: Record<string, string>
}
