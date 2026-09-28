// 重量级示例/渲染清单，从三个包的主入口（`@ddmc-ds/ui`/`@ddmc-ds/biz`/`@ddmc-ds/blocks`，带
// antd-mobile 与每个组件/楼层的全部实现）eager import。
//
// Track F（final-review.md I2/PARK-1）：ComponentPage.tsx 已经改成按 `contract.source` 懒加载
// "只有这一个组件自己"的示例（data/component-loaders.ts，每个组件的 `<kebab>.demos.tsx` 各自是
// 独立的按需 import() chunk），不再从这里取 `allDemos`——ComponentPage chunk 因此从约 540KB
// 降到约 61KB（不再打进全部 39+10 个组件的实现代码）。
//
// PreviewComponent.tsx（`preview.html` 组件预览 iframe）**没有**跟进同样的懒加载：实测过用
// `import.meta.glob` 非 eager 版本替换这里的 `allDemos` 查找后，`apps/docs/test/browser/
// preview-rendering.test.tsx` 大面积失败（`Cannot read properties of undefined (reading
// 'wrapDynamicImport')`）——这与本文件下方 PreviewComponent 顶部注释点名的"iframe 整页导航到
// React.lazy 组件"是同一类 `@vitest/mocker` 限制的另一个变体：不止 `React.lazy`，
// `import.meta.glob` 产生的按需 `import()` 同样会触发，且不止发生在真实 iframe 导航场景，直接
// `render(<PreviewComponent/>)` 也会卡在同一个错误。`ComponentPage.tsx` 之所以不受影响，是因为
// 它是文档站外壳（index.html）内的普通路由组件，不涉及导航到 `preview.html` 这个独立构建入口。
// 详见 apps/docs/src/preview/PreviewComponent.tsx 顶部注释。
//
// 这份 eager 聚合因此仍然有两处合法消费方：
// - `pageRegistry`（下面）：PreviewPage（整页预览）天然需要"任意页面可能引用的任意楼层/骨架"，
//   没有"只有当前这一页用到的楼层"这种更窄的懒加载空间，继续从这里取；
// - `allDemos`：PreviewComponent.tsx（原因见上）与
//   apps/docs/test/icon-safety-net(-counterproof).test.tsx 的图标覆盖率安全网测试（需要一次性
//   遍历全部示例的 render() 检查图标覆盖，这类测试本身就该是 eager 的）。
import { blocks, demos as blockDemos, templates } from '@ddmc-ds/blocks'
import { demos as bizDemos } from '@ddmc-ds/biz'
import type { Demo } from '@ddmc-ds/ui'
import { demos as uiDemos } from '@ddmc-ds/ui'
import type { Registry } from '@ddmc-ds/page/core'

/** 契约英文名 → 示例列表，跨三个包合并；给 PreviewComponent（iframe 里实际渲染的示例）与
 * icon-safety-net(-counterproof).test.tsx 用（见上方文件顶部注释）。ComponentPage 已经改用
 * data/component-loaders.ts 按 source 懒加载，不再从这里取。 */
export const allDemos: Record<string, Demo[]> = { ...uiDemos, ...bizDemos, ...blockDemos }

/** 页面预览（PageView）需要的楼层/骨架注册表：直接来自 @ddmc-ds/blocks 的 blocks/templates
 * （共享接口 C）；只给 PreviewPage（iframe 里的整页预览）用 */
export const pageRegistry: Registry = { blocks, templates }
