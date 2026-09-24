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
 */
unstableSetRender((node, container) => {
  const root = createRoot(container)
  root.render(node)
  return async () => {
    root.unmount()
  }
})

const DeviceContainerContext = createContext<HTMLElement | null>(null)

/**
 * 非 React 场景（如 `showToast`）读取"当前设备容器"用的模块级单例：只反映最近一个挂载中的
 * `DeviceProvider`，不支持多个 `DeviceProvider`同时挂载时的精确定位——与 ddds 页面引擎的全局
 * `#ddmc-portal-root`（`document.getElementById`）是同一个简化思路的 React 化版本。阶段 1
 * 预览/导出/测试都只有一个「手机框」在场，这个简化足够；真正基于组件树位置的 React 用法应使用
 * `useDeviceContainer()`。
 */
let activeDeviceContainer: HTMLElement | null = null

/** 供非组件场景（如 `showToast`）读取当前设备容器；没有挂载中的 `DeviceProvider` 时退回 `document.body` */
export function getDeviceContainer(): HTMLElement {
  return activeDeviceContainer ?? document.body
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
    setContainer(el)
    activeDeviceContainer = el
    return () => {
      if (activeDeviceContainer === el) activeDeviceContainer = null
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
