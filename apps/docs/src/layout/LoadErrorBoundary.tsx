// 按需加载失败的兜底（最终评审 S14）。部署了新版本（旧标签页要的 chunk 文件已经不在）、开发服务器重新优化了依赖、断网时，
// React.lazy 的 import() 被拒，错误原来一路抛到根上，整个页面卸载成一片空白——数据加载失败时倒有明确的「加载失败」。
// 这个错误边界把失败圈在原处：
// - 路由正文（App.tsx 的 ShellRoute）：显示「加载失败，请刷新页面重试。」，外壳照常；地址变了就复位（resetKey），换页即恢复；
// - 搜索弹窗（useSearchLauncher）：什么都不显示，并通知启动器当作弹窗已经关闭（焦点回到搜索框）。
// 外壳图标原来也按需加载、也包在这里（ShellIcon）；跟进计划 F2 起图标来自 lucide-react、@gravity-ui/icons，随外壳一起打包，没有按需加载的图标了。
// React.lazy 会记住失败，同一个模块再渲染还是失败，要重新下载只能刷新页面（提示里这样说）。
// 本文件是外壳常驻文件（test/shell-imports.test.ts 守着它的引入）。
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

export interface LoadErrorBoundaryProps {
  children?: ReactNode
  /** 出错时显示的内容；不给就什么都不显示 */
  fallback?: ReactNode
  /** 这个值变了就复位、重新渲染子树（路由正文用当前地址） */
  resetKey?: string
  /** 接住错误之后调用 */
  onError?: (error: unknown) => void
}

interface State {
  failed: boolean
}

export class LoadErrorBoundary extends Component<LoadErrorBoundaryProps, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    // 留下线索：控制台里看得到是哪个模块没加载到
    console.error('[docs] 按需加载失败', error, info.componentStack)
    this.props.onError?.(error)
  }

  /** 复位放在提交之后判断（与 react-error-boundary 的 resetKeys 同一个做法），不在渲染时判断：要是这次换页换到的页面也加载失败，
   * 渲染时复位会让它在同一次渲染里再抛一次，错误就越过这个边界抛到根上。只在「上一次提交时已经是失败状态、并且 resetKey 变了」
   * 时复位——刚接住错误的那次提交，上一次的状态还不是失败，不会马上又复位 */
  componentDidUpdate(previousProps: LoadErrorBoundaryProps, previousState: State): void {
    if (this.state.failed && previousState.failed && previousProps.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  render(): ReactNode {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}
