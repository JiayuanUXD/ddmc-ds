import { z } from 'zod'
import { blockDef } from '../define.js'

export const greenCardTabBarProps = z.object({
  activeTab: z.enum(['home', 'price', 'bill', 'mine']).default('home').meta({ label: '当前激活页签' }),
})

export const greenCardTabBarDef = blockDef({
  name: 'GreenCardTabBar',
  label: '绿卡会员底部导航',
  version: '1.0.0',
  status: 'draft',
  summary: '绿卡会员频道底部四栏导航（绿卡首页 / 专享价 / 省钱账单 / 我的绿卡）',
  source: 'packages/blocks/src/green-card-tab-bar',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:43007' },
  props: greenCardTabBarProps,
  slots: ['footer'],
  events: [{ name: 'tabChange', label: '切换底部导航', payload: z.object({ tab: z.enum(['home', 'price', 'bill', 'mine']) }) }],
  variants: [{ name: 'default', label: '默认（绿卡首页）', props: { activeTab: 'home' } }],
})
