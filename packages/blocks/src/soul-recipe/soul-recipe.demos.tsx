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
              cover: placeholderImage('菜谱封面', 600, 400),
              coverText: '清甜润燥',
              hasVideo: true,
              ingredientImage: placeholderImage('灵魂食材', 100, 100),
              ingredientTag: '灵魂食材',
              quote: '秋冬喝一碗，暖胃又润燥',
              title: '白萝卜排骨养生汤',
              cookCount: 2380,
              duration: 45,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', 64, 64),
              authorName: '美食品鉴官小叮',
            },
          ],
        },
        demoBlockContext('soul-recipe-demo'),
      ),
  },
  {
    // 多状态：真实数据 `product.soulRecipe` 的两张菜谱（萝卜炖牛腩 + 法式萝卜）
    name: 'two-recipes',
    label: '两张菜谱卡片',
    render: () =>
      soulRecipeBlock.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: placeholderImage('萝卜炖牛腩', 600, 400),
              coverText: '原汁原味 超鲜！',
              hasVideo: true,
              ingredientImage: placeholderImage('白萝卜', 100, 100),
              ingredientTag: '灵魂食材',
              quote: '“耐煮不散，入口即化，甜味明显”',
              title: '超鲜！萝卜炖牛腩',
              cookCount: 100,
              duration: 20,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', 64, 64),
              authorName: '肖先生的餐桌',
            },
            {
              cover: placeholderImage('法式萝卜', 600, 400),
              coverText: '原汁原味 超鲜！',
              hasVideo: true,
              title: '法式萝卜',
              cookCount: 100,
              duration: 20,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', 64, 64),
              authorName: '肖先生的餐桌',
            },
          ],
        },
        demoBlockContext('soul-recipe-two-recipes'),
      ),
  },
  {
    // 边界：字段最少的菜谱（真实数据第二条：没有灵魂食材图、食材标签与引语）
    name: 'minimal',
    label: '最少字段菜谱',
    render: () =>
      soulRecipeBlock.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: placeholderImage('法式萝卜', 600, 400),
              coverText: '原汁原味 超鲜！',
              hasVideo: true,
              title: '法式萝卜',
              cookCount: 100,
              duration: 20,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', 64, 64),
              authorName: '肖先生的餐桌',
            },
          ],
        },
        demoBlockContext('soul-recipe-minimal'),
      ),
  },
  {
    // 多状态：没有视频角标（真实数据第一条，hasVideo 取 false）
    name: 'no-video',
    label: '无视频角标',
    render: () =>
      soulRecipeBlock.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: placeholderImage('萝卜炖牛腩', 600, 400),
              coverText: '原汁原味 超鲜！',
              hasVideo: false,
              ingredientImage: placeholderImage('白萝卜', 100, 100),
              ingredientTag: '灵魂食材',
              quote: '“耐煮不散，入口即化，甜味明显”',
              title: '超鲜！萝卜炖牛腩',
              cookCount: 100,
              duration: 20,
              difficulty: '简单',
              authorAvatar: placeholderImage('作者', 64, 64),
              authorName: '肖先生的餐桌',
            },
          ],
        },
        demoBlockContext('soul-recipe-no-video'),
      ),
  },
]
