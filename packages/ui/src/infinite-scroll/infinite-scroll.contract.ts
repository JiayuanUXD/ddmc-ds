import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { infiniteScrollMeta } from './infinite-scroll.meta.js'

export const infiniteScrollContract = defineContract({
  ...infiniteScrollMeta,
  label: '无限滚动',
  layer: 'ui',
  status: 'draft',
  summary: '列表滚动到底部附近时自动加载更多数据，放在列表末尾（不是列表的容器）',
  source: 'packages/ui/src/infinite-scroll',
  base: 'antd-mobile/InfiniteScroll',
  props: z.object({
    hasMore: z.boolean().meta({
      label: '是否还有更多',
      description: 'true 时滚动到底部附近会触发 loadMore、展示"加载中…"；false 时停止触发、展示"没有更多了"',
    }),
  }),
  callbacks: [
    {
      name: 'loadMore',
      label: '加载更多',
      description: '滚动到容器底部附近（antd-mobile 默认阈值 250px）时触发；返回的 Promise resolve 表示这一批数据加载完成',
    },
  ],
  states: [
    { name: 'loading', label: '加载中', props: { hasMore: true } },
    { name: 'no-more', label: '没有更多', props: { hasMore: false } },
  ],
})
