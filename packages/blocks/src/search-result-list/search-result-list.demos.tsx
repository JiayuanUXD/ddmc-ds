import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { searchResultListBlock } from './index.js'

const DEMO_BRANDS = [
  { id: 'ambient', label: '常温/箱装', image: placeholderImage('箱装', 100, 100) },
  { id: 'yoplait', label: '优诺', image: placeholderImage('优诺', 100, 100) },
  { id: 'simplylove', label: '简爱', image: placeholderImage('简爱', 100, 100), badgeText: '端午节', badgeTone: 'error' as const },
  { id: 'bright', label: '光明', image: placeholderImage('光明', 100, 100) },
  { id: 'beihai', label: '北海牧场', image: placeholderImage('北海', 100, 100), badgeText: '趋势', badgeTone: 'warning' as const },
]

const DEMO_PRODUCTS = [
  {
    id: 'sp1',
    image: placeholderImage('特仑苏酸奶', 300, 300),
    title: '特仑苏风味酸奶 原味 115g/瓶',
    price: '38.76',
    unit: '/份',
    benefitPoint: '利益点｜利益点｜利益点',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    rankBanner: '酸奶热卖榜第1名',
    titleTags: ['frenzy' as const, 'new' as const],
    star: true,
    outOfStock: false,
  },
  {
    id: 'sp2',
    image: placeholderImage('光明如实', 300, 300),
    title: '光明如实酸奶单杯装 135g*1',
    price: '8.76',
    unit: '/份',
    benefitPoint: '0添加蔗糖｜控糖良伴｜赠蜂蜜',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    rankBanner: '控糖酸奶榜第1名',
    titleTags: ['new' as const],
    star: false,
    outOfStock: false,
  },
  {
    id: 'sp3',
    image: placeholderImage('简爱0蔗糖', 300, 300),
    title: '【健康轻食】简爱0蔗糖发酵乳 135g/杯',
    price: '38.76',
    unit: '/份',
    benefitPoint: '纯净配料｜零蔗糖',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    titleTags: ['new' as const],
    star: true,
    outOfStock: false,
  },
]

export const demos: Demo[] = [
  {
    name: 'double-col',
    label: '双列商卡（搜索-结果页/双列商卡）',
    render: () =>
      searchResultListBlock.render(
        searchResultListBlock.props.parse({
          layout: 'double-col',
          activeSort: 'default',
          selectedBrandId: 'simplylove',
          brands: DEMO_BRANDS,
          products: DEMO_PRODUCTS.slice(0, 2),
          rankCard: {
            badge: '人气榜',
            title: '酸奶人气榜',
            subtitle: '上榜回购3.9万',
            ctaText: '查看榜单',
            images: [placeholderImage('父爱配方', 200, 200)],
          },
        }),
        demoBlockContext('search-result-list-demo-double'),
      ),
  },
  {
    name: 'single-col',
    label: '单列商卡（搜索-结果页/单列商卡）',
    render: () =>
      searchResultListBlock.render(
        searchResultListBlock.props.parse({
          layout: 'single-col',
          activeSort: 'default',
          selectedBrandId: 'simplylove',
          brands: DEMO_BRANDS,
          products: DEMO_PRODUCTS.slice(0, 2),
          rankCard: {
            badge: '人气榜',
            title: '酸奶回购榜',
            ctaText: '查看榜单',
            images: [
              placeholderImage('父爱配方', 160, 160),
              placeholderImage('光明如实', 160, 160),
              placeholderImage('简爱', 120, 120),
            ],
          },
        }),
        demoBlockContext('search-result-list-demo-single'),
      ),
  },
]
