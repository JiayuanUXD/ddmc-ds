import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { DingdongFeatures } from './DingdongFeatures.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（品质之爱磁贴）',
    render: () => (
      // 衬底取页面底（原来写死 #F5F5F5，夜间是一块浅色底；组件暗黑模式 D4）
      <div style={{ width: vars.layout.screen.width, padding: '12px 0', background: vars.color.bg.page }}>
        <DingdongFeatures
          activityText="天天赢免单"
          tiles={[
            { label: '有机蔬菜', image: placeholderImage('有机蔬菜', 120, 120) },
            { label: '黑猪鲜肉', image: placeholderImage('黑猪鲜肉', 120, 120) },
            { label: '深海鱼虾', image: placeholderImage('深海鱼虾', 120, 120) },
            { label: '时令鲜果', image: placeholderImage('时令鲜果', 120, 120) },
          ]}
          onActivityPress={() => {}}
          onSelect={() => {}}
        />
      </div>
    ),
  },
]
