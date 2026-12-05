import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderRemarkSheetBlock } from './index.js'
import { orderRemarkSheetDef } from './order-remark-sheet.contract.js'

const defaultProps = orderRemarkSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单备注（25720:189272）',
    render: () => orderRemarkSheetBlock.render(orderRemarkSheetBlock.props.parse(defaultProps), demoBlockContext('order-remark-sheet-1')),
  },
  {
    // 多状态：允许打电话与敲门（真实页面 `checkout` 不传任何 props，这里补上组合）
    name: 'all-allowed',
    label: '允许电话与敲门',
    render: () =>
      orderRemarkSheetBlock.render(
        orderRemarkSheetBlock.props.parse({
          addressLine: '上海市浦东新区鑫智慧企业园2号楼',
          allowCall: true,
          allowKnock: true,
          leaveAtSpot: false,
        }),
        demoBlockContext('order-remark-sheet-all-allowed'),
      ),
  },
  {
    // 空态：没有快捷备注（`quickRemarks` 允许为空数组）
    name: 'no-quick-remarks',
    label: '无快捷备注（空态）',
    render: () =>
      orderRemarkSheetBlock.render(
        orderRemarkSheetBlock.props.parse({
          addressLine: '上海市浦东新区鑫智慧企业园2号楼',
          quickRemarks: [],
        }),
        demoBlockContext('order-remark-sheet-no-quick-remarks'),
      ),
  },
  {
    // 空态：没有放置位置选项（`spotOptions` 允许为空数组）
    name: 'no-spot-options',
    label: '无放置位置选项（空态）',
    render: () =>
      orderRemarkSheetBlock.render(
        orderRemarkSheetBlock.props.parse({
          addressLine: '上海市浦东新区鑫智慧企业园2号楼',
          spotOptions: [],
        }),
        demoBlockContext('order-remark-sheet-no-spot-options'),
      ),
  },
]
