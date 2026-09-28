import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { soulRecipeBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（单张菜谱卡片）',
    render: () =>
      soulRecipeBlock.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=600',
              coverText: '清甜润燥',
              hasVideo: true,
              ingredientImage: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=100',
              ingredientTag: '灵魂食材',
              quote: '秋冬喝一碗，暖胃又润燥',
              title: '白萝卜排骨养生汤',
              cookCount: 2380,
              duration: 45,
              difficulty: '简单',
              authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64',
              authorName: '美食品鉴官小叮',
            },
          ],
        },
        demoBlockContext('soul-recipe-demo'),
      ),
  },
]
