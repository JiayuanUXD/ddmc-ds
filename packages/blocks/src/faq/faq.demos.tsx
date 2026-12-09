import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { faqBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      faqBlock.render(
        {
          totalCount: 6,
          faq: {
            question: '白萝卜如何储存保鲜？',
            answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
          },
        },
        demoBlockContext('faq-demo'),
      ),
  },
  {
    // 真实页面只有一条问答（`product.faq`），不编造问答内容，这里只改问题总数
    name: 'many-count',
    label: '问题总数较多',
    render: () =>
      faqBlock.render(
        {
          totalCount: 99,
          faq: {
            question: '白萝卜如何储存保鲜？',
            answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
          },
        },
        demoBlockContext('faq-many-count'),
      ),
  },
  {
    // 边界：只有一条问答
    name: 'single-count',
    label: '仅一条问答',
    render: () =>
      faqBlock.render(
        {
          totalCount: 1,
          faq: {
            question: '白萝卜如何储存保鲜？',
            answer: '建议带泥存放于阴凉通风处，或去除叶子后用保鲜膜包裹严实，放入冰箱冷藏保存，保质期约为7-10天。',
          },
        },
        demoBlockContext('faq-single-count'),
      ),
  },
]
