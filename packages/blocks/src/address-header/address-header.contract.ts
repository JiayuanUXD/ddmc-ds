import { z } from 'zod'
import { blockDef } from '../define.js'

export const addressHeaderProps = z.object({
  title: z.string().default('选择收货地址').meta({ label: '页面标题' }),
  addText: z.string().default('新增地址').meta({ label: '右侧操作文案' }),
  city: z.string().default('上海市').meta({ label: '当前城市' }),
  searchPlaceholder: z.string().default('输入您的收货地址').meta({ label: '地址搜索占位文案' }),
})

export const addressHeaderDef = blockDef({
  name: 'AddressHeader',
  label: '地址选择头部',
  version: '1.0.0',
  status: 'draft',
  summary: '选择收货地址顶部导航（返回/标题/新增地址）与城市选择加地址搜索栏',
  source: 'packages/blocks/src/address-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:55933' },
  props: addressHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'addPress', label: '点击新增地址' },
    { name: 'cityPress', label: '点击城市切换' },
    { name: 'searchPress', label: '点击地址搜索栏' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（上海市）',
      props: { title: '选择收货地址', addText: '新增地址', city: '上海市', searchPlaceholder: '输入您的收货地址' },
    },
  ],
})

export default addressHeaderDef
