// 重量级示例/渐染清单：只被懒加载路由引入（ComponentPage 的组件页、PreviewComponent/PreviewPage
// 的 iframe 预览），从三个包的主入口（`@ddmc-ds/ui`/`@ddmc-ds/biz`/`@ddmc-ds/blocks`，带
// antd-mobile 与每个组件/楼层的示例渐染函数）导入。与 data/contracts.ts（外壳常驻、只含契约
// 元数据的轻量版本）分开，是「按路由懒加载」（阶段 2 任务 7 需求 5）能真正生效的关键——Shell
// 常驻的 Sidebar/TopNav 只依赖 contracts.ts，不会把这里的重量级依赖强行拖进首屏入口 chunk。
import { blocks, demos as blockDemos, templates } from '@ddmc-ds/blocks'
import { demos as bizDemos } from '@ddmc-ds/biz'
import type { Demo } from '@ddmc-ds/ui'
import { demos as uiDemos } from '@ddmc-ds/ui'
import type { Registry } from '@ddmc-ds/page/core'

/** 契约英文名 → 示例列表，跨三个包合并；只给 ComponentPage（组件页「示例」区）、
 * PreviewComponent（iframe 里实际渐染的示例）用 */
export const allDemos: Record<string, Demo[]> = { ...uiDemos, ...bizDemos, ...blockDemos }

/** 页面预览（PageView）需要的楼层/骨架注册表：直接来自 @ddmc-ds/blocks 的 blocks/templates
 * （共享接口 C）；只给 PreviewPage（iframe 里的整页预览）用 */
export const pageRegistry: Registry = { blocks, templates }
