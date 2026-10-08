import { z } from 'zod'
import { blockDef } from '../define.js'

// 接手 T9：按 ddds src/dev/pages/我的.tsx 服务栏（:470-488）重做——每行 5 项、两行，图标用 ddds 的 Figma 导出素材图
// （:41-50 导入，:150-164 的 svcRows），不再用通用图标（复验收 §3 C3、P3-R19）；ddds 没有「常用工具」标题。
export const serviceGridItemSchema = z.object({
  id: z.string().meta({ label: '服务项 ID' }),
  label: z.string().meta({ label: '服务名称' }),
  image: z.string().meta({ label: '服务图标图片', description: '页面里用 $asset' }),
})

export const profileServiceGridProps = z.object({
  items: z.array(serviceGridItemSchema).meta({ label: '服务入口列表', description: '每行 5 项' }),
})

const NAMES: [string, string][] = [
  ['favorites', '商品收藏'],
  ['recipes', '菜谱'],
  ['address', '收货地址'],
  ['service', '客服与帮助'],
  ['invoice', '开具发票'],
  ['feedback', '意见反馈'],
  ['enterprise', '企业采购'],
  ['wechat', '微信公众号'],
  ['recruit', '人才招募'],
  ['scan', '扫一扫'],
]

export const profileServiceGridDef = blockDef({
  name: 'ProfileServiceGrid',
  label: '服务栏',
  version: '2.0.0',
  status: 'draft',
  summary: '「我的」页服务栏：每行 5 个服务入口（素材图 + 文字），如商品收藏、收货地址、客服与帮助、开具发票、扫一扫',
  source: 'packages/blocks/src/profile-service-grid',
  props: profileServiceGridProps,
  slots: ['content'],
  events: [
    {
      name: 'itemPress',
      label: '点击服务项',
      payload: z.object({
        id: z.string().meta({ label: '服务项 ID' }),
        label: z.string().meta({ label: '服务名称' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '两行 10 项（ddds 我的.tsx）',
      // 图片写真实页面所用素材的路径（content/assets 下，页面里用 $asset 引用），理由见 profile-order-belt.contract.ts 的 ITEMS 注释
      props: { items: NAMES.map(([id, label]) => ({ id, label, image: `profile/service/${label}.svg` })) },
    },
  ],
})

export default profileServiceGridDef
