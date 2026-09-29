import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { DingdongFeatures } from './DingdongFeatures.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（品质之爱磁贴）',
    render: () => (
      <div style={{ width: 375, padding: '12px 0', background: '#F5F5F5' }}>
        <DingdongFeatures
          activityText="天天赢免单"
          tiles={[
            { label: '有机蔬菜', image: placeholderImage('有机蔬菜', '#10B981', 120, 120) },
            { label: '黑猪鲜肉', image: placeholderImage('黑猪鲜肉', '#EF4444', 120, 120) },
            { label: '深海鱼虾', image: placeholderImage('深海鱼虾', '#3B82F6', 120, 120) },
            { label: '时令鲜果', image: placeholderImage('时令鲜果', '#F59E0B', 120, 120) },
          ]}
          onActivityPress={() => {}}
          onTilePress={() => {}}
        />
      </div>
    ),
  },
]
