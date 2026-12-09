import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { deliveryTimeSheetBlock } from './index.js'
import { deliveryTimeSheetDef } from './delivery-time-sheet.contract.js'

const defaultProps = deliveryTimeSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '选择送达时间（25720:191016）',
    render: () => deliveryTimeSheetBlock.render(deliveryTimeSheetBlock.props.parse(defaultProps), demoBlockContext('delivery-time-sheet-1')),
  },
  {
    // 空态：没有可选日期（`days` 允许为空数组）
    name: 'empty',
    label: '空配送时段（空态）',
    render: () =>
      deliveryTimeSheetBlock.render(
        deliveryTimeSheetBlock.props.parse({ selectedDayId: 'today', selectedSlotId: 'asap', days: [] }),
        demoBlockContext('delivery-time-sheet-empty'),
      ),
  },
  {
    // 边界：只有一天（真实数据 `checkout.deliveryTimeSheet.days` 的第一天）
    name: 'single-day',
    label: '单天',
    render: () =>
      deliveryTimeSheetBlock.render(
        deliveryTimeSheetBlock.props.parse({
          selectedDayId: 'today',
          selectedSlotId: 'asap',
          days: [
            {
              id: 'today',
              label: '今天',
              slots: [
                { id: 'asap', label: '尽快送达（大约15:23）' },
                { id: 't1', label: '15:00-15:30' },
                { id: 't4', label: '16:30-17:00', disabled: true, disabledNote: '已约满' },
              ],
            },
          ],
        }),
        demoBlockContext('delivery-time-sheet-single-day'),
      ),
  },
  {
    // 多状态：选中具体时段（真实数据里 `t1` 这个时段）
    name: 'slot-selected',
    label: '选中具体时段',
    render: () =>
      deliveryTimeSheetBlock.render(
        deliveryTimeSheetBlock.props.parse({
          selectedDayId: 'today',
          selectedSlotId: 't1',
          days: [
            {
              id: 'today',
              label: '今天',
              slots: [
                { id: 'asap', label: '尽快送达（大约15:23）' },
                { id: 't1', label: '15:00-15:30' },
                { id: 't2', label: '15:30-16:00' },
              ],
            },
          ],
        }),
        demoBlockContext('delivery-time-sheet-slot-selected'),
      ),
  },
]
