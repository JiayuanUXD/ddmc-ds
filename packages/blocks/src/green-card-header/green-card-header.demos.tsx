import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { greenCardHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      greenCardHeaderBlock.render(
        greenCardHeaderBlock.props.parse({
          title: '绿卡会员',
          tickers: ['叮**Y 5秒前购物返3元', '叮**I 5秒前购物返5元'],
          userName: '脆甜芒果探险家',
          expiryText: '2019.10.30到期 续费管理 >',
          savedAmount: '1470.89',
          shortcuts: [
            { id: 'price', label: '绿卡专享价', icon: 'Vip' },
            { id: 'free', label: '免费领菜', icon: 'Gift', badge: '待领' },
            { id: 'coupon', label: '绿卡专享券', icon: 'Coupon 1', badge: '可膨胀' },
            { id: 'life', label: '生活特权', icon: 'Coffee' },
            { id: 'day', label: '绿卡会员日', icon: 'Calendar' },
          ],
        }),
        demoBlockContext('green-card-header-default'),
      ),
  },
]
