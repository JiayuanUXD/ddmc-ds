// 节点安全的定义数据（不含 render）。参考设计稿「促销栏」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142974）。
import { z } from 'zod'
import { blockDef } from '../define.js'

const badgeStyleSchema = z.enum(['discount', 'surge', 'top']).meta({
  label: '标签样式',
  description: 'discount=满折活动标签（红底白字）；surge=膨胀标签（金色渐变，文案需自带"膨胀"前缀，如"膨胀 最高至8元"）；top=榜单标签（金色渐变，通常文案为"TOP"）',
})

const rowBadgeSchema = z.object({
  label: z.string().meta({ label: '标签文字' }),
  style: badgeStyleSchema,
})

const couponSchema = z.object({
  label: z.string().meta({ label: '券文字' }),
  style: z.enum(['gold', 'red']).default('red').meta({ label: '券样式' }),
})

const rowSchema = z.object({
  title: z.string().meta({ label: '行标题', description: '如"活动""领券""榜单"' }),
  badge: rowBadgeSchema.optional().meta({ label: '行标签' }),
  text: z.string().optional().meta({ label: '行文案' }),
  coupons: z.array(couponSchema).default([]).meta({ label: '券列表' }),
})

export const promoBarProps = z.object({
  rows: z.array(rowSchema).meta({ label: '促销行', description: '每行：标题 + 标签/文案/券' }),
})

export const promoBarDef = blockDef({
  name: 'PromoBar',
  label: '促销栏',
  version: '1.0.0',
  status: 'draft',
  summary: '商详首屏的促销信息卡：活动、领券、榜单等多行促销信息，整卡可点击查看详情',
  source: 'packages/blocks/src/promo-bar',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:142974' },
  props: promoBarProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点击整行' }],
  variants: [
    {
      name: 'default',
      label: '默认（活动 + 领券 + 榜单）',
      props: {
        rows: [
          { title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] },
          {
            title: '领券',
            badge: { label: '膨胀 最高至8元', style: 'surge' },
            coupons: [
              { label: '满55减4', style: 'gold' },
              { label: '满30减2', style: 'red' },
            ],
          },
          { title: '榜单', badge: { label: 'TOP', style: 'top' }, text: '水果人气榜第2名', coupons: [] },
        ],
      },
    },
    {
      // 空态不补变体：`rows` 为空数组时楼层不渲染任何内容（见 index.tsx），没有可截图的画面
      // 边界：只有一条活动行（真实数据 `promo.rows` 的第一行）
      name: 'single-activity',
      label: '单条活动',
      props: { rows: [{ title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] }] },
    },
    {
      // 多状态：只有领券行、带两张券（真实数据 `promo.rows` 的第二行）
      name: 'coupons-only',
      label: '仅领券行（带两张券）',
      props: {
        rows: [
          {
            title: '领券',
            badge: { label: '膨胀 最高至8元', style: 'surge' },
            coupons: [
              { label: '满55减4', style: 'gold' },
              { label: '满30减2', style: 'red' },
            ],
          },
        ],
      },
    },
  ],
})
