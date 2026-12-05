import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchContentBlock } from './index.js'
export const demos: Demo[] = [
  {
    name: 'discovery',
    label: '搜索发现',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          history: ['酸奶', '草莓'],
          discovery: ['小番茄', '黄金苹果'],
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-discovery'),
      ),
  },
  {
    name: 'suggestions',
    label: '搜索联想',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'suggestions',
          keyword: '酸奶',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-suggestions'),
      ),
  },
  {
    name: 'results',
    label: '搜索结果',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-results'),
      ),
  },
  {
    // 空态：搜索无结果（搜索页真实状态 `empty` 的 view 与关键词）
    name: 'empty',
    label: '无结果（空态）',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'empty',
          keyword: '丑土豆',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-empty'),
      ),
  },
  {
    // 多状态：无结果 + 胶囊词推荐（搜索页真实状态 `empty-tags`）
    name: 'empty-tags',
    label: '无结果 · 胶囊词',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'empty-tags',
          keyword: '丑土豆',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-empty-tags'),
      ),
  },
  {
    // 异常：结果很少（搜索页真实状态 `few`，楼层只取前两项；商品取 `search.products` 的前两项）
    name: 'few',
    label: '少结果（只显示前两项）',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'few',
          keyword: '枝枝 美…',
          products: [
            {
              id: 'yogurt-1',
              image: placeholderImage('酸奶', 200, 200),
              title: '特仑苏风味酸奶 原味 115g/瓶',
              price: '38.76',
              unit: '/份',
              benefitPoint: '利益点｜利益点｜利益点',
              mktTags: [
                { type: 'green', text: '明日送达' },
                { type: 'save', text: '1.8元' },
              ],
              titleTags: ['frenzy'],
              orderCount: '2.1万人已下单',
              sales: 21000,
              brand: 'terunsu',
              rankBanner: 'xxx类型xxxx榜第1名',
              promotion: true,
              star: true,
            },
            {
              id: 'yogurt-2',
              image: placeholderImage('酸奶', 200, 200),
              title: '光明如实酸奶单杯装 135g*1',
              price: '8.76',
              unit: '/份',
              benefitPoint: '0添加蔗糖｜控糖良伴｜赠蜂蜜',
              mktTags: [
                { type: 'green', text: '明日送达' },
                { type: 'save', text: '1.8元' },
              ],
              titleTags: ['new'],
              orderCount: '2.1万人已下单',
              sales: 19300,
              brand: 'guangming',
              rankBanner: 'xxx类型xxxx榜第1名',
              promotion: false,
              star: false,
            },
          ],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-few'),
      ),
  },
]
