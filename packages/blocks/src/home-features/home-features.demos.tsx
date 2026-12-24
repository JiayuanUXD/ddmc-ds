import type { Demo } from '@ddmc-ds/ui'
import { dingdongFeaturesDemos } from '@ddmc-ds/biz'
import { homeFeaturesDef } from './home-features.contract.js'

function FeaturePreview({ name }: { name: string }) {
  const demo = dingdongFeaturesDemos.find(item => item.name === name)!
  return <div data-ddmc-block={homeFeaturesDef.name} data-ddmc-block-id="home-features-demo" data-ddmc-version={homeFeaturesDef.version}>{demo.render()}</div>
}

export const demos: Demo[] = [
  { name: 'default', label: '单个特色瓷片', render: () => <FeaturePreview name="default" /> },
  { name: 'brand-title', label: '品牌标题', render: () => <FeaturePreview name="brand-title" /> },
  { name: 'activity', label: '活动入口', render: () => <FeaturePreview name="activity" /> },
]
