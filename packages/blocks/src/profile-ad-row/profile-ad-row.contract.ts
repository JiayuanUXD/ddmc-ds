import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9 新建：「我的」页的广告位（设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）——5 个活动入口（素材图 + 文字）
// 加下面的两段式导航点（左半选中、右半未选中，固定装饰，不可切换）。
export const adRowItemSchema = z.object({
  key: z.string().meta({ label: '广告项标识' }),
  label: z.string().meta({ label: '广告文案' }),
  image: z.string().meta({ label: '广告图标图片', description: '页面里用 $asset' }),
})

export const profileAdRowProps = z.object({
  items: z.array(adRowItemSchema).meta({ label: '广告项列表' }),
})

export const profileAdRowDef = blockDef({
  name: 'ProfileAdRow',
  label: '广告位',
  version: '1.0.0',
  status: 'draft',
  summary: '「我的」页广告位：一行 5 个活动入口（素材图 + 文字，如叮咚鱼塘、福利中心、免费领绿卡），下方两段式导航点',
  source: 'packages/blocks/src/profile-ad-row',
  props: profileAdRowProps,
  slots: ['content'],
  events: [
    {
      name: 'itemPress',
      label: '点击广告项',
      payload: z.object({
        key: z.string().meta({ label: '广告项标识' }),
        label: z.string().meta({ label: '广告文案' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '5 个活动入口（「我的」页）',
      props: {
        items: [
          { key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) },
          { key: 'welfare', label: '福利中心', image: placeholderImage('福利', 40, 40) },
          { key: 'greencard', label: '免费领绿卡', image: placeholderImage('绿卡', 40, 40) },
          { key: 'invite', label: '邀友领红包', image: placeholderImage('邀友', 40, 40) },
          { key: 'orchard', label: '叮咚果园', image: placeholderImage('果园', 40, 40) },
        ],
      },
    },
    {
      // 空态：没有活动入口（`items` 允许为空数组）
      name: 'empty',
      label: '空活动入口（空态）',
      props: { items: [] },
    },
    {
      // 边界：只有一个入口（真实数据 `profile.adRow.items` 的第一项）
      name: 'single-item',
      label: '单个入口',
      props: { items: [{ key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) }] },
    },
    {
      // 多状态：三个入口（真实数据的前三项）
      name: 'three-items',
      label: '三个入口',
      props: {
        items: [
          { key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) },
          { key: 'welfare', label: '福利中心', image: placeholderImage('福利', 40, 40) },
          { key: 'greencard', label: '免费领绿卡', image: placeholderImage('绿卡', 40, 40) },
        ],
      },
    },
  ],
})

export default profileAdRowDef
