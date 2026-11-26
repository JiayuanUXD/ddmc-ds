import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'entry',
    label: '浮层态（空输入带热词标签）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          mode: 'entry',
          activeTab: 'goods',
          keyword: '',
          placeholder: '酸奶',
          placeholderTag: '0添加',
          showVoice: true,
        }),
        demoBlockContext('search-header-demo-entry'),
      ),
  },
  {
    name: 'suggest',
    label: '联想态（已输入关键词）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          mode: 'entry',
          activeTab: 'goods',
          keyword: '酸奶',
          placeholder: '酸奶',
          showVoice: false,
        }),
        demoBlockContext('search-header-demo-suggest'),
      ),
  },
  {
    name: 'result',
    label: '结果态（关键词胶囊与视图切换）',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          mode: 'result',
          keyword: '酸奶',
          cartBadge: { count: 10 },
          resultLayout: 'double-col',
        }),
        demoBlockContext('search-header-demo-result'),
      ),
  },
]
