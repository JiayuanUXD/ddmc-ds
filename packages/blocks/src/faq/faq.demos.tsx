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
]
