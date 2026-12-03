import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { frenzyHeroHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      frenzyHeroHeaderBlock.render(
        frenzyHeroHeaderBlock.props.parse({
          title: '今日疯抢',
          subscribed: false,
          flashItems: [
            { id: 'fl-1', image: placeholderImage('蓝莓', 160, 160), title: '秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
            { id: 'fl-2', image: placeholderImage('酸奶', 160, 160), title: '简爱0蔗糖发酵乳 4杯', hint: '已省¥3', price: '15.8', originPrice: '18.8' },
            { id: 'fl-3', image: placeholderImage('气泡水', 160, 160), title: '元气森林气泡水 480ml', hint: '已省¥3', price: '15.8', originPrice: '18.8' },
          ],
        }),
        demoBlockContext('frenzy-hero-header-default'),
      ),
  },
]
