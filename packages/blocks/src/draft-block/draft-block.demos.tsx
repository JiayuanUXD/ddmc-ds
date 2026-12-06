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
  {
    // 多状态：横幅底色（`surface` 枚举取值之一）
    name: 'banner',
    label: '横幅草稿',
    render: () =>
      draftBlockBlock.render(
        draftBlockBlock.props.parse({
          title: '新增横幅草稿',
          note: '用于需求讨论的非标探索模块',
          surface: 'banner',
          elements: [
            { kind: 'text', content: '横幅说明文案，双击可直接修改', variant: 'body' },
            { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
          ],
        }),
        demoBlockContext('draft-block-demo-banner'),
      ),
  },
  {
    // 多状态：弱化底色（`surface` 枚举取值之一）
    name: 'subtle',
    label: '弱化底色草稿',
    render: () =>
      draftBlockBlock.render(
        draftBlockBlock.props.parse({
          title: '新增弱化草稿',
          note: '用于需求讨论的非标探索模块',
          surface: 'subtle',
          elements: [
            { kind: 'text', content: '弱化底色说明文案，双击可直接修改', variant: 'body' },
            { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
          ],
        }),
        demoBlockContext('draft-block-demo-subtle'),
      ),
  },
  {
    // 多状态：卡片底色（`surface` 的默认值）
    name: 'card',
    label: '卡片底色草稿',
    render: () =>
      draftBlockBlock.render(
        draftBlockBlock.props.parse({
          title: '新增卡片草稿',
          note: '用于需求讨论的非标探索模块',
          surface: 'card',
          elements: [
            { kind: 'text', content: '卡片说明文案，双击可直接修改', variant: 'body' },
            { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
          ],
        }),
        demoBlockContext('draft-block-demo-card'),
      ),
  },
]
