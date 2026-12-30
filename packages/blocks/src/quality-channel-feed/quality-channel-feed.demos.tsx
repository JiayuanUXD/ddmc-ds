import type { ReactNode } from 'react'
import type { Demo } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import banner from '../../../../content/assets/quality-love/banner.jpg'
import { QualityBrowseDepth, QualityCategoryTab, QualityChannelBanner } from './index.js'
import { qualityChannelFeedDef, sampleCategory, sampleUnselectedCategory } from './quality-channel-feed.contract.js'

function FeedPreview({ children, channelBackground }: { children: ReactNode; channelBackground?: true }) {
  return <div data-ddmc-block={qualityChannelFeedDef.name} data-ddmc-block-id="quality-channel-feed-demo" data-ddmc-version={qualityChannelFeedDef.version} data-theme="light" data-channel-background={channelBackground} className="quality-feed-preview mx-auto flex w-fit items-center justify-center p-9">{children}</div>
}

export const demos: Demo[] = [
  { name: 'default', label: '二级分类 · 选中', render: () => <FeedPreview channelBackground><QualityCategoryTab label={sampleCategory.label} active /></FeedPreview> },
  { name: 'unselected', label: '二级分类 · 未选中', render: () => <FeedPreview channelBackground><QualityCategoryTab label={sampleUnselectedCategory.label} active={false} /></FeedPreview> },
  { name: 'banner', label: '活动 Banner', render: () => (
    <FeedPreview>
      <div style={{ width: `calc(${vars.qualityProductCard.referenceNarrowWidth} + ${vars.space['3']})` }}>
        <QualityChannelBanner image={banner} label="寻味中国里有哪些商品？" />
      </div>
    </FeedPreview>
  ) },
  { name: 'depth', label: '浏览深度浮球', render: () => <FeedPreview><QualityBrowseDepth current={2} total={4} /></FeedPreview> },
]
