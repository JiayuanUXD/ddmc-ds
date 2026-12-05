import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeTodayFrenzyBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认今日疯抢',
    render: () =>
      homeTodayFrenzyBlock.render(
        {
          session: '14点场',
          countdownHours: 4,
          countdownMinutes: 45,
          countdownSeconds: 26,
          subtitle: '金秋甜柚 低至¥2.8/个',
          flipCount: 3,
          products: [
            { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
            { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
            { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
          ],
        },
        demoBlockContext('home-today-frenzy-demo'),
      ),
  },
  {
    // 边界：只有一个商品（真实数据 `home.todayFrenzy.products` 的第一项）
    name: 'single-product',
    label: '单个商品',
    render: () =>
      homeTodayFrenzyBlock.render(
        {
          session: '14点场',
          countdownHours: 4,
          countdownMinutes: 45,
          countdownSeconds: 26,
          subtitle: '金秋甜柚 低至¥2.8/个',
          flipCount: 3,
          products: [{ image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' }],
        },
        demoBlockContext('home-today-frenzy-single-product'),
      ),
  },
  {
    // 多状态：倒计时接近结束（时、分都是 0）
    name: 'last-minute',
    label: '倒计时接近结束',
    render: () =>
      homeTodayFrenzyBlock.render(
        {
          session: '14点场',
          countdownHours: 0,
          countdownMinutes: 0,
          countdownSeconds: 30,
          subtitle: '金秋甜柚 低至¥2.8/个',
          flipCount: 3,
          products: [
            { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
            { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
            { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
          ],
        },
        demoBlockContext('home-today-frenzy-last-minute'),
      ),
  },
  {
    // 多状态：不传 subtitle，用契约默认文案（经 props.parse 填充默认值）
    name: 'no-subtitle',
    label: '无副标题（用默认文案）',
    render: () =>
      homeTodayFrenzyBlock.render(
        homeTodayFrenzyBlock.props.parse({
          session: '14点场',
          countdownHours: 4,
          countdownMinutes: 45,
          countdownSeconds: 26,
          flipCount: 3,
          products: [
            { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
            { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
            { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
          ],
        }),
        demoBlockContext('home-today-frenzy-no-subtitle'),
      ),
  },
]
