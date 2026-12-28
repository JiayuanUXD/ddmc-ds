import type { sections } from './sections.js'
type SectionKey = (typeof sections)[number]['key']
export interface Control {
  label: string
  position: { left: string; top: string; width: string; height: string }
  action?: 'bundle' | 'spec' | 'coupons' | 'add' | 'top' | 'nutrition' | 'share'
  to?: string
}

// Bounds are local to each 390-unit SVG artboard section.
export const layers: Partial<Record<SectionKey, Control[]>> = {
  gallery: [
    { label: '返回', position: { left: '2.30769%', top: '12.64108%', width: '8.20513%', height: '7.22348%' }, to: '上一页' },
    { label: '搜索', position: { left: '78.20513%', top: '12.64108%', width: '8.20513%', height: '7.22348%' }, to: 'search' },
    { label: '分享', position: { left: '89.48718%', top: '12.64108%', width: '8.20513%', height: '7.22348%' }, action: 'share' },
    { label: '查看营养', position: { left: '50.25641%', top: '81.71558%', width: '37.69231%', height: '9.48081%' }, action: 'nutrition' },
  ],
  summary: [
    { label: '有机汇', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '10.10000%' }, to: '品质之爱' },
    { label: '搭配购买', position: { left: '41.79487%', top: '10.10000%', width: '55.89744%', height: '10.10000%' }, action: 'bundle' },
    { label: '切换规格', position: { left: '4.61538%', top: '20.20000%', width: '90.76923%', height: '10.10000%' }, action: 'spec' },
    { label: '查看优惠', position: { left: '4.61538%', top: '37.98627%', width: '90.76923%', height: '5.72082%' }, action: 'coupons' },
  ],
  promotion: [{ label: '查看活动', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '45.45455%' }, action: 'coupons' },
    { label: '水果人气榜', position: { left: '2.30769%', top: '45.45455%', width: '95.38462%', height: '45.45455%' }, to: '水果人气榜' }],
  service: [{ label: '服务说明', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '93.33333%' }, to: '服务说明' }],
  trace: [{ label: '5步溯源', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '92.80576%' }, to: '品控溯源' }],
  review: [{ label: '查看评价', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '11.91489%' }, to: '全部评价' },
    { label: '评价详情', position: { left: '4.61538%', top: '25.53191%', width: '90.76923%', height: '68.36879%' }, to: '评价详情' }],
  questions: [{ label: '查看全部问题', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '95.02762%' }, to: '常见问题' }],
  shop: [{ label: '逛逛同类商品', position: { left: '2.30769%', top: '0.00000%', width: '95.38462%', height: '88.31169%' }, to: '同类商品' }],
  recipe: [{ label: '查看菜谱', position: { left: '4.61538%', top: '12.46883%', width: '90.76923%', height: '81.04738%' }, to: '菜谱详情' }],
  details: [{ label: '查看全部详情', position: { left: '2.30769%', top: '86.07666%', width: '95.38462%', height: '12.29667%' }, to: '查看大图' }],
  end: [{ label: '回顶', position: { left: '85.64103%', top: '51.37615%', width: '11.28205%', height: '40.36697%' }, action: 'top' }],
}
