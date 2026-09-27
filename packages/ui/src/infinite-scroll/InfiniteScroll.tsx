// ddds 没有无限滚动组件可比对，"加载中…"/"没有更多了"两句文案是本任务给定的确定值（task-13-rulings.md
// 13b 裁决 4），不是从 ddds 量出来的。
import { InfiniteScroll as AntdInfiniteScroll, useConfig } from 'antd-mobile'
import { componentMarkers } from '../contract/index.js'
import { Pressable } from '../pressable/Pressable.js'
import { infiniteScrollContract } from './infinite-scroll.contract.js'

export interface InfiniteScrollProps {
  /** 是否还有更多；false 时停止触发 loadMore，展示"没有更多了" */
  hasMore: boolean
  /** 滚动到容器底部附近时触发；返回的 Promise resolve 表示这一批数据加载完成 */
  loadMore: () => Promise<void>
}

const markers = componentMarkers(infiniteScrollContract)

function StatusText({ hasMore, failed, retry }: { hasMore: boolean; failed: boolean; retry: () => void }) {
  // 加载失败不在本任务的裁决范围内（裁决 4 只要求"加载中…"/"没有更多了"两句），但 antd-mobile 的
  // loadMore 抛错时确实会把 failed/retry 传给这里，不处理的话会一直卡在"加载中…"、且没有重试入口。
  // 复用 antd-mobile 自己的官方中文翻译（useConfig 的 locale.InfiniteScroll，antd-mobile 5.43.0
  // 未挂 ConfigProvider 时的全局默认值就是 zh-CN，见 config-provider.js 的 defaultConfigRef），
  // 不是本组件另外编的文案。
  const { locale } = useConfig()
  if (failed) {
    return (
      <span className="flex items-center gap-4">
        <span className="type-standard-12 text-tertiary">{locale.InfiniteScroll.failedToLoad}</span>
        <Pressable aria-label={locale.InfiniteScroll.retry} onPress={retry} className="type-standard-12 text-brand">
          {locale.InfiniteScroll.retry}
        </Pressable>
      </span>
    )
  }
  return <span className="type-standard-12 text-tertiary">{hasMore ? '加载中…' : '没有更多了'}</span>
}

/**
 * 无限滚动：封装 antd-mobile `InfiniteScroll`。放在列表内容末尾（不是包住列表），antd-mobile 内部
 * 用 `getScrollParent` 找到自己最近的可滚动祖先（`overflow: auto/scroll` 且 `scrollHeight >
 * clientHeight`），没有找到时才退回 `window`——因此天然支持"设备容器内部自己的滚动区域"（如
 * `templates/secondary` 的 `overflow-y-auto` 内容区），不需要额外接线；同一份实现放进
 * `document.body` 直接滚动的普通网页里也一样工作。
 *
 * antd-mobile 的 `InfiniteScroll`（`node_modules/antd-mobile/es/components/infinite-scroll/
 * infinite-scroll.js`）用 `withNativeProps` 转发 `data-*`，观测标记能直接落在真实 DOM 上（不需要
 * Toast/ImageViewer 那种占位 `<span>` 技术）。
 */
export function InfiniteScroll({ hasMore, loadMore }: InfiniteScrollProps) {
  return (
    <AntdInfiniteScroll {...markers} hasMore={hasMore} loadMore={loadMore}>
      {(hasMoreArg, failed, retry) => <StatusText hasMore={hasMoreArg} failed={failed} retry={retry} />}
    </AntdInfiniteScroll>
  )
}
