// `preview.html?kind=component&name=...&demo=...`：iframe 里渲染的组件示例，独立于文档站外壳
// （组件样式与文档站外壳样式互不影响），在 DeviceProvider 里按 375 宽渲染。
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
import { DeviceProvider } from '@ddmc-ds/ui'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { allContracts, isTemplateContract } from '../data/contracts.js'
import { allDemos } from '../data/demos.js'
import { PREVIEW_HEIGHT_MESSAGE } from './message.js'

/**
 * 阶段 3 任务 4 需求 5（文档站图标包）：Icon 组件预览页按需加载全部图标——文档站构建把
 * packages/ui/src/icon/raw-svgs.ts 换成只含整站实际用到图标的窄导入（vite.config.ts 的
 * docsIconSubsetPlugin），Icon 自己的示例（basic/sizes/colors/unknown-fallback）只用到 6 个
 * 图标，都在这个窄子集里，本来就能正常渲染；这个 effect 是额外的、非阻塞的准备工作：把全量图标
 * 集异步注册进 Icon 组件内部的查表，供将来任何需要展示 6 个之外图标的场景使用（如交互式选择器），
 * 不改变当前任何示例的渲染结果。
 *
 * 关键点：这是"在背后把数据准备好"，不是"组件内部异步加载"——`Icon` 组件本身的渲染（下面的
 * `demo.render()`）全程保持同步，不等待这个 effect；`@ddmc-ds/ui/icon-registry`/
 * `@ddmc-ds/ui/icon-registry-all` 都是动态 import()，只有真的进入 Icon 预览页时才会触发下载，
 * 是独立于当前页面主 chunk 的懒加载 chunk。 */
function useLoadFullIconSetForIconPreview(contractName: string | undefined): void {
  useEffect(() => {
    if (contractName !== 'Icon') return
    let cancelled = false
    void (async () => {
      const [{ registerIconSvgs }, { loadAllSvgsRaw }] = await Promise.all([
        import('@ddmc-ds/ui/icon-registry'),
        import('@ddmc-ds/ui/icon-registry-all'),
      ])
      const svgs = await loadAllSvgsRaw()
      if (!cancelled) registerIconSvgs(svgs)
    })()
    return () => {
      cancelled = true
    }
  }, [contractName])
}

function useReportContentHeight(ref: React.RefObject<HTMLElement | null>): void {
  // 空依赖数组：这个组件只会随 iframe 整页导航（src 变化）而整体重新加载，不会在同一次加载里
  // 收到新的 name/demo 参数，挂载一次、观察到卸载即可，不需要在每次渲染后重建 ResizeObserver。
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const report = () => {
      window.parent.postMessage({ type: PREVIEW_HEIGHT_MESSAGE, height: el.getBoundingClientRect().height }, '*')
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
  const demo = name ? allDemos[name]?.find((d) => d.name === demoName) : undefined
  const measureRef = useRef<HTMLDivElement>(null)

  useReportContentHeight(measureRef)
  useLoadFullIconSetForIconPreview(contract?.name)

  if (!demo) {
    return (
      <DeviceProvider>
        <p className="p-16 type-standard-14 text-secondary">未找到示例。</p>
      </DeviceProvider>
    )
  }

  // 骨架：整屏布局，不做内容测量/居中，父页面固定给它完整的 812 高度。
  if (contract && isTemplateContract(contract.name)) {
    return <DeviceProvider>{demo.render()}</DeviceProvider>
  }

  const isComponentLayer = contract?.layer === 'ui' || contract?.layer === 'biz'

  return (
    <DeviceProvider>
      <div ref={measureRef} className={isComponentLayer ? 'flex items-center justify-center p-24' : undefined}>
        {demo.render()}
      </div>
    </DeviceProvider>
  )
}
