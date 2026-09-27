import type { Demo } from '../contract/index.js'
import { CartButton } from './CartButton.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认·大（26px，大尺寸商品卡片）',
    render: () => <CartButton onPress={() => {}} />,
  },
  {
    name: 'default-medium',
    label: '默认·中（22px，中尺寸商品卡片）',
    render: () => <CartButton size="medium" onPress={() => {}} />,
  },
  {
    name: 'default-small',
    label: '默认·小（18px，小尺寸/紧凑列表）',
    render: () => <CartButton size="small" onPress={() => {}} />,
  },
  {
    name: 'with-badge',
    label: '默认·带购物车数量角标',
    render: () => <CartButton badge={3} onPress={() => {}} />,
  },
  {
    name: 'badge-overflow',
    label: '默认·角标超过 99',
    render: () => <CartButton badge={150} onPress={() => {}} />,
  },
  {
    name: 'out-of-stock',
    label: '缺货加购（点击订阅到货提醒）',
    render: () => <CartButton state="out-of-stock" onPress={() => {}} />,
  },
  {
    name: 'disabled',
    label: '不可选中',
    render: () => <CartButton state="disabled" onPress={() => {}} />,
  },
  {
    name: 'night',
    label: '黑夜模式（深色场景，叠加半透明白提升图标可见度）',
    render: () => (
      <div className="inline-flex bg-brand-pressed p-9">
        <CartButton night onPress={() => {}} />
      </div>
    ),
  },
]
