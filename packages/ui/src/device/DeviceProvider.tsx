import type { ReactNode } from 'react'
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import { ConfigProvider, unstableSetRender } from 'antd-mobile'
import zhCN from 'antd-mobile/es/locales/zh-CN.js'
import { createRoot } from 'react-dom/client'
import { vars } from '@ddmc-ds/tokens'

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
}

/**
 * 「手机框」容器：`Sheet`/`showToast` 等浮层的挂载点。容器本身 `position: relative` +
 * `overflow: hidden`，固定为标准机型逻辑尺寸（`layout.screen.width` × `layout.screen.height`，
 * 375×812，与本包浏览器测试的截图视口一致），使浮层的定位、裁切相对这个容器而不是整个浏览器
 * 视口——预览、导出（页面被缩放/裁切展示）时浮层才能正确对齐（阶段方案 §4.3）。
 *
 * 内部包一层 antd-mobile `ConfigProvider` 统一设置中文语言包：只在这里设置一次，业务代码不需要
 * 各自处理 antd-mobile 组件的 locale。
 */
export function DeviceProvider({ children }: DeviceProviderProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [container, setContainer] = useState<HTMLElement | null>(null)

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

  return (
    <div ref={ref} data-ddmc-device className="relative overflow-hidden" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}>
      <ConfigProvider locale={zhCN}>
        <DeviceContainerContext.Provider value={container}>{children}</DeviceContainerContext.Provider>
      </ConfigProvider>
    </div>
  )
}

/** 浮层挂载容器：`DeviceProvider` 内部返回「手机框」容器；没有 Provider 时返回 `document.body` */
export function useDeviceContainer(): HTMLElement {
  const container = useContext(DeviceContainerContext)
  return container ?? document.body
}
