import type { Demo } from '../contract/index.js'
import { ProductImageTag } from './ProductImageTag.js'

export const demos: Demo[] = [
  {
    name: 'overview',
    label: '6 种色调总览',
    render: () => (
      <div className="flex flex-wrap items-center gap-6">
        <ProductImageTag tone="pink">限时抢</ProductImageTag>
        <ProductImageTag tone="orange">买过</ProductImageTag>
        <ProductImageTag tone="yellow">领奖励</ProductImageTag>
        <ProductImageTag tone="green">自营</ProductImageTag>
        <ProductImageTag tone="red">预售中</ProductImageTag>
        <ProductImageTag tone="gray">已售罄</ProductImageTag>
      </div>
    ),
  },
  // 与契约的 6 个变体一一同名，供目录测试与截图基准逐变体覆盖（同 tag.demos.tsx 的先例）。
  { name: 'pink', label: '粉红底（促销/抢购/紧迫）', render: () => <ProductImageTag tone="pink">限时抢</ProductImageTag> },
  { name: 'orange', label: '橙色底（特色/买过）', render: () => <ProductImageTag tone="orange">买过</ProductImageTag> },
  { name: 'yellow', label: '黄色底（活动/奖励）', render: () => <ProductImageTag tone="yellow">领奖励</ProductImageTag> },
  { name: 'green', label: '绿色底（自营/新鲜）', render: () => <ProductImageTag tone="green">自营</ProductImageTag> },
  { name: 'red', label: '白底红字（次要状态标注）', render: () => <ProductImageTag tone="red">预售中</ProductImageTag> },
  { name: 'gray', label: '白底灰字（中性状态：下架/售罄）', render: () => <ProductImageTag tone="gray">已售罄</ProductImageTag> },
]
