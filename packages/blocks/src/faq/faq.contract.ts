// 节点安全的定义数据（不含 render）。参考设计稿「常见问题」（Figma AJikPirZmrpaP59L6Gqhnn 25708:143133）。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const faqItemSchema = z.object({
  question: z.string().meta({ label: '问题文案' }),
  answer: z.string().meta({ label: '回答文案' }),
})

export const faqProps = z.object({
  totalCount: z.number().int().nonnegative().meta({ label: '问题总数' }),
  faq: faqItemSchema.meta({ label: '精选问答' }),
})

export const faqDef = blockDef({
  name: 'Faq',
  label: '常见问题',
  version: '1.0.0',
  status: 'draft',
  summary: '商详页常见问题卡片：标题栏展示问题总数与查看更多箭头，卡片内部展示黄底「问」与绿底「答」及解答内容',
  source: 'packages/blocks/src/faq',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143133' },
  props: faqProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点击常见问题整卡' }],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        totalCount: 6,
        faq: {
          question: '白萝卜如何储存保鲜？',
          answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
        },
      },
    },
    {
      // 真实页面只有一条问答（`product.faq`），不编造问答内容，这里只改问题总数
      name: 'many-count',
      label: '问题总数较多',
      props: {
        totalCount: 99,
        faq: {
          question: '白萝卜如何储存保鲜？',
          answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
        },
      },
    },
    {
      // 边界：只有一条问答
      name: 'single-count',
      label: '仅一条问答',
      props: {
        totalCount: 1,
        faq: {
          question: '白萝卜如何储存保鲜？',
          answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
        },
      },
    },
  ],
})
