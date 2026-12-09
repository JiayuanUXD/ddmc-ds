import { z } from 'zod'
import { blockDef } from '../define.js'

export const orderRemarkSheetProps = z.object({
  addressLine: z.string().default('上海市浦东新区鑫智慧企业园2号楼').meta({ label: '顶部收货地址提示' }),
  allowCall: z.boolean().default(false).meta({ label: '允许骑手电话联系' }),
  allowKnock: z.boolean().default(false).meta({ label: '允许骑手敲门/按门铃' }),
  leaveAtSpot: z.boolean().default(true).meta({ label: '联系不上时放指定位置' }),
  selectedSpot: z.string().default('放家门口').meta({ label: '当前选中的指定位置' }),
  spotOptions: z
    .array(z.string())
    .default(['放家门口', '放门把手', '放门卫室', '放自提点', '放外卖存放桌', '放外卖取餐架', '放单元楼一楼大堂'])
    .meta({ label: '指定位置选项' }),
  outOfStockPolicy: z.string().default('与我电话沟通').meta({ label: '缺货处理策略' }),
  quickRemarks: z
    .array(z.string())
    .default(['放门口', '放鞋柜上', '别放地上', '放快递柜'])
    .meta({ label: '快捷备注选项' }),
})

export const orderRemarkSheetDef = blockDef({
  name: 'OrderRemarkSheet',
  label: '提单备注面板',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页收货备注半屏面板，支持骑手联系偏好、放指定位置开关与选项、缺货沟通策略、自定义与快捷备注',
  source: 'packages/blocks/src/order-remark-sheet',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:189272' },
  props: orderRemarkSheetProps,
  slots: ['content'],
  events: [
    { name: 'save', label: '点击保存' },
  ],
  variants: [
    {
      name: 'default',
      label: '提单备注（25720:189272）',
      props: {},
    },
    {
      // 多状态：允许打电话与敲门（真实页面 `checkout` 不传任何 props，这里补上组合）
      name: 'all-allowed',
      label: '允许电话与敲门',
      props: {
        addressLine: '上海市浦东新区鑫智慧企业园2号楼',
        allowCall: true,
        allowKnock: true,
        leaveAtSpot: false,
      },
    },
    {
      // 空态：没有快捷备注（`quickRemarks` 允许为空数组）
      name: 'no-quick-remarks',
      label: '无快捷备注（空态）',
      props: { addressLine: '上海市浦东新区鑫智慧企业园2号楼', quickRemarks: [] },
    },
    {
      // 空态：没有放置位置选项（`spotOptions` 允许为空数组）
      name: 'no-spot-options',
      label: '无放置位置选项（空态）',
      props: { addressLine: '上海市浦东新区鑫智慧企业园2号楼', spotOptions: [] },
    },
  ],
})

export default orderRemarkSheetDef
