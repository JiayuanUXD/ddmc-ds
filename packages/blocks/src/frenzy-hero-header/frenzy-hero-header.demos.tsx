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
  {
    // 空态：没有疯抢商品（`flashItems` 允许为空数组）
    name: 'empty',
    label: '无疯抢商品（空态）',
    render: () =>
      frenzyHeroHeaderBlock.render(
        frenzyHeroHeaderBlock.props.parse({ title: '今日疯抢', subscribed: false, flashItems: [] }),
        demoBlockContext('frenzy-hero-header-empty'),
      ),
  },
  {
    // 多状态：已订阅（真实页面 `frenzy-landing` 的 `subscribed` 变量取 true）
    name: 'subscribed',
    label: '已订阅',
    render: () =>
      frenzyHeroHeaderBlock.render(
        frenzyHeroHeaderBlock.props.parse({
          title: '今日疯抢',
          subscribed: true,
          flashItems: [
            { id: 'fl-1', image: placeholderImage('蓝莓', 200, 200), title: '春果秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
          ],
        }),
        demoBlockContext('frenzy-hero-header-subscribed'),
      ),
  },
  {
    // 边界：只有一个疯抢商品（真实数据 `frenzy-landing.flashItems` 的第一项）
    name: 'single-flash',
    label: '单个疯抢商品',
    render: () =>
      frenzyHeroHeaderBlock.render(
        frenzyHeroHeaderBlock.props.parse({
          title: '今日疯抢',
          subscribed: false,
          flashItems: [
            { id: 'fl-1', image: placeholderImage('蓝莓', 200, 200), title: '春果秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
          ],
        }),
        demoBlockContext('frenzy-hero-header-single-flash'),
      ),
  },
]
