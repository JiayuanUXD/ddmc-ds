import type { ReactNode } from 'react'
import type { Demo } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import image from '../../../../content/assets/home/tab-img-2.jpg'
import { DingdongFeatureActivity, DingdongFeatureTile, DingdongFeatureTitle } from './DingdongFeatures.js'
import { dingdongFeaturesMeta } from './dingdong-features.meta.js'

function FeaturePreview({ children }: { children: ReactNode }) {
  return <div {...componentMarkers(dingdongFeaturesMeta)} className="mx-auto flex w-fit items-center justify-center bg-page p-9">{children}</div>
}

export const demos: Demo[] = [
  { name: 'default', label: '单个特色瓷片', render: () => <FeaturePreview><DingdongFeatureTile tile={{ label: '有机汇', image }} /></FeaturePreview> },
  { name: 'brand-title', label: '品牌标题', render: () => <FeaturePreview><DingdongFeatureTitle /></FeaturePreview> },
  { name: 'activity', label: '活动入口', render: () => <FeaturePreview><DingdongFeatureActivity activityText="天天赢免单" /></FeaturePreview> },
]
