import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchHeaderBlock } from './index.js'
export const demos: Demo[] = [
  {
    name: 'discovery',
    label: '搜索发现头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({ view: 'discovery', sort: { key: 'relevance', order: 'default' } }),
        demoBlockContext('search-header-discovery'),
      ),
  },
  {
    name: 'results',
    label: '搜索结果头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-results'),
      ),
  },
  {
    name: 'mixed',
    label: '带快筛和活动',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'mixed',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-mixed'),
      ),
  },
  {
    // 空态：搜索无结果（搜索页真实状态 `empty` 的 view 与关键词）
    name: 'empty',
    label: '无结果头部（空态）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'empty',
          keyword: '丑土豆',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-empty'),
      ),
  },
  {
    // 异常：拼音纠错（搜索页真实状态 `corrected` 的 view 与关键词）
    name: 'corrected',
    label: '拼音纠错头部（异常）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'corrected',
          keyword: 'niurou',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-corrected'),
      ),
  },
  {
    // 多状态：单列结果（搜索页真实状态 `list`）
    name: 'list',
    label: '单列结果头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          layout: 'list',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-list'),
      ),
  },
]
