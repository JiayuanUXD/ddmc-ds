import { Component, type ReactNode } from 'react'
import { Button } from '@ddmc-ds/ui'

/** 预览中的运行时错误保留可见重试入口，避免设备外壳只剩黑色背景。 */
export class PreviewErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-16 bg-card p-24 text-center type-standard-14 text-secondary">
      页面预览未能加载
      <Button variant="neutral" onPress={() => window.location.reload()}>重新加载</Button>
    </div>
    return this.props.children
  }
}
