import gcAsset0 from '../../../../content/assets/green-card/medal.png'
import gcAsset1 from '../../../../content/assets/green-card/avatar.png'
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
          tickers: [
            '叮**Y 5秒前购物返3元',
            '叮**I 5秒前购物返5元',
            '叮**乐 8秒前购物返2元',
          ],
          userName: '脆甜芒果探险家',
          expiryText: '2019.10.30到期 续费管理',
          savedAmount: '1470.89',
          shortcuts: [
            { id: 'price', label: '绿卡专享价', icon: 'Vip' },
            { id: 'free', label: '免费领菜', icon: 'Gift', badge: '待领' },
            {
              id: 'coupon',
              label: '绿卡专享券',
              icon: 'Coupon 1',
              badge: '可膨胀',
            },
            { id: 'life', label: '生活特权', icon: 'Coffee' },
            { id: 'day', label: '绿卡会员日', icon: 'Calendar' },
            { id: 'free-delivery', label: '免配送费', icon: 'Delivery' },
          ],
          medal: gcAsset0,
          avatar: gcAsset1,
          membership: 'member',
        }),
        demoBlockContext('green-card-header-default'),
      ),
  },
  {
    // 空态：没有滚动播报（`tickers` 允许为空数组）
    name: 'no-tickers',
    label: '无滚动播报（空态）',
    render: () =>
      greenCardHeaderBlock.render(
        greenCardHeaderBlock.props.parse({
          title: '绿卡会员',
          tickers: [],
          userName: '脆甜芒果探险家',
          expiryText: '2019.10.30到期 续费管理 >',
          savedAmount: '1470.89',
          shortcuts: [{ id: 'price', label: '绿卡专享价', icon: 'Vip' }],
        }),
        demoBlockContext('green-card-header-no-tickers'),
      ),
  },
  {
    // 空态：没有快捷入口（`shortcuts` 允许为空数组）
    name: 'no-shortcuts',
    label: '无快捷入口（空态）',
    render: () =>
      greenCardHeaderBlock.render(
        greenCardHeaderBlock.props.parse({
          title: '绿卡会员',
          tickers: ['叮**Y 5秒前购物返3元'],
          userName: '脆甜芒果探险家',
          expiryText: '2019.10.30到期 续费管理 >',
          savedAmount: '1470.89',
          shortcuts: [],
        }),
        demoBlockContext('green-card-header-no-shortcuts'),
      ),
  },
  {
    // 边界：只有一个快捷入口（真实数据 `green-card.header.shortcuts` 的第一项）
    name: 'single-shortcut',
    label: '单个快捷入口',
    render: () =>
      greenCardHeaderBlock.render(
        greenCardHeaderBlock.props.parse({
          title: '绿卡会员',
          tickers: ['叮**Y 5秒前购物返3元'],
          userName: '脆甜芒果探险家',
          expiryText: '2019.10.30到期 续费管理 >',
          savedAmount: '1470.89',
          shortcuts: [{ id: 'price', label: '绿卡专享价', icon: 'Vip' }],
        }),
        demoBlockContext('green-card-header-single-shortcut'),
      ),
  },
]
