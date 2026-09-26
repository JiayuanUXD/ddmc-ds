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
// fix round 1 item 3（HeroUI 风格预览）：三种尺寸行为——
// - 骨架（模板）：保持完整 812 高度，不做任何自适应/居中，骨架代表整屏布局，裁剪会误导。
// - 楼层：保持 375 宽，按内容自然高度显示（不居中——楼层本来就该撑满设备宽度）。
// - ui/biz 组件：在 375 宽的设备画布里居中（水平+垂直，通过内容自身不撑满高度自然实现）+ 内边距，
//   看起来像一张小卡片而不是贴在角落。
// 三种情况都用 ResizeObserver 测量"实际渲染内容"（不是 DeviceProvider 固定 812 的外壳）的高度，
// 通过 postMessage 上报给父页面（ComponentPage.tsx），父页面据此设置 iframe 高度（骨架除外）。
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
