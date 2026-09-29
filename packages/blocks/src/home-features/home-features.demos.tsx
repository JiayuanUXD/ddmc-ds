import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeFeaturesBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认叮咚特色',
    render: () =>
      homeFeaturesBlock.render(
        {
          activityText: '天天赢免单',
          tiles: [
            { label: '寻味中国', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100' },
            { label: '有机汇', image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=100' },
            { label: '澳洲直达', image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=100' },
            { label: '配料干净', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=100' },
            { label: '减脂', image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=100' },
          ],
        },
        demoBlockContext('home-features-demo'),
      ),
  },
]
