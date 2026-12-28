import { z } from 'zod'
import { blockDef } from '../define.js'

const goods = z
  .array(
    z.object({
      id: z.string().meta({ label: '商品编号' }),
      title: z.string().meta({ label: '商品名称' }),
      image: z.string().meta({ label: '商品图片' }),
    }),
  )
  .optional()
export const greenCardTabBarProps = z.object({
  paymentOpen: z.boolean().optional().meta({ label: '展开支付面板' }),
  products: goods.meta({ label: '专享商品' }),
  extras: goods.meta({ label: '更多商品' }),
  trials: goods.meta({ label: '尝鲜商品' }),
  membership: z.enum(['guest', 'member', 'expired']).optional().meta({ label: '会员状态' }),
  activeTab: z.enum(['home', 'day', 'price', 'bill', 'mine']).default('home').meta({ label: '当前激活页签' }),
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
  events: [
    { name: 'dismissPayment', label: '收起支付面板' },
    { name: 'enroll', label: '点击签约并支付' },
    {
      name: 'tabChange',
      label: '切换底部导航',
      payload: z.object({ tab: z.enum(['home', 'day', 'price', 'bill', 'mine']) }),
    },
  ],
  variants: [
    { name: 'default', label: '默认（绿卡首页）', props: { activeTab: 'home' } },
    {
      // 多状态：绿卡价页签（`activeTab` 枚举取值之一）
      name: 'price',
      label: '绿卡价页签',
      props: { activeTab: 'price' },
    },
    {
      // 多状态：账单页签
      name: 'bill',
      label: '账单页签',
      props: { activeTab: 'bill' },
    },
    {
      // 多状态：我的页签
      name: 'mine',
      label: '我的页签',
      props: { activeTab: 'mine' },
    },
  ],
})
