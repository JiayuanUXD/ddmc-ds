import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { supermarketHeroBlock } from './index.js'

const melon = {
  id: 'melon',
  background: placeholderImage('西瓜汁背景', 390, 320),
  title: '叮咚V5 HPP 鲜榨特小凤西瓜汁750ml',
  image: placeholderImage('西瓜汁', 120, 120),
  price: '24.9',
  unit: '/份',
}
const pomelo = {
  id: 'pomelo',
  background: placeholderImage('柚汁背景', 390, 320),
  title: '叮咚V5金银花粉柚汁 柚子复合果汁饮料',
  image: placeholderImage('柚汁', 120, 120),
  price: '19.9',
  unit: '/份',
  originPrice: '30.8',
}

export const demos: Demo[] = [
  {
    name: 'default',
    label: '两张轮播',
    render: () =>
      supermarketHeroBlock.render(
        {
          slides: [melon, pomelo],
          autoplay: false,
          autoplayInterval: 5000,
        },
        demoBlockContext('supermarket-hero-demo-default'),
      ),
  },
  {
    name: 'single',
    label: '只有一张（不轮播）',
    render: () =>
      supermarketHeroBlock.render(
        {
          slides: [melon],
          autoplay: false,
          autoplayInterval: 5000,
        },
        demoBlockContext('supermarket-hero-demo-single'),
      ),
  },
  {
    name: 'out-of-stock',
    label: '缺货（异常）',
    render: () =>
      supermarketHeroBlock.render(
        {
          slides: [{ ...melon, outOfStock: true }],
          autoplay: false,
          autoplayInterval: 5000,
        },
        demoBlockContext('supermarket-hero-demo-out-of-stock'),
      ),
  },
]
