import type { Demo } from '../contract/index.js'
import { Tabs } from './Tabs.js'

export const demos: Demo[] = [
  {
    name: 'two-column',
    label: '横向二列',
    render: () => (
      <Tabs
        items={[
          { key: 'detail', label: '详情' },
          { key: 'reviews', label: '评价' },
        ]}
        defaultValue="detail"
        aria-label="商品详情标签"
        onChange={() => {}}
      />
    ),
  },
  {
    name: 'three-column',
    label: '横向三列',
    render: () => (
      <Tabs
        items={[
          { key: 'detail', label: '详情' },
          { key: 'params', label: '参数' },
          { key: 'reviews', label: '评价' },
        ]}
        defaultValue="detail"
        aria-label="商品详情标签"
        onChange={() => {}}
      />
    ),
  },
  {
    name: 'four-column',
    label: '横向四列',
    render: () => (
      <Tabs
        items={[
          { key: 'detail', label: '详情' },
          { key: 'params', label: '参数' },
          { key: 'reviews', label: '评价' },
          { key: 'qa', label: '问答' },
        ]}
        defaultValue="detail"
        aria-label="商品详情标签"
        onChange={() => {}}
      />
    ),
  },
  {
    name: 'vertical',
    label: '竖向分类',
    render: () => (
      <Tabs
        orientation="vertical"
        items={[
          { key: 'fruit', label: '新鲜水果' },
          { key: 'veg', label: '时令蔬菜' },
          { key: 'meat', label: '肉禽蛋品' },
        ]}
        defaultValue="fruit"
        aria-label="商品分类"
        onChange={() => {}}
      />
    ),
  },
]
