import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const SIZES = ['large', 'medium', 'small'] as const
const STATES = ['default', 'out-of-stock', 'disabled'] as const

export const cartButtonContract = defineContract({
  name: 'CartButton',
  label: '购物车按钮',
  layer: 'ui',
  version: '1.0.0',
  status: 'draft',
  summary: '商品卡片右下角的加购入口，首次加购场景专用',
  source: 'packages/ui/src/cart-button',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '4553:38967' },
  props: z.object({
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description:
        'Figma variant「尺寸」的英文命名（对应 Figma 的 26px/22px/18px 三档，用抽象尺寸名而不是 px 字面量，与 Button 的 size 命名约定一致）：large=大尺寸商品卡片（默认），medium=中尺寸商品卡片，small=小尺寸/紧凑列表',
    }),
    state: z.enum(STATES).optional().meta({
      label: '按钮状态',
      description:
        'Figma variant「按钮状态」：default=默认可购买（绿色实心，默认）、out-of-stock=缺货加购（白底灰描边，点击订阅到货提醒而非直接加购）、disabled=不可选中（灰色，禁用且不触发 onPress）',
    }),
    badge: z.number().optional().meta({
      label: '购物车数量角标',
      description: '该商品在购物车中的数量；0 或不传都不显示，大于 99 显示 "99+"；加购后由调用方 +1',
    }),
    night: z.boolean().optional().meta({
      label: '黑夜模式',
      description:
        'Figma「购物车」按钮 property2="黑夜" 变体：深色场景下叠加一层半透明白色（对应组件值 cart-button.night-overlay）以提升图标可见度；默认 false',
    }),
    'aria-label': z.string().optional().meta({
      label: '无障碍名称',
      description:
        '图标按钮没有可读文字，默认按 state 给出中文名（default/disabled="加入购物车"，out-of-stock="到货提醒"）；ddds 规则里不同状态语义不同（到货提醒 ≠ 加购），可传入覆盖',
    }),
  }),
  callbacks: [
    {
      name: 'onPress',
      label: '点击回调',
      description:
        '点击或键盘（Enter/Space）触发；default 态是加入购物车，out-of-stock 态是订阅到货提醒，两者都会触发这个回调，具体动作由调用方根据 state 决定；disabled 态不触发',
    },
  ],
  variants: [
    { name: 'default', label: '默认·大（26px，绿色）', props: { size: 'large', state: 'default' } },
    { name: 'default-medium', label: '默认·中（22px）', props: { size: 'medium', state: 'default' } },
    { name: 'default-small', label: '默认·小（18px）', props: { size: 'small', state: 'default' } },
    { name: 'with-badge', label: '默认·带购物车数量角标', props: { size: 'large', state: 'default', badge: 3 } },
    { name: 'badge-overflow', label: '默认·角标超过 99', props: { size: 'large', state: 'default', badge: 150 } },
    { name: 'out-of-stock', label: '缺货加购（订阅到货提醒）', props: { size: 'large', state: 'out-of-stock' } },
    { name: 'disabled', label: '不可选中', props: { size: 'large', state: 'disabled' } },
    { name: 'night', label: '黑夜模式（深色场景）', props: { size: 'large', state: 'default', night: true } },
  ],
  states: [
    { name: 'default', label: '默认' },
    { name: 'out-of-stock', label: '缺货加购' },
    { name: 'disabled', label: '不可选中' },
  ],
})
