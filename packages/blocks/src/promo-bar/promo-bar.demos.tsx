import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { promoBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（活动 + 领券 + 榜单）',
    render: () =>
      promoBarBlock.render(
        {
          rows: [
            { title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] },
            {
              title: '领券',
              badge: { label: '膨胀 最高至8元', style: 'surge' },
              coupons: [
                { label: '满55减4', style: 'gold' },
                { label: '满30减2', style: 'red' },
              ],
            },
            { title: '榜单', badge: { label: 'TOP', style: 'top' }, text: '水果人气榜第2名', coupons: [] },
          ],
        },
        demoBlockContext('promo-bar-demo'),
      ),
  },
  {
    // 空态不补示例：`rows` 为空数组时楼层不渲染任何内容（见 index.tsx），没有可截图的画面
    // 边界：只有一条活动行（真实数据 `promo.rows` 的第一行）
    name: 'single-activity',
    label: '单条活动',
    render: () =>
      promoBarBlock.render(
        {
          rows: [{ title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] }],
        },
        demoBlockContext('promo-bar-single-activity'),
      ),
  },
  {
    // 多状态：只有领券行、带两张券（真实数据 `promo.rows` 的第二行）
    name: 'coupons-only',
    label: '仅领券行（带两张券）',
    render: () =>
      promoBarBlock.render(
        {
          rows: [
            {
              title: '领券',
              badge: { label: '膨胀 最高至8元', style: 'surge' },
              coupons: [
                { label: '满55减4', style: 'gold' },
                { label: '满30减2', style: 'red' },
              ],
            },
          ],
        },
        demoBlockContext('promo-bar-coupons-only'),
      ),
  },
]
