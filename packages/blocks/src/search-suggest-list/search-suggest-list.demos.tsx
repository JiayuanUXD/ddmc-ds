import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchSuggestListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认联想列表（酸奶）',
    render: () =>
      searchSuggestListBlock.render(
        searchSuggestListBlock.props.parse({
          query: '酸奶',
          quickTitle: '猜你想搜',
          quickTags: ['草莓', '鲈鱼', '小番茄', '黄金苹果', '西瓜'],
          suggestions: ['高钙酸奶', '鲜酸奶', '日日鲜🥛酸奶', '酸奶整箱', '光明鲜酸奶', '脱脂酸奶'],
        }),
        demoBlockContext('search-suggest-list-demo-default'),
      ),
  },
]
