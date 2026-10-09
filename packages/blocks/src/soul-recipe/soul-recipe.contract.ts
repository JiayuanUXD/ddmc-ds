// 节点安全的定义数据（不含 render）。参考设计稿「灵魂菜谱」（Figma AJikPirZmrpaP59L6Gqhnn 25708:143149）。
import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const recipeSchema = z.object({
  cover: z.string().meta({ label: '菜谱封面图 URL' }),
  coverText: z.string().optional().meta({ label: '封面艺术字文案', description: '如"鲜香下饭"' }),
  hasVideo: z.boolean().default(false).meta({ label: '是否包含视频' }),
  ingredientImage: z.string().optional().meta({ label: '灵魂食材小图 URL' }),
  ingredientTag: z.string().optional().meta({ label: '灵魂食材标签', description: '如"灵魂食材"' }),
  quote: z.string().optional().meta({ label: '引语金句', description: '如"秋冬喝一碗，暖胃又润燥"' }),
  title: z.string().meta({ label: '菜谱名称' }),
  cookCount: z.union([z.number(), z.string()]).meta({ label: '跟做人数' }),
  duration: z.union([z.number(), z.string()]).meta({ label: '制作时长（分钟）' }),
  difficulty: z.string().meta({ label: '难度等级描述', description: '如"简单"、"中等"' }),
  authorAvatar: z.string().optional().meta({ label: '作者头像 URL' }),
  authorName: z.string().meta({ label: '作者昵称' }),
})

export const soulRecipeProps = z.object({
  title: z.string().default('灵魂菜谱').meta({ label: '楼层标题' }),
  recipes: z.array(recipeSchema).min(1).meta({ label: '菜谱列表' }),
})

const recipePressPayload = z.object({
  title: z.string().meta({ label: '点击的菜谱名称' }),
  index: z.number().meta({ label: '点击的菜谱序号' }),
})

export const soulRecipeDef = blockDef({
  name: 'SoulRecipe',
  label: '灵魂菜谱',
  version: '1.0.0',
  status: 'draft',
  summary: '商详页灵魂菜谱/推荐做法楼层：支持横滑菜谱卡片，卡片包含封面图、视频播放标识、封面艺术字、灵魂食材条、跟做人数、时长、难度与作者信息',
  source: 'packages/blocks/src/soul-recipe',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:143149' },
  props: soulRecipeProps,
  slots: ['content'],
  events: [
    { name: 'recipePress', label: '点击菜谱卡片', payload: recipePressPayload },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（单张菜谱卡片）',
      props: {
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
    },
  ],
})
