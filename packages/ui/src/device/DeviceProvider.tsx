import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ConfigProvider, unstableSetRender } from 'antd-mobile'
import zhCN from 'antd-mobile/es/locales/zh-CN.js'
import { createRoot } from 'react-dom/client'
import { vars } from '@ddmc-ds/tokens'
import { NightDimLayer } from './dims.js'
import { NightDimHostContext, type NightDimHostApi } from './night-dim-host.js'
import { useOverlayInPlace } from './overlay-in-place-context.js'

/**
 * antd-mobile 5.43.0 的命令式渲染（`Toast.show` 等）内部用 rc-util 探测 ReactDOM 版本，决定用
 * `createRoot` 还是旧版 `ReactDOM.render`/`unmountComponentAtNode`。React 19 的 `react-dom`
 * 主入口不再导出这三者（移到 `react-dom/client`），rc-util 探测不到 `createRoot`，会退回调用
 * 已经不存在的旧 API，报 "unmountComponentAtNode is not a function"。
 * 按 antd-mobile 官方文档（https://mobile.ant.design/guide/v5-for-19）用 `unstableSetRender`
 * 显式接管，改用 `react-dom/client` 的 `createRoot`。全局只需要设置一次；放在这里是因为
 * `DeviceProvider` 是本包统一设置 antd-mobile（ConfigProvider/语言包）的入口，`Sheet` 的 `Popup`
 * 是普通声明式渲染不受影响，只有 `Toast.show` 这类命令式 API 需要这个垫片。
 *
 * 卸载回调必须真正异步（先让出一个宏任务，再 `unmount()`），不能只是把函数标成 `async` 却在里面
 * 同步调用 `root.unmount()`：antd-mobile 内部（`Mask`/`Toast` 的关闭逻辑）经常在 React 自己的
 * 渲染/提交阶段中途触发这个卸载回调，此时同步调用 `root.unmount()` 会撞上 React 19 的保护性报错
 * "Attempted to synchronously unmount a root while React was already rendering"（声明式 `<Toast>`
 * 重渲染/关闭的测试能稳定复现）。按 antd-mobile 官方 React 19 接入文档给出的写法，用
 * `await new Promise(r => setTimeout(r, 0))` 把 `unmount()` 推到下一个宏任务，让当前这轮渲染先
 * 完整结束，避免与 React 的渲染锁冲突。
 */
unstableSetRender((node, container) => {
  const root = createRoot(container)
  root.render(node)
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
    root.unmount()
  }
})

const DeviceContainerContext = createContext<HTMLElement | null>(null)

/**
 * Track C（fix-wave.md）：Dialog 锁 `document.body` 只挡住了真实浏览器视口的滚动，挡不住页面模板
 * 自己的可滚动内容区（`packages/blocks/src/templates/secondary/index.tsx` 的
 * `.overflow-y-auto` 内容容器）——`DeviceProvider` 的「手机框」`overflow-hidden` 只裁切自己的盒子，
 * 不会连带锁住内部一个独立滚动上下文的滚动条。`ui` 不能反向 import `blocks` 的模板（依赖方向
 * `tokens ← ui ← biz ← blocks`），因此这里提供一个"谁请求锁定、谁读取当前是否锁定"的计数器 +
 * Context：浮层组件（Dialog）用 `useDeviceScrollLock(visible)` 请求锁定，模板/区块自己的可滚动容器
 * 用 `useDeviceScrollLocked()` 读取当前是否该把自己的 `overflow` 切成 `hidden`。计数（不是布尔量）
 * 是因为可能同时有多个浮层各自请求锁定（浮层栈，见 behavior/escape-stack.ts）：只要还有至少一个
 * 请求着，就应该保持锁定，不能一个浮层关闭就提前解锁另一个还开着的浮层要求的锁。
 */
interface DeviceScrollLockApi {
  acquire: () => () => void
}

// 拆成两个 Context 而不是一个"{ locked, acquire }"对象：`acquire` 一旦创建就不再变化
// （`useCallback` 空依赖数组），`DeviceScrollAcquireContext` 的值因此永远是同一个引用；
// `DeviceScrollLockedContext` 只传一个原始布尔值。这样 `useDeviceScrollLock` 的 effect 依赖
// `[locked, acquire]` 里的 `acquire` 永远不变、只在调用方自己的 `locked` 参数真的翻转时才重新
// 订阅——如果只用一个随锁计数变化而换新引用的对象，多个浮层同时请求锁定时，每次计数变化都会让所有
// 消费者的 `useEffect` 因为对象引用变了而重新触发一轮"释放再申请"，虽然最终计数总能收敛，但存在
// 不必要的抖动。
const DeviceScrollAcquireContext = createContext<DeviceScrollLockApi | null>(null)
const DeviceScrollLockedContext = createContext(false)

/**
 * 非 React 场景（如 `showToast`）读取"当前设备容器"用的模块级栈：按挂载顺序记录所有仍在挂载中的
 * `DeviceProvider` 容器，"当前容器"取栈顶（最近挂载且仍在挂载中的那个）。卸载时把自己从栈里移除
 * （不管它在栈的什么位置——不一定是栈顶，比如先挂载 A 再挂载 B，B 仍在挂载时先卸载 A 也要正确处理），
 * 卸载后"当前容器"回落到剩下的里最近挂载的那个；栈空了才回落到 `document.body`。
 *
 * 文档站同一页面渲染多个组件示例（多个 `DeviceProvider`）时是真实场景：早期版本用单个变量，
 * 卸载时不管栈里还有没有别的容器直接置空，导致"卸载最近那个、但更早挂载的还在"时误回落到
 * `document.body`（相当于假装没有任何 DeviceProvider 在挂载）。
 *
 * 这个栈只用来支持"取当前活跃容器"这一种查询；不支持按组件树位置精确解析多个同时挂载的容器
 * （那是 `useDeviceContainer()` 该做的事，它用 React Context，天然按树位置隔离）。
 */
const deviceContainerStack: HTMLElement[] = []

/** 供非组件场景（如 `showToast`）读取当前设备容器；没有挂载中的 `DeviceProvider` 时退回 `document.body` */
export function getDeviceContainer(): HTMLElement {
  return deviceContainerStack.at(-1) ?? document.body
}

export interface DeviceProviderProps {
  children?: ReactNode
  /**
   * 页面主题（组件暗黑模式 D3）：写到「手机框」容器（页面根节点）的 `data-theme`，组件只认 CSS 变量，不需要 React 上下文。
   * 不传就不写这个属性——跟随系统，或由宿主（外层元素上的 data-theme）决定；浮层挂载在这个容器里，跟着一起变。
   */
  theme?: 'light' | 'dark'
  /**
   * 容器尺寸（设计负责人 2026-10-14：组件画布内去掉整屏高的设备容器，否则会产生滚动条）：
   * - `'screen'`（默认）：整屏，固定为参考机型逻辑尺寸 `layout.screen.width` × `layout.screen.height`（390×844）。页面渲染器、页面骨架、
   *   浮层示例、截图测试、导出都用这个——定位、整屏蒙层、百分比高度要有一个确定的整屏才有意义；
   * - `'content'`：宽度仍是 `layout.screen.width`，不设高度，高度跟着内容走。给「按内容高度展示」的地方用（文档站组件示例的预览 iframe 取示例内容的实测高度，
   *   容器固定整屏的话 iframe 里的文档比 iframe 高出一大截，滚轮一滚组件被滚走、右边出现滚动条）。
   *   其余行为与整屏一样：`position: relative`、`overflow: hidden`、`data-ddmc-device`、`data-theme`、浮层挂载、滚动锁、整屏夜间蒙层（铺满容器，此时就是内容那么高）。
   *   容器里没有撑出高度的内容（空容器、内容全是绝对定位）时高度是 0；要整屏浮层（遮罩铺满一整屏）的示例自己再包一层默认的整屏容器。
   *
   * 在「浮层就地展示」上下文（overlay-in-place.tsx，只给文档画布用）里不管传什么都按 `'content'`：弹窗示例自己那层默认整屏的容器在画布里跟着卡片走。
   */
  size?: 'screen' | 'content'
}

/**
 * 「手机框」容器：`Sheet`/`showToast` 等浮层的挂载点。容器本身 `position: relative` +
 * `overflow: hidden`，默认固定为参考机型逻辑尺寸（`layout.screen.width` × `layout.screen.height`，
 * 390×844——设计负责人 2026-09-30 决定 D-7，与本包浏览器测试的截图视口一致），使浮层的定位、裁切相对这个容器而不是整个浏览器
 * 视口——预览、导出（页面被缩放/裁切展示）时浮层才能正确对齐（阶段方案 §4.3）。
 * `size="content"` 时宽度不变、高度跟着内容走（见 `DeviceProviderProps.size`），只给「按内容高度展示」的预览用；默认值不变。
 *
 * 内部包一层 antd-mobile `ConfigProvider` 统一设置中文语言包：只在这里设置一次，业务代码不需要
 * 各自处理 antd-mobile 组件的 locale。
 *
 * 组件暗黑模式 D3：`theme` 写到这个容器的 `data-theme`（页面根节点，不传就跟随系统或宿主）；页面骨架用 `NightDim`（dims.tsx）请求
 * 整屏夜间蒙层时，在这个容器里统一画一层（设备容器的直接子节点、层级最高），多个骨架同时请求也只有一层。
 */
export function DeviceProvider({ children, theme, size = 'screen' }: DeviceProviderProps) {
  // 文档画布的「浮层就地展示」：按内容定高（同 size="content"），见 overlay-in-place.tsx；不在上下文里时就是 size 本身
  const fillsScreen = size === 'screen' && !useOverlayInPlace()
  const ref = useRef<HTMLDivElement>(null)
  const [container, setContainer] = useState<HTMLElement | null>(null)
  const [lockCount, setLockCount] = useState(0)
  const [nightDimCount, setNightDimCount] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setContainer(el)
    deviceContainerStack.push(el)
    return () => {
      const index = deviceContainerStack.lastIndexOf(el)
      if (index !== -1) deviceContainerStack.splice(index, 1)
    }
  }, [])

  const acquire = useCallback((): (() => void) => {
    setLockCount((count) => count + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      setLockCount((count) => count - 1)
    }
  }, [])
  const acquireApi = useMemo<DeviceScrollLockApi>(() => ({ acquire }), [acquire])

  const acquireNightDim = useCallback((): (() => void) => {
    setNightDimCount((count) => count + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      setNightDimCount((count) => count - 1)
    }
  }, [])
  const nightDimApi = useMemo<NightDimHostApi>(() => ({ acquire: acquireNightDim }), [acquireNightDim])

  return (
    <div ref={ref} data-ddmc-device data-theme={theme} className="relative overflow-hidden" style={{ width: vars.layout.screen.width, height: fillsScreen ? vars.layout.screen.height : undefined }}>
      <ConfigProvider locale={zhCN}>
        <DeviceContainerContext.Provider value={container}>
          <DeviceScrollAcquireContext.Provider value={acquireApi}>
            <DeviceScrollLockedContext.Provider value={lockCount > 0}>
              <NightDimHostContext.Provider value={nightDimApi}>{children}</NightDimHostContext.Provider>
            </DeviceScrollLockedContext.Provider>
          </DeviceScrollAcquireContext.Provider>
        </DeviceContainerContext.Provider>
      </ConfigProvider>
      {/* 整屏夜间蒙层：设备容器的直接子节点、铺满整个「手机框」，层级 z.night-dim 比挂在这里的浮层（半屏面板、弹窗、轻提示）都高 */}
      {nightDimCount > 0 && <NightDimLayer />}
    </div>
  )
}

/** 浮层挂载容器：`DeviceProvider` 内部返回「手机框」容器；没有 Provider 时返回 `document.body` */
export function useDeviceContainer(): HTMLElement {
  const container = useContext(DeviceContainerContext)
  return container ?? document.body
}

/**
 * 浮层组件用：`locked` 为 true 期间向所属 `DeviceProvider` 请求"设备容器内的滚动条应该锁定"，
 * `locked` 变回 false（或组件卸载）时自动释放。允许同时有多个浮层各自请求（计数），只要至少一个还在
 * 请求就保持锁定。没有 `DeviceProvider`（如脱离设备容器直接在真实页面里用）时是空操作——这种场景下
 * 组件自己对 `document.body.style.overflow` 的锁定就是全部需要的效果，`useDeviceContainer()` 本来
 * 就会退回 `document.body`，没有第二层可以额外锁的"设备容器"。
 */
export function useDeviceScrollLock(locked: boolean): void {
  const api = useContext(DeviceScrollAcquireContext)
  useEffect(() => {
    if (!locked || !api) return
    return api.acquire()
  }, [locked, api])
}

/**
 * 供页面模板/区块自己的可滚动容器（如 `templates/secondary` 的 `.overflow-y-auto` 内容区）读取：
 * 当前是否至少有一个浮层通过 `useDeviceScrollLock(true)` 请求了锁定，读到 true 时应该把自己的
 * `overflow` 切成 `hidden`，不再响应滚动。没有 `DeviceProvider` 时恒为 `false`。
 */
export function useDeviceScrollLocked(): boolean {
  return useContext(DeviceScrollLockedContext)
}
