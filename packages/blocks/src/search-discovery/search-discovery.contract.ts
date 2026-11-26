import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const rankItemSchema = z.object({
  id: z.string().meta({ label: '条目 id' }),
  rank: z.number().int().min(1).meta({ label: '排名序号' }),
  title: z.string().meta({ label: '标题' }),
  image: z.string().meta({ label: '缩略图' }),
  heatText: z.string().optional().meta({ label: '热度文案', description: '如「热度 15.18W」' }),
  price: z.string().optional().meta({ label: '售价', description: '新品热度榜商品价，如「19.9」' }),
})

const rankBoardSchema = z.object({
  id: z.string().meta({ label: '榜单 id' }),
  title: z.string().meta({ label: '榜单标题', description: '如「叮咚热搜」「新品实时热度」' }),
  tone: z.enum(['warm', 'fresh']).default('warm').meta({ label: '榜单色调', description: 'warm=暖橙热搜榜，fresh=清绿新品榜' }),
  items: z.array(rankItemSchema).meta({ label: '上榜条目' }),
})

export const searchDiscoveryProps = z.object({
  historyTitle: z.string().default('搜索历史').meta({ label: '历史区标题' }),
  historyTags: z.array(z.string()).default([]).meta({ label: '搜索历史词' }),
  discoveryTitle: z.string().default('搜索发现').meta({ label: '发现区标题' }),
  discoveryTags: z.array(z.string()).default([]).meta({ label: '搜索发现词' }),
  rankBoards: z.array(rankBoardSchema).default([]).meta({ label: '横向热搜榜单列表' }),
})

const DEMO_BOARDS = [
  {
    id: 'hot-search',
    title: '叮咚热搜',
    tone: 'warm' as const,
    items: [
      { id: 'r1', rank: 1, title: '敬盛夏！来杯鲜啤酒！夏夜怎么能少的了宵夜', image: placeholderImage('鲜啤', 120, 120), heatText: '热度 15.18W' },
      { id: 'r2', rank: 2, title: '轻食主义🥗吃出轻盈力', image: placeholderImage('沙拉', 120, 120), heatText: '热度 15.18W' },
      { id: 'r3', rank: 3, title: '春果寻甜记🫐🍓', image: placeholderImage('蓝莓', 120, 120), heatText: '热度 15.18W' },
      { id: 'r4', rank: 4, title: '元气开学🥛早餐提前备', image: placeholderImage('早餐', 120, 120), heatText: '热度 9.28W' },
    ],
  },
  {
    id: 'new-hot',
    title: '新品实时热度',
    tone: 'fresh' as const,
    items: [
      { id: 'n1', rank: 1, title: '国产春见耙耙柑 500g', image: placeholderImage('柑橘', 120, 120), price: '12.9' },
      { id: 'n2', rank: 2, title: '新西兰金奇异果 4个装', image: placeholderImage('奇异果', 120, 120), price: '19.9' },
      { id: 'n3', rank: 3, title: '普罗旺斯西红柿 500g', image: placeholderImage('番茄', 120, 120), price: '11.8' },
    ],
  },
]

export const searchDiscoveryDef = blockDef({
  name: 'SearchDiscovery',
  label: '搜索发现与热搜榜',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索浮层页内容区：搜索历史标签、搜索发现与换一换、横向热搜/新品榜单卡片',
  source: 'packages/blocks/src/search-discovery',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:91243' },
  props: searchDiscoveryProps,
  slots: ['content'],
  events: [
    {
      name: 'tagPress',
      label: '点击历史或发现关键词',
      payload: z.object({ keyword: z.string().meta({ label: '关键词' }) }),
    },
    { name: 'clearHistory', label: '清空搜索历史' },
    { name: 'refreshDiscovery', label: '换一换搜索发现' },
    {
      name: 'rankMorePress',
      label: '点击榜单更多',
      payload: z.object({ boardId: z.string().meta({ label: '榜单 id' }) }),
    },
    {
      name: 'rankItemPress',
      label: '点击榜单条目',
      payload: z.object({ id: z.string().meta({ label: '条目 id' }), title: z.string().meta({ label: '条目标题' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（历史、发现与双榜单）',
      props: {
        historyTitle: '搜索历史',
        historyTags: ['牛肉', '西瓜', '生菜', '可口可乐', '虾', '芝麻酱', '豌豆', '冰糖葫芦', '果干果仁', '优诺高钙奶'],
        discoveryTitle: '搜索发现',
        discoveryTags: ['轻食沙拉🥗', '特仑苏', '🧊冰镇宇宙', '果干果仁', '巧克力', '海捕梭子蟹', '巨峰葡萄', '有机纯酸奶'],
        rankBoards: DEMO_BOARDS,
      },
    },
  ],
})

export default searchDiscoveryDef
