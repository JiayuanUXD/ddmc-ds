import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { searchDiscoveryBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（历史、发现与双榜单）',
    render: () =>
      searchDiscoveryBlock.render(
        searchDiscoveryBlock.props.parse({
          historyTitle: '搜索历史',
          historyTags: ['牛肉', '西瓜', '生菜', '可口可乐', '虾', '芝麻酱', '豌豆', '冰糖葫芦', '果干果仁', '优诺高钙奶'],
          discoveryTitle: '搜索发现',
          discoveryTags: ['轻食沙拉🥗', '特仑苏', '🧊冰镇宇宙', '果干果仁', '巧克力', '海捕梭子蟹', '巨峰葡萄', '有机纯酸奶'],
          rankBoards: [
            {
              id: 'hot-search',
              title: '叮咚热搜',
              tone: 'warm',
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
              tone: 'fresh',
              items: [
                { id: 'n1', rank: 1, title: '国产春见耙耙柑 500g', image: placeholderImage('柑橘', 120, 120), price: '12.9' },
                { id: 'n2', rank: 2, title: '新西兰金奇异果 4个装', image: placeholderImage('奇异果', 120, 120), price: '19.9' },
                { id: 'n3', rank: 3, title: '普罗旺斯西红柿 500g', image: placeholderImage('番茄', 120, 120), price: '11.8' },
              ],
            },
          ],
        }),
        demoBlockContext('search-discovery-demo-default'),
      ),
  },
]
