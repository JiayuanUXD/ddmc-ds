import { createContext } from 'react'

/**
 * 整屏夜间蒙层的请求（组件暗黑模式 D3，见 dims.tsx 的 NightDim）：页面骨架（一级页、二级页、半屏面板）各自请求一次，
 * DeviceProvider 只要还有请求就在设备容器里画一层——页面骨架与打开的半屏面板骨架同时在时也只有一层，不会叠成两层 16%。
 * 与设备容器的滚动锁同样用计数：骨架卸载时撤掉自己的请求，全部撤掉后蒙层跟着去掉。
 * 单独成一个文件，DeviceProvider.tsx 与 dims.tsx 都从这里取，两者之间不互相引用。只在本目录内部用，不从包入口导出。
 */
export interface NightDimHostApi {
  /** 请求一层蒙层，返回撤掉这次请求的函数（重复调用只撤一次） */
  acquire: () => () => void
}

export const NightDimHostContext = createContext<NightDimHostApi | null>(null)
