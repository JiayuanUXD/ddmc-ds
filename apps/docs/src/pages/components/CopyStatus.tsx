// 复制结果的播报（评审 I5）：每个复制控件旁边放一个视觉上隐藏的 role=status（polite），文字在「已复制」「复制失败」和空之间变。
// 这个区域一直在页面里（平时是空的），文字变化才能被读屏可靠地读出来；按钮自己的文字变化读屏不一定会播报。
import type { CopyState } from '../../hooks/useCopy.js'

export function CopyStatus({ state, doneText = '已复制' }: { state: CopyState; doneText?: string }) {
  return (
    <span role="status" aria-live="polite" className="sr-only">
      {state === 'done' ? doneText : state === 'failed' ? '复制失败' : ''}
    </span>
  )
}
