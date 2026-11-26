import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { aiButlerInputBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      aiButlerInputBarBlock.render(
        aiButlerInputBarBlock.props.parse({
          placeholder: '可以问我问题哦~',
          prompts: [
            { id: 'eat', label: '今天吃什么' },
            { id: 'lucky', label: '今日开运菜', badge: '新' },
            { id: 'pk', label: '商品pk' },
            { id: 'diet', label: '减脂食谱' },
          ],
        }),
        demoBlockContext('ai-butler-input-bar-default'),
      ),
  },
]
