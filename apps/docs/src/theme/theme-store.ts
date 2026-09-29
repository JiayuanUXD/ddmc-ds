// 深浅色选择的内存单例（方案 §4）：当前选择只在这里存一份，所有 ThemeToggle 都订阅它。
//
// 为什么不让每个切换控件各自 useState、各自读本地存储：切换控件会被重新挂载（外壳曾经在换页时整个重挂——首页
// 与其它页在路由表里是两种不同的外壳元素；现在所有路由共用 ShellRoute，换页不再重挂，但同时挂着多个控件、
// 以后调整外壳结构，都会遇到同样的问题）。每次挂载都重新读一遍本地存储的话，存储不可用（隐私模式、被禁用）
// 时，用户刚选好的配色一重挂就退回「跟随系统」。所以本地存储只负责「下次打开还记得」，读写都尽力而为；
// 当前页面里的选择以这里的内存值为准——第一次读取时从本地存储初始化一次，之后一直用内存里的。
// 取值规则（读写存储、跟随系统、解析）仍在 theme.ts 的纯函数里，这里只管「当前是哪一个」。
import { browserThemeEnvironment, readThemeMode, writeThemeMode } from './theme.js'
import type { ThemeEnvironment, ThemeMode } from './theme.js'

let environment: ThemeEnvironment | undefined
let current: ThemeMode | undefined
const listeners = new Set<() => void>()

/** 浏览器环境（本地存储、系统配色）：第一次用到时才创建，import 这个模块本身不碰 window */
export function themeEnvironment(): ThemeEnvironment {
  environment ??= browserThemeEnvironment()
  return environment
}

/** 当前的选择。第一次调用时从本地存储读（读不到、读失败都是「跟随系统」），之后一直返回内存里的值 */
export function getThemeMode(): ThemeMode {
  current ??= readThemeMode(themeEnvironment())
  return current
}

/** 换选择：内存里立刻生效并通知订阅者，写本地存储尽力而为（失败只是下次打开记不住） */
export function setThemeMode(next: ThemeMode): void {
  current = next
  writeThemeMode(themeEnvironment(), next)
  for (const listener of [...listeners]) listener()
}

export function subscribeThemeMode(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 仅供测试：忘掉内存里的选择与浏览器环境，下一次读取重新从本地存储取值。
 * 模块级状态在同一个测试文件的用例之间会一直保留，用例结束时必须调用它。 */
export function resetThemeStoreForTests(): void {
  environment = undefined
  current = undefined
}
