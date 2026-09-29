// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/定位栏/index.tsx` 与 `src/blocks/搜索栏区/index.tsx`。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const homeHeaderProps = z.object({
  address: z.string().meta({ label: '收货地址' }),
  site: z.string().meta({ label: '站点名称' }),
  hotword: z.string().optional().default('有机鸡蛋').meta({ label: '搜索推荐词' }),
  showAi: z.boolean().optional().default(true).meta({ label: '是否显示AI入口' }),
})

export const homeHeaderDef = blockDef({
  name: 'HomeHeader',
  label: '首页顶部定位与搜索',
  version: '1.0.0',
  status: 'stable',
  summary: '首页顶部区域：包含地址站点选择、福利中心、消息中心，以及搜索热词输入框与扫码、AI助手快捷入口',
  source: 'packages/blocks/src/home-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeHeaderProps,
  slots: ['content'],
  events: [
    { name: 'addressPress', label: '点击地址', payload: z.object({}) },
    { name: 'messagePress', label: '点击消息', payload: z.object({}) },
    { name: 'search', label: '搜索热词', payload: z.object({ keyword: z.string() }) },
    { name: 'scan', label: '点击扫码', payload: z.object({}) },
    { name: 'aiPress', label: '点击AI入口', payload: z.object({}) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认首页头部',
      props: {
        address: '张建创业工坊',
        site: '唐镇站',
        hotword: '有机鸡蛋',
        showAi: true,
      },
    },
  ],
})
