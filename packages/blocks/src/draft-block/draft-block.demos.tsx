import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { draftBlockBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'promoCard',
    label: '营销卡片草稿',
    render: () =>
      draftBlockBlock.render(
        draftBlockBlock.props.parse({
          title: '新增营销卡片',
          note: '用于需求讨论的非标探索模块',
          surface: 'accent',
          elements: [
            {
              kind: 'row',
              justify: 'between',
              align: 'center',
              children: [
                { kind: 'tag', label: '新提案', tone: 'promo' },
                { kind: 'price', value: '19.9', origin: '29.9' },
              ],
            },
            { kind: 'text', content: '限时活动说明文案，双击可直接修改', variant: 'body' },
            { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
          ],
        }),
        demoBlockContext('draft-block-demo-promo-card'),
      ),
  },
]
