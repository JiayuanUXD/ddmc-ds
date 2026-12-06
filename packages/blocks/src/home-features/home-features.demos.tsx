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
            { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
            { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
            { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
            { label: '配料干净', image: placeholderImage('配料干净', 100, 100) },
            { label: '减脂', image: placeholderImage('减脂', 100, 100) },
          ],
        },
        demoBlockContext('home-features-demo'),
      ),
  },
  {
    // 边界：只有一个瓷片（真实数据 `home.features.tiles` 的第一项）
    name: 'single-tile',
    label: '单个瓷片',
    render: () =>
      homeFeaturesBlock.render(
        {
          activityText: '天天赢免单',
          tiles: [{ label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) }],
        },
        demoBlockContext('home-features-single-tile'),
      ),
  },
  {
    // 多状态：三个瓷片（真实数据的前三项）
    name: 'three-tiles',
    label: '三个瓷片',
    render: () =>
      homeFeaturesBlock.render(
        {
          activityText: '天天赢免单',
          tiles: [
            { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
            { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
            { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
          ],
        },
        demoBlockContext('home-features-three-tiles'),
      ),
  },
  {
    // 多状态：不传 activityText，用契约默认文案（经 props.parse 填充默认值）
    name: 'no-activity-text',
    label: '无活动文案（用默认）',
    render: () =>
      homeFeaturesBlock.render(
        homeFeaturesBlock.props.parse({
          tiles: [
            { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
            { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
            { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
            { label: '配料干净', image: placeholderImage('配料干净', 100, 100) },
            { label: '减脂', image: placeholderImage('减脂', 100, 100) },
          ],
        }),
        demoBlockContext('home-features-no-activity-text'),
      ),
  },
]
