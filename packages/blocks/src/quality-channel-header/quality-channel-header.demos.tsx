import type { Demo } from '@ddmc-ds/ui'
import broccoli from '../../../../content/assets/quality-love/broccoli.png'
import { QualityChannelTab } from './index.js'
import { qualityChannelHeaderDef } from './quality-channel-header.contract.js'

const topic = { id: 'organic', label: '有机汇', image: broccoli }

function TabPreview({ active, collapsed }: { active: boolean; collapsed: boolean }) {
  return (
    <div data-ddmc-block={qualityChannelHeaderDef.name} data-ddmc-block-id="quality-channel-header-demo" data-ddmc-version={qualityChannelHeaderDef.version} data-theme="light" data-channel-background={collapsed && !active ? true : undefined} className={`quality-tab-preview mx-auto flex w-fit items-center justify-center p-9${collapsed && active ? ' bg-page' : ''}`}>
      <QualityChannelTab topic={topic} active={active} collapsed={collapsed} />
    </div>
  )
}

export const demos: Demo[] = [
  { name: 'default', label: '首屏 · 选中', render: () => <TabPreview active collapsed={false} /> },
  { name: 'unselected', label: '首屏 · 未选中', render: () => <TabPreview active={false} collapsed={false} /> },
  { name: 'collapsed', label: '上滑后 · 选中', render: () => <TabPreview active collapsed /> },
  { name: 'collapsed-unselected', label: '上滑后 · 未选中', render: () => <TabPreview active={false} collapsed /> },
]
