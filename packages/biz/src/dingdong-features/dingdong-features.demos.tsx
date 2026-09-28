import type { Demo } from '@ddmc-ds/ui'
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
            { label: '有机蔬菜', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=120' },
            { label: '黑猪鲜肉', image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=120' },
            { label: '深海鱼虾', image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=120' },
            { label: '时令鲜果', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=120' },
          ]}
          onActivityPress={() => {}}
          onTilePress={() => {}}
        />
      </div>
    ),
  },
]
