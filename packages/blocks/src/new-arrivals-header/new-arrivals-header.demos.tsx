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
  {
    // 空态：主推、试用与页签都为空（三项都允许为空数组）
    name: 'empty',
    label: '空主推与试用（空态）',
    render: () =>
      newArrivalsHeaderBlock.render(
        newArrivalsHeaderBlock.props.parse({ title: '新品·时令', heroItems: [], trialItems: [], activeTab: 'new', tabs: [] }),
        demoBlockContext('new-arrivals-header-empty'),
      ),
  },
  {
    // 边界：只有一个主推商品（真实数据 `new-arrivals.heroItems` 的第一项）
    name: 'single-hero',
    label: '单个主推商品',
    render: () =>
      newArrivalsHeaderBlock.render(
        newArrivalsHeaderBlock.props.parse({
          title: '新品·时令',
          heroItems: [
            { id: 'na-h1', image: placeholderImage('鲜牛奶', 300, 300), quote: '“肠胃亲和好吸收”', title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒', price: '12.8', unit: '/份', originPrice: '14.76' },
          ],
          trialItems: [{ id: 'tr-1', image: placeholderImage('酸奶', 200, 200), title: '希腊风味酸奶', originPrice: '10.9' }],
          activeTab: 'new',
          tabs: [{ key: 'new', label: '新品推荐' }],
        }),
        demoBlockContext('new-arrivals-header-single-hero'),
      ),
  },
  {
    // 多状态：切到「11月正当时」页签（真实页面 `new-arrivals` 的 `activeTab` 变量取值之一）
    name: 'season-tab',
    label: '11月正当时页签',
    render: () =>
      newArrivalsHeaderBlock.render(
        newArrivalsHeaderBlock.props.parse({
          title: '新品·时令',
          heroItems: [
            { id: 'na-h2', image: placeholderImage('生蚝', 300, 300), quote: 'TOP 鲜活人气榜第1名', title: '鲜活有机乳山净化生蚝 280g', price: '12.8', unit: '/份', originPrice: '16.90' },
          ],
          trialItems: [{ id: 'tr-2', image: placeholderImage('紫薯包', 200, 200), title: '紫薯萌包', originPrice: '10.9' }],
          activeTab: 'season',
          tabs: [
            { key: 'new', label: '新品推荐' },
            { key: 'season', label: '11月正当时' },
          ],
        }),
        demoBlockContext('new-arrivals-header-season-tab'),
      ),
  },
]
