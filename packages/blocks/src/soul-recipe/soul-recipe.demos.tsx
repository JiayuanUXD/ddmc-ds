import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
              cover: placeholderImage('菜谱封面', '#F5F5F5', 600, 400),
              coverText: '清甜润燥',
              hasVideo: true,
              ingredientImage: placeholderImage('灵魂食材', '#FFF7ED', 100, 100),
              ingredientTag: '灵魂食材',
              quote: '秋冬喝一碗，暖胃又润燥',
              title: '白萝卜排骨养生汤',
              cookCount: 2380,
              duration: 45,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', '#E0F2FE', 64, 64),
              authorName: '美食品鉴官小叮',
            },
          ],
        },
        demoBlockContext('soul-recipe-demo'),
      ),
  },
]
