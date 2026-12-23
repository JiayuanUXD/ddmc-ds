import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeModalCardBlock } from './index.js'
import { homeModalCardDef } from './home-modal-card.contract.js'

const [campaign, grid, notice] = homeModalCardDef.variants!.filter(item => !item.name.startsWith('coupon-'))
const [couponOne, couponTwo, couponThree] = homeModalCardDef.variants!.filter(item => item.name.startsWith('coupon-'))

export const demos: Demo[] = [
  {
    name: 'coupon-one',
    label: '优惠券·皮肤一',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(couponOne!.props), demoBlockContext('coupon-one')),
  },
  {
    name: 'coupon-two',
    label: '优惠券·皮肤二',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(couponTwo!.props), demoBlockContext('coupon-two')),
  },
  {
    name: 'coupon-three',
    label: '优惠券·皮肤三',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(couponThree!.props), demoBlockContext('coupon-three')),
  },
  {
    name: 'campaign',
    label: '大促',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(campaign!.props), demoBlockContext('home-modal-card-0')),
  },
  {
    name: 'grid',
    label: '网格',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(grid!.props), demoBlockContext('home-modal-card-1')),
  },
  {
    name: 'notice',
    label: '公告',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(notice!.props), demoBlockContext('home-modal-card-2')),
  },
  {
    // 空态：活动弹窗没有商品（`products` 允许为空数组）
    name: 'no-products',
    label: '无商品（空态）',
    render: () =>
      homeModalCardBlock.render(
        homeModalCardBlock.props.parse({ variant: 'campaign', title: '超级品牌周', subtitle: '爆款买一赠一', products: [] }),
        demoBlockContext('home-modal-card-no-products'),
      ),
  },
  {
    // 空态：通知弹窗没有正文段落（`paragraphs` 允许为空数组）
    name: 'no-paragraphs',
    label: '无正文段落（空态）',
    render: () =>
      homeModalCardBlock.render(
        homeModalCardBlock.props.parse({ variant: 'notice', title: '包装费通知', subtitle: '尊敬的用户：', paragraphs: [], ctaText: '知道了' }),
        demoBlockContext('home-modal-card-no-paragraphs'),
      ),
  },
  {
    // 多状态：不传 ctaText（可选），用契约默认的「点击查看」
    name: 'no-cta',
    label: '无按钮文案（用默认）',
    render: () =>
      homeModalCardBlock.render(
        homeModalCardBlock.props.parse({ variant: 'campaign', title: '超级品牌周', subtitle: '爆款买一赠一', products: [] }),
        demoBlockContext('home-modal-card-no-cta'),
      ),
  },
]
