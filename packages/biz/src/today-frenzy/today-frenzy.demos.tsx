import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { TodayFrenzy } from './TodayFrenzy.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（含倒计时与商品泳道）',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '12px 0', background: vars.color.bg.page }}>
        <TodayFrenzy
          session="14点场"
          countdownHours={4}
          countdownMinutes={45}
          countdownSeconds={26}
          subtitle="金秋甜柚 低至¥2.8/个"
          products={[
            {
              image: placeholderImage('菠菜卷', 200, 200),
              price: '5.8',
              originalPrice: '26.9',
              tagType: 'frenzy',
            },
            {
              image: placeholderImage('沙拉', 200, 200),
              price: '16.55',
              tagType: 'promo-text',
              tagText: '尝鲜价¥16.55',
            },
            {
              image: placeholderImage('三明治', 200, 200),
              price: '99.9',
              tagType: 'subsidy-text',
              tagText: '补贴价¥99.9',
            },
          ]}
          onMorePress={() => {}}
          onFlipPress={() => {}}
          onSelect={() => {}}
        />
      </div>
    ),
  },
]
