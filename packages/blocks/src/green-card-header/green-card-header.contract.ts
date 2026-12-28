import { z } from 'zod'
import { blockDef } from '../define.js'

const shortcutSchema = z.object({
  id: z.string().meta({ label: '权益 ID' }),
  label: z.string().meta({ label: '权益名' }),
  icon: z.enum(['Vip', 'Gift', 'Coupon 1', 'Coffee', 'Calendar', 'Delivery']).meta({ label: '图标名' }),
  badge: z.string().optional().meta({ label: '红底角标（如 待领 / 可膨胀）' }),
})

export const greenCardHeaderProps = z.object({
  membership: z.enum(['guest', 'member', 'expired']).optional().meta({ label: '会员状态' }),
  title: z.string().default('绿卡会员').meta({ label: '页面标题' }),
  medal: z.string().optional().meta({ label: '会员徽章' }),
  avatar: z.string().optional().meta({ label: '返现头像' }),
  tickers: z.array(z.string()).default([]).meta({ label: '顶部返现滚动提示条' }),
  userName: z.string().meta({ label: '会员昵称' }),
  expiryText: z.string().meta({ label: '到期文案' }),
  savedAmount: z.string().meta({ label: '累计已省金额' }),
  renewText: z.string().default('立即续费').meta({ label: '续费按钮文案' }),
  shortcuts: z.array(shortcutSchema).meta({ label: '核心权益快捷入口' }),
})

export const greenCardHeaderDef = blockDef({
  name: 'GreenCardHeader',
  label: '绿卡会员页头',
  version: '1.0.0',
  status: 'draft',
  summary: '绿卡会员频道顶部深绿尊享卡、返现动态条与五大权益快捷入口，内置状态栏安全区',
  source: 'packages/blocks/src/green-card-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:43007' },
  props: greenCardHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'renewPress', label: '点击立即续费' },
    { name: 'shortcutPress', label: '点击权益入口', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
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
      },
    },
    {
      // 空态：没有滚动播报（`tickers` 允许为空数组）
      name: 'no-tickers',
      label: '无滚动播报（空态）',
      props: { title: '绿卡会员', tickers: [], userName: '脆甜芒果探险家', expiryText: '2019.10.30到期 续费管理 >', savedAmount: '1470.89', shortcuts: [{ id: 'price', label: '绿卡专享价', icon: 'Vip' }] },
    },
    {
      // 空态：没有快捷入口（`shortcuts` 允许为空数组）
      name: 'no-shortcuts',
      label: '无快捷入口（空态）',
      props: { title: '绿卡会员', tickers: ['叮**Y 5秒前购物返3元'], userName: '脆甜芒果探险家', expiryText: '2019.10.30到期 续费管理 >', savedAmount: '1470.89', shortcuts: [] },
    },
    {
      // 边界：只有一个快捷入口（真实数据 `green-card.header.shortcuts` 的第一项）
      name: 'single-shortcut',
      label: '单个快捷入口',
      props: { title: '绿卡会员', tickers: ['叮**Y 5秒前购物返3元'], userName: '脆甜芒果探险家', expiryText: '2019.10.30到期 续费管理 >', savedAmount: '1470.89', shortcuts: [{ id: 'price', label: '绿卡专享价', icon: 'Vip' }] },
    },
  ],
})
