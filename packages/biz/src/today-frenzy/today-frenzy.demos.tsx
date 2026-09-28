import type { Demo } from '@ddmc-ds/ui'
import { TodayFrenzy } from './TodayFrenzy.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（含倒计时与商品泳道）',
    render: () => (
      <div style={{ width: 375, padding: '12px 0', background: '#F5F5F5' }}>
        <TodayFrenzy
          session="14点场"
          countdownHours={4}
          countdownMinutes={45}
          countdownSeconds={26}
          subtitle="金秋甜柚 低至¥2.8/个"
          products={[
            {
              image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200',
              price: '5.8',
              originalPrice: '26.9',
              tagType: 'frenzy',
            },
            {
              image: 'https://images.unsplash.com/photo-1557800636-894a64c1696f?w=200',
              price: '16.55',
              tagType: 'promo-text',
              tagText: '尝鲜价¥16.55',
            },
            {
              image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=200',
              price: '99.9',
              tagType: 'subsidy-text',
              tagText: '补贴价¥99.9',
            },
          ]}
          onMoreClick={() => {}}
          onFlipClick={() => {}}
          onProductPress={() => {}}
        />
      </div>
    ),
  },
]
