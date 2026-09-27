import type { Demo } from '../contract/index.js'
import { InfiniteScroll } from './InfiniteScroll.js'

// 两个示例都只依赖 hasMore 这一个 prop 同步决定文案（"加载中…"/"没有更多了"），不依赖任何异步/
// 滚动触发的状态——loadMore 传一个永不 resolve 的 Promise，画面不会因为 antd 内部真的调用了它
// 而发生任何变化，截图因此是确定的、不需要等待或模拟滚动。
function neverResolves(): Promise<void> {
  return new Promise(() => {})
}

export const demos: Demo[] = [
  {
    name: 'loading',
    label: '加载中',
    render: () => <InfiniteScroll hasMore loadMore={neverResolves} />,
  },
  {
    name: 'no-more',
    label: '没有更多',
    render: () => <InfiniteScroll hasMore={false} loadMore={neverResolves} />,
  },
]
