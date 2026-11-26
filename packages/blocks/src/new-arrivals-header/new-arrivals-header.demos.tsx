import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { newArrivalsHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      newArrivalsHeaderBlock.render(
        newArrivalsHeaderBlock.props.parse({
          title: '新品·时令',
          heroItems: [
            {
              id: 'na-h1',
              image: placeholderImage('鲜牛奶', 420, 240),
              quote: '“肠胃亲和好吸收”',
              title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
              price: '12.8',
              unit: '/份',
              originPrice: '14.76',
            },
            {
              id: 'na-h2',
              image: placeholderImage('生蚝', 420, 240),
              quote: 'TOP 鲜活人气榜第1名',
              title: '鲜活有机乳山净化生蚝 280g',
              price: '12.8',
              unit: '/份',
              originPrice: '16.90',
            },
          ],
          trialItems: [
            { id: 'tr-1', image: placeholderImage('酸奶', 120, 120), title: '希腊风味酸奶', originPrice: '10.9' },
            { id: 'tr-2', image: placeholderImage('紫薯包', 120, 120), title: '紫薯萌包', originPrice: '10.9' },
            { id: 'tr-3', image: placeholderImage('黄瓜', 120, 120), title: '有机小黄瓜', originPrice: '10.9' },
            { id: 'tr-4', image: placeholderImage('荞麦面', 120, 120), title: '低GI荞麦面', originPrice: '10.9' },
          ],
          activeTab: 'new',
          tabs: [
            { key: 'new', label: '新品推荐' },
            { key: 'season', label: '11月正当时' },
            { key: 'quality', label: '品质上新' },
          ],
        }),
        demoBlockContext('new-arrivals-header-default'),
      ),
  },
]
