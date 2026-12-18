import { z } from 'zod'
import { blockDef } from '../define.js'

const timeSlotSchema = z.object({
  id: z.string().meta({ label: '时段 ID' }),
  label: z.string().meta({ label: '时段文案' }),
  disabled: z.boolean().default(false).meta({ label: '是否已约满' }),
  disabledNote: z.string().optional().meta({ label: '不可约提示（如 已约满）' }),
})

const dayColumnSchema = z.object({
  id: z.string().meta({ label: '日期 ID' }),
  label: z.string().meta({ label: '日期文案（如 今天、明天 09月02日）' }),
  slots: z.array(timeSlotSchema).meta({ label: '该日可选时段' }),
})

export const deliveryTimeSheetProps = z.object({
  selectedDayId: z.string().default('today').meta({ label: '选中日期 ID' }),
  selectedSlotId: z.string().default('asap').meta({ label: '选中时段 ID' }),
  days: z.array(dayColumnSchema).meta({ label: '日期与时段列表' }),
})

export const deliveryTimeSheetDef = blockDef({
  name: 'DeliveryTimeSheet',
  label: '选择送达时间面板',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页选择送达时间半屏面板，左侧切换日期、右侧勾选尽快送达或预约时段并区分已约满状态',
  source: 'packages/blocks/src/delivery-time-sheet',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:191016' },
  props: deliveryTimeSheetProps,
  slots: ['content'],
  events: [
    { name: 'select', label: '选中时段', payload: z.object({ dayId: z.string(), slotId: z.string(), label: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '选择送达时间（25720:191016）',
      props: {
        selectedDayId: 'today',
        selectedSlotId: 'asap',
        days: [
          {
            id: 'today',
            label: '今天',
            slots: [
              { id: 'asap', label: '尽快送达（大约15:23）' },
              { id: 't1', label: '15:00-15:30' },
              { id: 't2', label: '15:30-16:00' },
              { id: 't3', label: '16:00-16:30' },
              { id: 't4', label: '16:30-17:00', disabled: true, disabledNote: '已约满' },
              { id: 't5', label: '17:00-17:30', disabled: true, disabledNote: '已约满' },
              { id: 't6', label: '17:30-18:00', disabled: true, disabledNote: '已约满' },
            ],
          },
          {
            id: 'tomorrow',
            label: '明天 09月02日',
            slots: [
              { id: 'tm1', label: '08:00-08:30' },
              { id: 'tm2', label: '08:30-09:00' },
              { id: 'tm3', label: '09:00-09:30' },
              { id: 'tm4', label: '09:30-10:00' },
            ],
          },
        ],
      },
    },
    {
      // 空态：没有可选日期（`days` 允许为空数组）
      name: 'empty',
      label: '空配送时段（空态）',
      props: { selectedDayId: 'today', selectedSlotId: 'asap', days: [] },
    },
    {
      // 边界：只有一天（真实数据 `checkout.deliveryTimeSheet.days` 的第一天）
      name: 'single-day',
      label: '单天',
      props: {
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
      },
    },
    {
      // 多状态：选中具体时段（真实数据里 `t1` 这个时段）
      name: 'slot-selected',
      label: '选中具体时段',
      props: {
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
      },
    },
  ],
})

export default deliveryTimeSheetDef
