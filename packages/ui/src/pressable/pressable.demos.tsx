import type { Demo } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from './Pressable.js'

export const demos: Demo[] = [
  {
    name: 'icon-only',
    label: '纯图标（必须传 aria-label）',
    render: () => (
      <Pressable aria-label="购物车" className="flex" onPress={() => {}}>
        <Icon name="Cart" size={24} />
      </Pressable>
    ),
  },
  {
    name: 'with-text',
    label: '带文字内容',
    render: () => (
      <Pressable className="type-standard-14 text-primary" onPress={() => {}}>
        去看看
      </Pressable>
    ),
  },
  {
    name: 'disabled',
    label: '禁用态',
    render: () => (
      <Pressable disabled aria-label="购物车" className="flex opacity-disabled">
        <Icon name="Cart" size={24} />
      </Pressable>
    ),
  },
]
