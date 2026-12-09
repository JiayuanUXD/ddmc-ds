import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9：「我的」页的服务栏（设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）重做——每行 5 项、两行，图标用 Figma 导出素材图，
// 不再用通用图标（复验收 §3 C3、P3-R19）；没有「常用工具」标题。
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
      label: '两行 10 项（「我的」页）',
      props: { items: NAMES.map(([id, label]) => ({ id, label, image: placeholderImage(label.slice(0, 2), 24, 24) })) },
    },
    {
      // 空态：没有服务入口（`items` 允许为空数组）
      name: 'empty',
      label: '空服务宫格（空态）',
      props: { items: [] },
    },
    {
      // 边界：只有一个入口（真实数据 `profile.serviceGrid.items` 的第一项）
      name: 'single-item',
      label: '单个入口',
      props: { items: [{ id: 'favorites', label: '商品收藏', image: placeholderImage('商品', 24, 24) }] },
    },
    {
      // 多状态：三个入口（真实数据的前三项）
      name: 'few-items',
      label: '三个入口',
      props: {
        items: [
          { id: 'favorites', label: '商品收藏', image: placeholderImage('商品', 24, 24) },
          { id: 'recipes', label: '菜谱', image: placeholderImage('菜谱', 24, 24) },
          { id: 'address', label: '收货地址', image: placeholderImage('收货', 24, 24) },
        ],
      },
    },
  ],
})

export default profileServiceGridDef
