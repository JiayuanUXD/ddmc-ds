import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderInfoRowsBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '预约时间与收货地址（订单详情帧 25708:176005）',
    render: () =>
      orderInfoRowsBlock.render(
        orderInfoRowsBlock.props.parse({
          rows: [
            { label: '预约时间', value: '11月28日 16:00-16:30' },
            { label: '收货地址', value: '鑫智汇科技产业园2号楼6楼\n叮小咚 12388889999' },
          ],
        }),
        demoBlockContext('order-info-rows-demo-default'),
      ),
  },
  {
    // 边界：只有一行（真实数据 `order-detail.infoRows.rows` 的第一行）
    name: 'single-row',
    label: '单行信息',
    render: () =>
      orderInfoRowsBlock.render(
        orderInfoRowsBlock.props.parse({ rows: [{ label: '预约时间', value: '11月28日 16:00-16:30' }] }),
        demoBlockContext('order-info-rows-demo-single-row'),
      ),
  },
  {
    // 多状态：只有收货地址行（值里带换行，真实数据的第二行）
    name: 'address-only',
    label: '仅收货地址（多行值）',
    render: () =>
      orderInfoRowsBlock.render(
        orderInfoRowsBlock.props.parse({ rows: [{ label: '收货地址', value: '鑫智汇科技产业园2号楼6楼\n叮小咚 12388889999' }] }),
        demoBlockContext('order-info-rows-demo-address-only'),
      ),
  },
  // 真实数据只有两行、契约要求至少 1 行（`rows` min 1），不编造第三行，所以这一层只补两个示例
]
