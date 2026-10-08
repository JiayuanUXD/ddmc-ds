import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutAddressDeliveryBlock } from './index.js'

// 接手 T12：示例与契约变体一一同名、props 相同（default＝提单页帧 25720:188907）
export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（25720:188907）',
    render: () =>
      checkoutAddressDeliveryBlock.render(
        checkoutAddressDeliveryBlock.props.parse({
          address: '上海市浦东新区鑫智慧企业园2号楼11',
          contact: '叮小咚  16660654099',
          distanceTip: { tag: '温馨提示', text: '所选地址距离您300m以上，请仔细核对', highlight: '300m' },
          remark: '联系不上我时放家门口；到了不要敲门',
        }),
        demoBlockContext('checkout-address-delivery-demo-default'),
      ),
  },
]
