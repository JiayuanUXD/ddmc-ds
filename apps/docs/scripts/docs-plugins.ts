// 文档站自己的构建期数据插件清单（虚拟模块、查询后缀、指南的 MDX 编译）。vite.config.ts 与 vitest.config.ts 的每个
// project 共用这一份，后续任务只在这里追加，不用改四处配置。
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import type { PluginOption } from 'vite'
import { blockUsagePlugin } from './block-usage-plugin.js'
import { demoSourcePlugin } from './demo-source.js'
import { guidesPlugin } from './guides-plugin.js'
import { navIndexPlugin } from './nav-index-plugin.js'
import { searchIndexPlugin } from './search-index-plugin.js'
import { thumbnailsPlugin } from './thumbnails-plugin.js'

/** 指南（docs/guides 下的 .md 与 .mdx）编译成 React 组件。单独导出：test/guides.test.ts 用它单独做一次真实的生产构建。 */
export function guidesMdxPlugins(): PluginOption[] {
  return [
    // 要排在 React 插件前面（enforce: 'pre'）。
    // `.md` 按普通 Markdown 编译（插件默认 format: 'detect'，按扩展名认），所以 figma-writeback.md 里的尖括号、花括号
    // 不会被当成 JSX 或表达式；`include` 限定在 docs/guides，别处的 .md（各组件的 rules.md 按 ?raw 读原文）不受影响。
    // remark-gfm：MDX 默认不带 GFM，没有它管道表格会变成一行行带竖线的文字（figma-writeback.md 与新指南里的表格都受影响，
    // 实测），任务列表（figma-writeback.md 的验证清单）、删除线、裸网址也一并认。
    { enforce: 'pre', ...mdx({ include: ['**/docs/guides/*.md', '**/docs/guides/*.mdx'], remarkPlugins: [remarkGfm] }) },
    // MDX 编译出来的指南会 `import 'react/jsx-runtime'`，而 docs/guides 在仓库根，往上找不到 react（只有 apps/docs 装了它）：
    // 生产构建里 Rolldown 报「failed to resolve import "react/jsx-runtime"」；开发服务器与测试靠预打包的依赖按名字命中，
    // 所以一直没暴露。dedupe 让 react 一律从文档站自己的项目根解析。
    // 注意作用范围（最终评审 G1）：resolve.dedupe 是整份 Vite 配置的设置，不只管指南——文档站的开发服务器、两个构建入口
    // （外壳 index.html 与预览 preview.html）和 vitest.config.ts 的四个测试 project 里，所有对 react 的引入都从这里解析。
    // 这依赖整个工作区只装了一份 react（今天是这样，等于没改变解析结果）；哪天某个包自带了另一个版本的 react，它也会被
    // 换成文档站这一份。插件名写成 react-dedupe，不再叫 guides-react，免得读成「只影响指南」。
    { name: 'ddmc-docs-react-dedupe', config: () => ({ resolve: { dedupe: ['react'] } }) },
  ]
}

export function docsDataPlugins(): PluginOption[] {
  return [
    ...guidesMdxPlugins(),
    navIndexPlugin(),
    demoSourcePlugin(),
    thumbnailsPlugin(),
    blockUsagePlugin(),
    searchIndexPlugin(),
    guidesPlugin(),
  ]
}
