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
    render: () => <CartButton badge={{ count: 3 }} onPress={() => {}} />,
  },
  {
    name: 'badge-overflow',
    label: '默认·角标超过 99',
    render: () => <CartButton badge={{ count: 150 }} onPress={() => {}} />,
  },
  {
    name: 'out-of-stock',
    label: '缺货加购（点击订阅到货提醒）',
    render: () => <CartButton state="out-of-stock" onPress={() => {}} />,
  },
  {
    name: 'disabled',
    label: '不可选中',
    render: () => <CartButton disabled onPress={() => {}} />,
  },
  {
    name: 'overview',
    label: '三种尺寸与状态（带数量角标）',
    render: () => (
      <div className="grid grid-cols-3 items-center justify-items-center gap-x-44 gap-y-24 p-12 bg-page">
        {(['default', 'out-of-stock', 'disabled'] as const).flatMap((state) =>
          (['large', 'medium', 'small'] as const).map((size) => (
            <CartButton key={`${state}-${size}`} size={size} state={state === 'out-of-stock' ? state : 'default'} disabled={state === 'disabled'} badge={{ count: 1 }} onPress={() => {}} />
          )),
        )}
      </div>
    ),
  },
]
