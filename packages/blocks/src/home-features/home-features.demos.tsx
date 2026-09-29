import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
            { label: '寻味中国', image: placeholderImage('寻味中国', '#10B981', 100, 100) },
            { label: '有机汇', image: placeholderImage('有机汇', '#059669', 100, 100) },
            { label: '澳洲直达', image: placeholderImage('澳洲直达', '#3B82F6', 100, 100) },
            { label: '配料干净', image: placeholderImage('配料干净', '#F59E0B', 100, 100) },
            { label: '减脂', image: placeholderImage('减脂', '#EF4444', 100, 100) },
          ],
        },
        demoBlockContext('home-features-demo'),
      ),
  },
]
