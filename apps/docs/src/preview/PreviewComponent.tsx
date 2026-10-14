// `preview.html?kind=component&name=...&demo=...`：iframe 里渲染的组件示例，独立于文档站外壳
// （组件样式与文档站外壳样式互不影响），在 DeviceProvider 里渲染：骨架是整屏（layout.screen，390×844，D-7），其余示例宽度是设备宽度、
// 高度跟着内容走（`size="content"`，设计负责人 2026-10-14）——外壳里 iframe 的高度取示例内容的实测高度，设备容器若固定整屏高，iframe 里的文档
// 就比 iframe 高出一大截，滚轮一滚组件被滚走、右边出现滚动条。弹窗类示例（Dialog、Sheet、Toast、Menu、ImageViewer）自己在里面
// 又包了一层整屏的 DeviceProvider（遮罩要铺满一整屏才有意义），那一层不动，这里的容器跟着内容（含那一层）走；其中 Dialog、Sheet、Toast、Menu
// 后来改成就地展示，那一层也按内容定高（见下面测量盒子处的注释）。
// 骨架 SheetTemplate 里面也有一层整屏的 DeviceProvider，但它是骨架，走整屏分支：外层也是整屏，不跟着内容走。
// ui/biz 层示例的测量盒子有一圈预览内边距（24），但示例自己带整屏设备容器（`[data-ddmc-device]` 是测量盒子的直接子元素，弹窗类就是这样）时不加：
// 整屏容器占满 390 宽，iframe 高度就是整屏高 844，遮罩四周没有白边（设计负责人 2026-10-14「弹窗示例的白边也修一下」；原来那层被内边距挤成 342 宽，iframe 高 892）。
// 同日设计负责人又要求「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」「其他浮层组件也一起改」：Dialog、Sheet、Toast、Menu 的示例套上「浮层就地展示」
// （@ddmc-ds/ui/overlay-in-place，清单在 in-place-overlays.ts），示例自己那层设备容器按内容定高、组件就地画，没有整屏容器与遮罩；测量盒子照普通组件留内边距
// （半屏面板左右不留，宽度仍是设备宽），上面那条去掉内边距的规则对它们不用。现在仍是整屏的只剩 ImageViewer（它本身就是整屏组件）。
//
// 阶段 2 任务 7：这条路径改从查询参数读 name/demo，不再是 `/preview/component/:name/:demo`
// 这种路径参数——连同 PreviewPage 一起挪到独立的构建入口 `main-preview.tsx`/`preview.html`
// （见该文件顶部注释：iframe 整页导航到一个用 `React.lazy` 的路由，在 Vitest 浏览器模式下会因
// `@vitest/mocker` 的动态 import 包装缺少运行时支持而卡死取不到内容——`TypeError: Cannot read
// properties of undefined (reading 'wrapDynamicImport')`，只在"经由全新页面导航到一个用
// React.lazy 的组件"这个场景出现，独立构建入口本身不含任何 `React.lazy`，从根上避开这条路径）。
// 独立入口没有 Shell 那一整套路由，用查询参数比 react-router 的路径参数更简单，不需要为它单独
// 声明一份路由表。
//
// Track F（final-review.md I2/PARK-1，「Before You Begin」预判的风险）：曾经尝试把这里的示例查找
// 也改成按 `contract.source` 懒加载（`import.meta.glob` 非 eager，同 ComponentPage.tsx 的
// data/component-loaders.ts 那一套），跑测试后发现正是上一段注释点名的同一类问题的另一个变体——
// 不止 `React.lazy`，`import.meta.glob` 产生的按需 `import()` 一样会触发
// `@vitest/mocker` 的 "Cannot read properties of undefined (reading 'wrapDynamicImport')"：
// `preview-rendering.test.tsx` 里无论是直接渲染 `<PreviewComponent/>`（ProductGallery 主图断言
// 拿到 null）还是经真实 iframe 导航到 preview.html（Button/ProductGallery/SecondaryTemplate 三个
// HeroUI 尺寸断言全部等不到 iframe 内容），示例数据都卡在"永远处于 loading 状态"——控制台能看到
// 具体是 `product-gallery.demos.tsx`/`secondary.demos.tsx` 这些按需 chunk 的动态 import 失败。
// `ComponentPage.tsx`（文档站外壳内的路由，不经过 preview.html 这个独立构建入口/不涉及整页导航）
// 用同一套 loadContractDetail/loadDemos/loadRulesMd 懒加载完全正常，问题只出在 preview.html 这一侧。
// 因此保留这里最初的 eager 查找方式（从 data/demos.ts 的 allDemos 取），不做按 source 的懒加载——
// preview.html 是一个独立构建入口，这里 eager import 的示例实现不会污染 index.html 的首屏/
// ComponentPage chunk（两者是完全独立的产物，见本文件与 vite.config.ts 的说明），懒加载在这里能拿到
// 的体积收益也有限：同一个 preview.html 入口还服务 PreviewPage（整页预览），后者本来就需要
// `@ddmc-ds/blocks` 的完整楼层/骨架实现才能渲染任意页面配置，`allDemos` 里 ui/biz/blocks 的实现
// 与 PreviewPage 已经需要的部分大量重叠。
//
// 任务 9b：预览入口里不能有任何按需加载（React.lazy、动态 import()）。外壳排队加载预览 iframe，以 iframe 的 load 作为「这个预览
// 加载完了」（src/hooks/usePreviewLoadSlot.ts）；按需加载的请求发生在 load 之后，不受排队约束（test/preview-entry.test.ts 守着）。
// 原来 Icon 的示例预览在挂载后按需加载并注册全量图标，给将来展示子集之外的图标做准备——Icon 的示例只用到文档站图标子集里的图标，
// 这份准备不改变任何渲染结果，却让每个 Icon 预览在 load 之后多出一个 583 KB 的 chunk（开发服务器上是 828 个模块请求），已去掉。
// 全部图标的图库在外壳里（IconGallery.tsx），不受影响。
import { DeviceProvider } from '@ddmc-ds/ui'
import { OverlayInPlace } from '@ddmc-ds/ui/overlay-in-place'
import { useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { allContracts, isTemplateContract } from '../data/contracts.js'
import { allDemos } from '../data/demos.js'
import { inPlaceCanvasOf } from './in-place-overlays.js'
import { PREVIEW_HEIGHT_MESSAGE } from './message.js'

function useReportContentHeight(ref: React.RefObject<HTMLElement | null>): void {
  // 空依赖数组：这个组件只会随 iframe 整页导航（src 变化）而整体重新加载，不会在同一次加载里
  // 收到新的 name/demo 参数，挂载一次、观察到卸载即可，不需要在每次渲染后重建 ResizeObserver。
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // 向上取整再上报：内容高度常是小数（236.375、313.5），原样当 iframe 高度的话，iframe 的视口按整数取，WebKit 向下取整就比文档矮 1px、又能滚。
    // 向上取整后上报的是整数、不小于内容实际高度，iframe 至多比内容多不到 1px 的空白。
    const report = () => {
      window.parent.postMessage({ type: PREVIEW_HEIGHT_MESSAGE, height: Math.ceil(el.getBoundingClientRect().height) }, '*')
    }
    report()
    const observer = new ResizeObserver(report)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
}

export function PreviewComponent() {
  const [searchParams] = useSearchParams()
  const name = searchParams.get('name')
  const demoName = searchParams.get('demo')
  const contract = name ? allContracts.find((c) => c.name === name) : undefined
  // 只认示例表自己的键（Object.hasOwn）：name=constructor 这类查询参数会顺着原型链查到函数，再调它的 .find 就崩了（评审 Minor 3 的同类写法）
  const demo = name && Object.hasOwn(allDemos, name) ? allDemos[name]!.find((d) => d.name === demoName) : undefined
  const measureRef = useRef<HTMLDivElement>(null)

  useReportContentHeight(measureRef)

  if (!demo) {
    return (
      <DeviceProvider size="content">
        <p className="p-16 type-standard-14 text-secondary">未找到示例。</p>
      </DeviceProvider>
    )
  }

  // 骨架：整屏布局，不做内容测量/居中，父页面固定给它完整的设备高度（layout.screen.height），设备容器也是默认的整屏。
  if (contract && isTemplateContract(contract.name)) {
    return <DeviceProvider>{demo.render()}</DeviceProvider>
  }

  const isComponentLayer = contract?.layer === 'ui' || contract?.layer === 'biz'
  const inPlace = inPlaceCanvasOf(contract?.name)

  // 设备容器高度跟着内容走（size="content"）：iframe 高度就是下面 measureRef 的高度，容器不能比它高，否则 iframe 里的文档可以滚动。
  // 楼层自己带页边距（如 mt-page-gutter）：楼层层的 measureRef 是普通块，楼层根节点的上、下外边距会穿过它（外边距折叠）算到它外面，量到的高度就
  // 少了这一截，容器却包得住——iframe 比文档矮 9px，又能滚了，楼层底部那一截也被裁掉。flow-root 让 measureRef 自成块格式化上下文，外边距留在它里面。
  // ui/biz 层的预览内边距 p-24 让组件不贴着 iframe 的边；示例自己带整屏设备容器（ImageViewer：整屏组件）时，内边距会把这层容器挤成 342 宽的 flex 子项、
  // 四周露出白边、iframe 多出 2×24 高，所以直接子元素是 `[data-ddmc-device]` 时内边距去掉（`:has()` 自动识别，不用每个示例标记）。
  // 就地展示的浮层（in-place-overlays.ts）：示例自己那层设备容器按内容定高、不是整屏，照普通组件留内边距（不加上面那条 `:has()` 规则）；
  // 'full-width'（半屏面板）左右不留，设备容器与面板占满设备宽，上下照样留。
  const measureClass = !isComponentLayer
    ? 'flow-root'
    : inPlace === 'full-width'
      ? 'flex items-center justify-center py-24'
      : inPlace === 'padded'
        ? 'flex items-center justify-center p-24'
        : 'flex items-center justify-center p-24 has-[>[data-ddmc-device]]:p-0'
  return (
    <DeviceProvider size="content">
      <div ref={measureRef} className={measureClass}>
        {inPlace ? <OverlayInPlace>{demo.render()}</OverlayInPlace> : demo.render()}
      </div>
    </DeviceProvider>
  )
}
