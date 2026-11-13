// 文档站自己的构建期数据插件清单（虚拟模块、查询后缀、指南的 MDX 编译）。vite.config.ts 与 vitest.config.ts 的每个
// project 共用这一份，后续任务只在这里追加，不用改四处配置。
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import type { PluginOption } from 'vite'
import { createSlugger } from '../src/layout/heading-slug.js'
import { blockUsagePlugin } from './block-usage-plugin.js'
import { demoSourcePlugin } from './demo-source.js'
import { governanceDecisionsPlugin } from './governance-decisions-plugin.js'
import { guidesPlugin } from './guides-plugin.js'
import { llmsPlugin } from './llms-plugin.js'
import { manifestFieldsPlugin } from './manifest-fields-plugin.js'
import { navIndexPlugin } from './nav-index-plugin.js'
import { searchIndexPlugin } from './search-index-plugin.js'
import { startPlugin } from './start-plugin.js'

/** hast（MDX 编译中间的 HTML 语法树）节点的最小形状：只用到这几个字段，不为它另装 @types/hast */
interface HastNode {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
  /** 文字节点的内容 */
  value?: string
}

/** 指南里的表格套一层横向滚动容器（评审复查，裁决 P35）：表格比正文列还宽时在容器里滚动，不撑宽整页。与使用规则
 * （src/pages/components/rules-markdown.ts 的 table 渲染器）套的是同一个容器、同一个类名，样式在 src/styles/prose.css */
function rehypeScrollableTables() {
  const wrap = (node: HastNode): void => {
    if (!node.children) return
    node.children = node.children.map((child) => {
      wrap(child)
      return child.type === 'element' && child.tagName === 'table'
        ? { type: 'element', tagName: 'div', properties: { className: ['docs-prose-table'] }, children: [child] }
        : child
    })
  }
  return wrap
}

/** 指南（docs/guides 下的 .md 与 .mdx）编译成 React 组件。单独导出：test/guides.test.ts 用它单独做一次真实的生产构建。 */
/** 节点里的文字（文字节点与行内代码等子元素里的文字，按顺序拼起来）：与浏览器里标题的 textContent 一致 */
function hastText(node: HastNode): string {
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(hastText).join('')
}

/** 指南的二、三级标题在构建期按标题文字写 id（跟进计划 F4，补充说明裁定 3）：与运行时补 id（src/layout/heading-ids.ts）用同一个
 * createSlugger，重名的加 -2、-3；作者自己写了 id 的不改，补出来的也不撞它。这样指南的锚点不依赖本页目录是否显示（1280 以下没有目录）、
 * 不依赖标题的位置，改了别的小节也不变 */
export function rehypeHeadingIds() {
  return (tree: HastNode): void => {
    const taken = new Set<string>()
    const headings: HastNode[] = []
    const walk = (node: HastNode): void => {
      if (node.type === 'element') {
        const id = node.properties?.id
        if (typeof id === 'string' && id !== '') taken.add(id)
        else if (node.tagName === 'h2' || node.tagName === 'h3') headings.push(node)
      }
      node.children?.forEach(walk)
    }
    walk(tree)
    const slug = createSlugger((id) => taken.has(id))
    for (const heading of headings) heading.properties = { ...heading.properties, id: slug(hastText(heading)) }
  }
}

export function guidesMdxPlugins(): PluginOption[] {
  return [
    // 要排在 React 插件前面（enforce: 'pre'）。
    // `.md` 按普通 Markdown 编译（插件默认 format: 'detect'，按扩展名认），所以 figma-writeback.md 里的尖括号、花括号
    // 不会被当成 JSX 或表达式；`include` 限定在 docs/guides，别处的 .md（各组件的 rules.md 按 ?raw 读原文）不受影响。
    // remark-gfm：MDX 默认不带 GFM，没有它管道表格会变成一行行带竖线的文字（figma-writeback.md 与新指南里的表格都受影响，
    // 实测），任务列表（figma-writeback.md 的验证清单）、删除线、裸网址也一并认。singleTilde: false（遗留 L38）：删除线只认 ~~双波浪线~~，
    // 中文里「3~5 天」这样用单个波浪线写范围很常见，默认设置会把两个范围之间的文字划掉。
    // .md 丢原始 HTML（遗留 L38，二选一里选了写明而不是接入）：.md 按普通 Markdown 编译，MDX 不认原始 HTML，<kbd>K</kbd> 这样的标签
    // 被丢掉、只剩里面的文字（不是转义显示）；要 HTML 就把指南写成 .mdx 用 JSX。不接 rehype-raw 之类：现有 .md 指南（figma-writeback.md）
    // 一个 HTML 标签也没有，接入要新增依赖并另做消毒（指南正文会进产物），得不偿失。apps/docs/README.md「写指南」一节同样写明；
    // test/guides.test.ts 钉住这个行为，并检查现有 .md 指南里没有会被丢掉的标签。
    // rehypeHeadingIds：二、三级标题按标题文字写 id（锚点，跟进计划 F4）；rehypeScrollableTables：表格套一层横向滚动容器，见上面的说明。
    // 快速入门（docs/quick-start）的文章同样按这套编译，只收 .md：它们的原文要原样进 llms.txt（设计说明 §5），所以不用 JSX。
    { enforce: 'pre', ...mdx({ include: ['**/docs/guides/*.md', '**/docs/guides/*.mdx', '**/docs/quick-start/*.md'], remarkPlugins: [[remarkGfm, { singleTilde: false }]], rehypePlugins: [rehypeHeadingIds, rehypeScrollableTables] }) },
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
    blockUsagePlugin(),
    searchIndexPlugin(),
    guidesPlugin(),
    startPlugin(),
    // llms.txt：开发服务器按请求提供，生产构建放进产物根目录（设计说明 2026-11-10 §5）
    llmsPlugin(),
    manifestFieldsPlugin(),
    // 治理决定只带结构化字段进模块（解耦修复轮 1，评审 I-4），见 governance-decisions-plugin.ts
    governanceDecisionsPlugin(),
  ]
}
