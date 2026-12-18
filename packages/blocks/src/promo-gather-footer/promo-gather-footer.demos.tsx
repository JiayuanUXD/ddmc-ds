import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { promoGatherFooterBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      promoGatherFooterBlock.render(
        promoGatherFooterBlock.props.parse({ count: 4, totalText: '¥39', buttonText: '去购物车' }),
        demoBlockContext('promo-gather-footer-default'),
      ),
  },
  {
    // 边界：没有凑单商品
    name: 'zero-count',
    label: '0 件',
    render: () =>
      promoGatherFooterBlock.render(
        promoGatherFooterBlock.props.parse({ count: 0, totalText: '¥0', buttonText: '去购物车' }),
        demoBlockContext('promo-gather-footer-zero-count'),
      ),
  },
  {
    // 异常：凑单件数很多
    name: 'many-count',
    label: '件数很多（异常）',
    render: () =>
      promoGatherFooterBlock.render(
        promoGatherFooterBlock.props.parse({ count: 128, totalText: '¥1288.50', buttonText: '去购物车' }),
        demoBlockContext('promo-gather-footer-many-count'),
      ),
  },
  {
    // 多状态：不传 totalText（可选），用契约默认的「¥39」
    name: 'no-total',
    label: '无合计文案（用默认）',
    render: () =>
      promoGatherFooterBlock.render(
        promoGatherFooterBlock.props.parse({ count: 4, buttonText: '去购物车' }),
        demoBlockContext('promo-gather-footer-no-total'),
      ),
  },
]
